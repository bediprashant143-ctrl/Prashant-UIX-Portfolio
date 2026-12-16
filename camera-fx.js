/* ============================================================
   CAMERA-FX.JS — opt-in "camera mode" for the home hero ASCII field
   ------------------------------------------------------------
   PRIVACY: everything runs in the visitor's browser. The camera
   picture is never shown, saved or uploaded. Each frame is reduced
   to a coarse grid of "is a person here?" values (the silhouette)
   plus "did it move?" values. No colours or brightness from the
   picture are used, so a face can never be rebuilt from what is drawn.

   AI: Google MediaPipe (Apache-2.0), loaded from a CDN only after the
   visitor turns camera mode on. Selfie segmentation gives the
   silhouette. Face landmarks (468 points) give the face STRUCTURE:
   the face is redrawn from those points only (outline, brows, eyes,
   nose, lips), never from camera pixels, so it moves and blinks like
   the visitor but carries no identity. If MediaPipe can't load, a
   simple motion-only mode is used instead.
   ============================================================ */
(function () {
  const MP_VER = "1.4.0";
  const MP_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VER;
  const SEG_MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
  const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task";
  /* MediaPipe face-mesh point indices */
  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  const EYE_L = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
  const EYE_R = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
  const BROW_L = [300, 293, 334, 296, 336], BROW_R = [70, 63, 105, 66, 107];
  const LIPS_O = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
  const LIPS_I = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
  const NOSE = [168, 6, 197, 195, 5, 4], NOSTRILS = [98, 2, 327];
  const PREF_KEY = "pb_hero_cam";

  const S = {
    active: false, starting: false, mode: "",       // mode: "ai" | "motion"
    stream: null, video: null, seg: null, face: null,
    mask: null, mw: 0, mh: 0,                        // latest person mask (low res, mirrored)
    prevMask: null, motion: null,                    // per-mask-pixel motion energy
    faceBox: null, faceScore: 0, lm: null,           // normalised to the video frame, mirrored
    view: null, fcv: null, fctx: null,               // smoothed zoom that keeps the visitor framed
    lastTs: -1, raf: 0, scratch: null, sctx: null
  };

  const supported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext !== false);

  async function loadAI() {
    const vision = await import(MP_BASE + "/vision_bundle.mjs");
    const files = await vision.FilesetResolver.forVisionTasks(MP_BASE + "/wasm");
    const make = async (Cls, opts) => {
      try { return await Cls.createFromOptions(files, Object.assign({}, opts, { baseOptions: Object.assign({}, opts.baseOptions, { delegate: "GPU" }) })); }
      catch (e) { return await Cls.createFromOptions(files, Object.assign({}, opts, { baseOptions: Object.assign({}, opts.baseOptions, { delegate: "CPU" }) })); }
    };
    const seg = await make(vision.ImageSegmenter, { baseOptions: { modelAssetPath: SEG_MODEL }, runningMode: "VIDEO", outputConfidenceMasks: true, outputCategoryMask: false });
    let face = null;
    try { face = await make(vision.FaceLandmarker, { baseOptions: { modelAssetPath: FACE_MODEL }, runningMode: "VIDEO", numFaces: 1, minFaceDetectionConfidence: 0.5, minTrackingConfidence: 0.5 }); } catch (e) { /* the silhouette still works */ }
    return { seg, face };
  }

  /* Store a new low-res mask (already mirrored) and update the motion energy */
  function setMask(src, w, h) {
    const n = w * h;
    if (!S.mask || S.mask.length !== n) { S.mask = new Float32Array(n); S.prevMask = new Float32Array(n); S.motion = new Float32Array(n); }
    for (let i = 0; i < n; i++) {
      const v = src[i];
      S.motion[i] = Math.min(1, S.motion[i] * 0.8 + Math.abs(v - S.prevMask[i]) * 1.6);
      S.prevMask[i] = v; S.mask[i] = v;
    }
    S.mw = w; S.mh = h;
  }

  /* Downsample a mask to at most 64 px wide, mirrored (selfie view) */
  function shrinkMirror(data, w, h) {
    const tw = 64, th = Math.max(1, Math.round(64 * h / w)), out = new Float32Array(tw * th);
    for (let y = 0; y < th; y++) {
      const sy = Math.min(h - 1, Math.floor((y + 0.5) * h / th));
      for (let x = 0; x < tw; x++) {
        const sx = Math.min(w - 1, Math.floor((x + 0.5) * w / tw));
        out[y * tw + (tw - 1 - x)] = data[sy * w + sx];
      }
    }
    return { out, tw, th };
  }

  /* Motion-only fallback: frame differences on a tiny 64-px greyscale copy. The copy itself is thrown away each frame. */
  function motionStep() {
    const v = S.video, tw = 64, th = Math.max(1, Math.round(64 * v.videoHeight / v.videoWidth));
    if (!S.scratch) { S.scratch = document.createElement("canvas"); S.sctx = S.scratch.getContext("2d", { willReadFrequently: true }); }
    if (S.scratch.width !== tw || S.scratch.height !== th) { S.scratch.width = tw; S.scratch.height = th; S._prevLum = null; }
    S.sctx.save(); S.sctx.translate(tw, 0); S.sctx.scale(-1, 1); S.sctx.drawImage(v, 0, 0, tw, th); S.sctx.restore();
    const px = S.sctx.getImageData(0, 0, tw, th).data, n = tw * th, lum = new Float32Array(n), m = new Float32Array(n);
    for (let i = 0; i < n; i++) lum[i] = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 765;
    if (S._prevLum) {
      const prev = S.mask && S.mask.length === n ? S.mask : new Float32Array(n);
      for (let i = 0; i < n; i++) m[i] = Math.min(1, prev[i] * 0.88 + Math.abs(lum[i] - S._prevLum[i]) * 5);
    }
    S._prevLum = lum;
    setMask(m, tw, th);
  }

  function loop() {
    S.raf = requestAnimationFrame(loop);
    const v = S.video;
    if (!S.active || !v || v.readyState < 2 || document.hidden) return;
    const now = performance.now();
    if (now - S.lastTs < 60) return;              // ~16 fps is plenty for a 48 x 24 text grid
    S.lastTs = now;
    if (S.mode === "motion") { motionStep(); return; }
    try {
      S.seg.segmentForVideo(v, now, (res) => {
        const masks = res.confidenceMasks; if (!masks || !masks.length) return;
        const mk = masks[masks.length - 1];
        const sm = shrinkMirror(mk.getAsFloat32Array(), mk.width, mk.height);
        setMask(sm.out, sm.tw, sm.th);
      });
      if (S.face) {
        const r = S.face.detectForVideo(v, now), pts = r && r.faceLandmarks && r.faceLandmarks[0];
        if (pts && pts.length >= 468) {
          const n = pts.length; if (!S.lm || S.lm.length !== n * 2) { S.lm = new Float32Array(n * 2); for (let i = 0; i < n; i++) { S.lm[i * 2] = 1 - pts[i].x; S.lm[i * 2 + 1] = pts[i].y; } }
          let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
          for (let i = 0; i < n; i++) {   // light smoothing removes jitter but keeps blinks and the mouth responsive
            const k = i * 2; S.lm[k] += (1 - pts[i].x - S.lm[k]) * 0.6; S.lm[k + 1] += (pts[i].y - S.lm[k + 1]) * 0.6;
            if (S.lm[k] < x0) x0 = S.lm[k]; if (S.lm[k] > x1) x1 = S.lm[k]; if (S.lm[k + 1] < y0) y0 = S.lm[k + 1]; if (S.lm[k + 1] > y1) y1 = S.lm[k + 1];
          }
          S.faceBox = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; S.faceScore = 1; S.lost = 0;
        } else if (++S.lost > 4) { S.faceBox = null; S.faceScore = 0; S.lm = null; }
      }
    } catch (e) { /* skip this frame */ }
  }
  function lerpBox(a, b, k) { return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k }; }

  async function start() {
    if (S.active || S.starting) return S.mode;
    if (!supported) throw new Error("unsupported");
    S.starting = true;
    try {
      S.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      if (!S.video) { S.video = document.createElement("video"); S.video.muted = true; S.video.playsInline = true; S.video.setAttribute("playsinline", ""); }
      S.video.srcObject = S.stream; await S.video.play();
      try { if (!S.seg) { const ai = await loadAI(); S.seg = ai.seg; S.face = ai.face; } S.mode = "ai"; }
      catch (e) { S.mode = "motion"; }
      S.active = true;
      try { localStorage.setItem(PREF_KEY, "on"); } catch (e) { /* ignore */ }
      if (!S.raf) S.raf = requestAnimationFrame(loop);
      return S.mode;
    } catch (e) { stopTracks(); throw e; }
    finally { S.starting = false; }
  }
  function stopTracks() { if (S.stream) S.stream.getTracks().forEach((t) => t.stop()); S.stream = null; if (S.video) S.video.srcObject = null; }
  function stop(remember) {
    S.active = false; stopTracks(); S.mask = null; S.faceBox = null; S.lm = null; S.view = null;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    if (remember !== false) { try { localStorage.setItem(PREF_KEY, "off"); } catch (e) { /* ignore */ } }
  }

  /* Sample the silhouette (p), movement (m) and redrawn face (f, -1 = no face) for a text grid shown in a boxW x boxH box.
     The view zooms in on the visitor so the face fills a good part of the box, like a portrait. */
  function sample(cols, rows, boxW, boxH, out) {
    if (!S.mask || !S.video || !S.video.videoWidth) return null;
    const vw = S.video.videoWidth, vh = S.video.videoHeight, sc0 = Math.max(boxW / vw, boxH / vh);
    let tz = 1, tcx = 0.5, tcy = 0.5;
    if (S.faceBox) { const fb = S.faceBox; tz = Math.max(1, Math.min(2.6, (0.42 * boxH) / (fb.h * vh * sc0))); tcx = fb.x + fb.w / 2; tcy = fb.y + fb.h * 0.62; }
    if (!S.view) S.view = { z: tz, cx: tcx, cy: tcy };
    const V = S.view; V.z += (tz - V.z) * 0.08; V.cx += (tcx - V.cx) * 0.12; V.cy += (tcy - V.cy) * 0.12;
    const sc = sc0 * V.z, hx = boxW / 2 / sc / vw, hy = boxH / 2 / sc / vh;   // half the visible area, in video units
    const cx = Math.max(hx, Math.min(1 - hx, V.cx)), cy = Math.max(hy, Math.min(1 - hy, V.cy));
    const toX = (u) => (u - cx) * vw * sc + boxW / 2, toY = (v) => (v - cy) * vh * sc + boxH / 2;
    const n = cols * rows;
    if (!out || out.p.length !== n) out = { p: new Float32Array(n), m: new Float32Array(n), f: new Float32Array(n) };
    for (let y = 0; y < rows; y++) {
      const fy = cy + (((y + 0.5) * boxH / rows) - boxH / 2) / (vh * sc), my = Math.min(S.mh - 1, Math.max(0, Math.floor(fy * S.mh)));
      for (let x = 0; x < cols; x++) {
        const fx = cx + (((x + 0.5) * boxW / cols) - boxW / 2) / (vw * sc), mx = Math.min(S.mw - 1, Math.max(0, Math.floor(fx * S.mw)));
        const k = my * S.mw + mx, i = y * cols + x;
        out.p[i] = S.mode === "ai" ? S.mask[k] : 0;
        out.m[i] = S.mode === "ai" ? S.motion[k] : S.mask[k];
      }
    }
    out.hasFace = drawFace(out.f, cols, rows, boxW, boxH, toX, toY);
    out.map = (b) => b && { x: toX(b.x) / boxW, y: toY(b.y) / boxH, w: (b.w * vw * sc) / boxW, h: (b.h * vh * sc) / boxH };
    return out;
  }

  /* Rasterise the face from its landmark points onto a tiny canvas the size of the text grid (one pixel per character).
     Only geometry is drawn: a shaded face shape, dark eye sockets with a bright iris, brows, nose bridge and lips. */
  function drawFace(f, cols, rows, boxW, boxH, toX, toY) {
    f.fill(-1);
    const L = S.lm; if (!L) return false;
    if (!S.fcv) { S.fcv = document.createElement("canvas"); S.fctx = S.fcv.getContext("2d", { willReadFrequently: true }); }
    const cv = S.fcv, c = S.fctx;
    if (cv.width !== cols || cv.height !== rows) { cv.width = cols; cv.height = rows; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cols, rows);
    c.setTransform(cols / boxW, 0, 0, rows / boxH, 0, 0);          // draw in box pixels, land on character cells
    const P = (i) => [toX(L[i * 2]), toY(L[i * 2 + 1])];
    const path = (idx, close) => { c.beginPath(); idx.forEach((i, j) => { const q = P(i); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); if (close) c.closePath(); };
    const cellW = boxW / cols, cellH = boxH / rows, lw = Math.max(cellW, cellH) * 0.9;
    const g = (v, a) => "rgba(" + v + "," + v + "," + v + "," + (a == null ? 1 : a) + ")";
    // face shape, lit from the front: brighter around the nose, darker towards the jaw and temples
    const tip = P(4), top = P(10), chin = P(152), rad = Math.hypot(chin[0] - top[0], chin[1] - top[1]) * 0.62;
    const grad = c.createRadialGradient(tip[0], tip[1] - rad * 0.15, rad * 0.1, tip[0], tip[1], rad);
    grad.addColorStop(0, g(205)); grad.addColorStop(0.6, g(165)); grad.addColorStop(1, g(120));
    path(OVAL, true); c.fillStyle = grad; c.fill();
    // features are drawn as SHADOWS (dark) on the lit face: soft blurred shade first, then the hard core
    const shade = (draw, blur, v, a) => { c.save(); c.filter = "blur(" + blur + "px)"; c.fillStyle = c.strokeStyle = g(v, a); draw(); c.restore(); };
    const eyes = () => { path(EYE_L, true); c.fill(); c.stroke(); path(EYE_R, true); c.fill(); c.stroke(); };
    c.lineCap = "round"; c.lineJoin = "round";
    c.lineWidth = lw * 2.2; shade(eyes, lw * 0.9, 40, 0.75);                     // eye sockets
    c.lineWidth = lw * 1.2; shade(() => { path(BROW_L); c.stroke(); path(BROW_R); c.stroke(); }, lw * 0.4, 30, 0.9);
    c.lineWidth = lw * 1.8; shade(() => { path(NOSE); c.stroke(); }, lw * 0.5, 25, 0.9);   // shade down the nose
    c.lineWidth = lw * 1.3; shade(() => { path(NOSTRILS); c.stroke(); }, lw * 0.3, 15, 0.95);
    c.lineWidth = lw * 1.4; shade(() => { path(LIPS_O, true); c.fill(); c.stroke(); }, lw * 0.4, 15, 1);
    c.fillStyle = g(0); c.lineWidth = lw * 0.6; c.strokeStyle = g(0); eyes();          // hard core of the eyes
    path(LIPS_I, true); c.fill();
    // bright, heavy outline so the face shape reads clearly
    c.filter = "none"; c.lineWidth = lw * 1.5; c.strokeStyle = g(255); path(OVAL, true); c.stroke();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const px = c.getImageData(0, 0, cols, rows).data;
    // distortion: rows of the face slide sideways on a moving wave, with the odd glitch band, like a bad signal
    const t = performance.now() / 1000, band = (Math.floor(t * 3) * 7919) % rows, bandOn = Math.sin(t * 1.7) > 0.55;
    for (let y = 0; y < rows; y++) {
      let sh = Math.sin(y * 0.55 + t * 4.2) * 1.6 + Math.sin(y * 0.17 - t * 1.3) * 1.2;
      if (bandOn && Math.abs(y - band) < 2) sh += 4 * Math.sign(Math.sin(t * 9));
      const si = Math.round(sh);
      for (let x = 0; x < cols; x++) {
        const sx = x - si; if (sx < 0 || sx >= cols) continue;
        const j = (y * cols + sx) * 4, a = px[j + 3];
        if (a > 40) f[y * cols + x] = (px[j] / 255) * (a / 255) + (1 - a / 255) * 0.3;
      }
    }
    return true;
  }

  /* Returning visitors who turned camera mode on and already granted the camera get it back automatically */
  async function shouldAutoStart() {
    let pref = null; try { pref = localStorage.getItem(PREF_KEY); } catch (e) { /* ignore */ }
    if (pref !== "on" || !supported || !navigator.permissions) return false;
    try { const p = await navigator.permissions.query({ name: "camera" }); return p.state === "granted"; } catch (e) { return false; }
  }

  window.HeroCam = {
    supported, start, stop, sample, shouldAutoStart,
    get active() { return S.active; }, get starting() { return S.starting; }, get mode() { return S.mode; },
    get face() { return S.faceBox; }, get faceScore() { return S.faceScore; }
  };
})();
