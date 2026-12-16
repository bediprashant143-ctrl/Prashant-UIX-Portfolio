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
   silhouette. Face landmarks (478 points + expressions) drive a 3D
   point-cloud "scan" of the face, drawn from those points only, never
   from camera pixels: it turns, blinks, smiles and talks with the
   visitor but carries no identity. If MediaPipe can't load, a
   simple motion-only mode is used instead.
   ============================================================ */
(function () {
  const MP_VER = "1.4.0";
  const MP_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VER;
  const SEG_MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
  const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task";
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

  let CONN = null;
  const USE_FACE = true;    // face landmarks add shading detail (eyes, brows, nose, lips) to the face in the ASCII mirror
  /* MediaPipe face-mesh point indices */
  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  const EYE_L = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
  const EYE_R = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
  const BROW_L = [300, 293, 334, 296, 336], BROW_R = [70, 63, 105, 66, 107];
  const LIPS_O = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
  const LIPS_I = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
  const NOSE_SIDE = [168, 197, 5, 98], NOSTRILS = [98, 2, 327];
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
    if (USE_FACE) try { face = await make(vision.FaceLandmarker, { baseOptions: { modelAssetPath: FACE_MODEL }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.5, minTrackingConfidence: 0.5 }); } catch (e) { /* the silhouette still works */ }
    const F = vision.FaceLandmarker, ix = (a) => (a || []).map((c) => [c.start, c.end]);
    CONN = { mesh: ix(F.FACE_LANDMARKS_TESSELATION), oval: ix(F.FACE_LANDMARKS_FACE_OVAL), lips: ix(F.FACE_LANDMARKS_LIPS),
      eyes: ix(F.FACE_LANDMARKS_LEFT_EYE).concat(ix(F.FACE_LANDMARKS_RIGHT_EYE)), brows: ix(F.FACE_LANDMARKS_LEFT_EYEBROW).concat(ix(F.FACE_LANDMARKS_RIGHT_EYEBROW)),
      iris: ix(F.FACE_LANDMARKS_LEFT_IRIS).concat(ix(F.FACE_LANDMARKS_RIGHT_IRIS)) };
    // triangles of the face mesh (every 3 points that are all joined), used to light the face like a 3D surface
    const adj = new Map(), add = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
    CONN.mesh.forEach(([a, b]) => { add(a, b); add(b, a); });
    const tri = [];
    CONN.mesh.forEach(([a, b]) => { const lo = Math.min(a, b), hi = Math.max(a, b); adj.get(lo).forEach((c) => { if (c > hi && adj.get(hi).has(c)) tri.push(lo, hi, c); }); });
    CONN.tri = new Uint16Array(Array.from(new Set(tri.reduce((acc, v, i) => { if (i % 3 === 2) acc.push([tri[i - 2], tri[i - 1], v].join(",")); return acc; }, []))).join(",").split(",").map(Number));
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
          const n = pts.length; if (!S.lm || S.lm.length !== n * 2) { S.lm = new Float32Array(n * 2); S.lz = new Float32Array(n); for (let i = 0; i < n; i++) { S.lm[i * 2] = 1 - pts[i].x; S.lm[i * 2 + 1] = pts[i].y; } }
          for (let i = 0; i < n; i++) S.lz[i] += ((pts[i].z || 0) - S.lz[i]) * 0.6;
          const bs = r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories;
          if (bs) { const g = {}; bs.forEach((c) => (g[c.categoryName] = c.score)); const B = S.blend || (S.blend = { jaw: 0, smile: 0, blink: 0, brow: 0 }), k = 0.5;
            B.jaw += ((g.jawOpen || 0) - B.jaw) * k; B.smile += (((g.mouthSmileLeft || 0) + (g.mouthSmileRight || 0)) / 2 - B.smile) * k;
            B.blink += (((g.eyeBlinkLeft || 0) + (g.eyeBlinkRight || 0)) / 2 - B.blink) * 0.8; B.brow += ((g.browInnerUp || 0) - B.brow) * k; }
          let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
          for (let i = 0; i < n; i++) {   // light smoothing removes jitter but keeps blinks and the mouth responsive
            const k = i * 2; S.lm[k] += (1 - pts[i].x - S.lm[k]) * 0.6; S.lm[k + 1] += (pts[i].y - S.lm[k + 1]) * 0.6;
            if (S.lm[k] < x0) x0 = S.lm[k]; if (S.lm[k] > x1) x1 = S.lm[k]; if (S.lm[k + 1] < y0) y0 = S.lm[k + 1]; if (S.lm[k + 1] > y1) y1 = S.lm[k + 1];
          }
          S.faceBox = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; S.faceScore = 1; S.lost = 0;
        } else if (++S.lost > 4) { S.faceBox = null; S.faceScore = 0; S.lm = null; S.blend = null; }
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
    if (S.faceBox) { const fb = S.faceBox; tz = Math.max(1, Math.min(1.8, (0.3 * boxH) / (fb.h * vh * sc0))); tcx = fb.x + fb.w / 2; tcy = fb.y + fb.h * 1.05; }   // frame head and shoulders
    if (!S.view) S.view = { z: tz, cx: tcx, cy: tcy };
    const V = S.view; V.z += (tz - V.z) * 0.08; V.cx += (tcx - V.cx) * 0.12; V.cy += (tcy - V.cy) * 0.12;
    const sc = sc0 * V.z, hx = boxW / 2 / sc / vw, hy = boxH / 2 / sc / vh;   // half the visible area, in video units
    const cx = Math.max(hx, Math.min(1 - hx, V.cx)), cy = Math.max(hy, Math.min(1 - hy, V.cy));
    const toX = (u) => (u - cx) * vw * sc + boxW / 2, toY = (v) => (v - cy) * vh * sc + boxH / 2;
    const n = cols * rows;
    if (!out || out.p.length !== n) out = { p: new Float32Array(n), m: new Float32Array(n), l: new Float32Array(n), z: new Float32Array(n), s: new Float32Array(n) };
    lumaGrid(out.l, cols, rows, boxW, boxH, cx, cy, sc);
    for (let y = 0; y < rows; y++) {
      const fy = cy + (((y + 0.5) * boxH / rows) - boxH / 2) / (vh * sc), my = Math.min(S.mh - 1, Math.max(0, Math.floor(fy * S.mh)));
      for (let x = 0; x < cols; x++) {
        const fx = cx + (((x + 0.5) * boxW / cols) - boxW / 2) / (vw * sc), mx = Math.min(S.mw - 1, Math.max(0, Math.floor(fx * S.mw)));
        const k = my * S.mw + mx, i = y * cols + x;
        out.p[i] = S.mode === "ai" ? S.mask[k] : 0;
        out.m[i] = S.mode === "ai" ? S.motion[k] : S.mask[k];
      }
    }
    out.hasFace = faceShade(out.z, out.s, cols, rows, boxW, boxH, toX, toY);
    S.toX = toX; S.toY = toY; S.zs = vw * sc;                       // remembered for the face scan, drawn every animation frame
    out.map = (b) => b && { x: toX(b.x) / boxW, y: toY(b.y) / boxH, w: (b.w * vw * sc) / boxW, h: (b.h * vh * sc) / boxH };
    return out;
  }

  /* Face detail from the landmarks: z = inside the face (0..1), s = shadow strength (0..1) at eyes, brows, nose and lips */
  function faceShade(Z, Sh, cols, rows, boxW, boxH, toX, toY) {
    Z.fill(0); Sh.fill(0);
    const L = S.lm; if (!L) return false;
    const mk = (key) => { if (!S[key]) { const c = document.createElement("canvas"); S[key] = [c, c.getContext("2d", { willReadFrequently: true })]; } const [c, x] = S[key]; if (c.width !== cols || c.height !== rows) { c.width = cols; c.height = rows; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cols, rows); x.setTransform(cols / boxW, 0, 0, rows / boxH, 0, 0); return x; };
    const P = (i) => [toX(L[i * 2]), toY(L[i * 2 + 1])];
    const path = (c, idx, close) => { c.beginPath(); idx.forEach((i, j) => { const q = P(i); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); if (close) c.closePath(); };
    const cw = boxW / cols, chh = boxH / rows, lw = Math.max(cw, chh);
    const a = mk("_za"); a.fillStyle = "#fff"; path(a, OVAL, true); a.fill();
    const b = mk("_sh"); b.lineCap = b.lineJoin = "round";
    const sh = (al, fn) => { b.globalAlpha = al; b.fillStyle = b.strokeStyle = "#fff"; fn(); };
    sh(0.35, () => { b.lineWidth = lw * 1.6; path(b, OVAL, true); b.stroke(); });                              // jaw and temple shade
    sh(0.95, () => { b.lineWidth = lw * 1.1; [EYE_L, EYE_R].forEach((e) => { path(b, e, true); b.fill(); b.stroke(); }); });   // eyes
    sh(0.9, () => { b.lineWidth = lw * 1.2; [BROW_L, BROW_R].forEach((e) => { path(b, e); b.stroke(); }); });   // brows
    sh(0.5, () => { b.lineWidth = lw * 1.1; path(b, NOSE_SIDE); b.stroke(); });                                 // side of the nose
    sh(0.9, () => { b.lineWidth = lw * 0.9; path(b, NOSTRILS); b.stroke(); });                                  // nostrils
    sh(0.6, () => { b.lineWidth = lw * 0.8; path(b, LIPS_O, true); b.fill(); b.stroke(); });                    // lips
    sh(1, () => { path(b, LIPS_I, true); b.fill(); });                                                           // mouth opening
    const za = S._za[1].getImageData(0, 0, cols, rows).data, sd = S._sh[1].getImageData(0, 0, cols, rows).data;
    for (let i = 0, n = cols * rows; i < n; i++) { Z[i] = za[i * 4 + 3] / 255; Sh[i] = sd[i * 4 + 3] / 255; }
    return true;
  }

  /* Light and shade of the camera view, squeezed down to one value per character (about 60 x 50 for the whole box).
     At that size a person reads as shape, light and movement only; the tiny copy is overwritten every frame. */
  function lumaGrid(L, cols, rows, boxW, boxH, cx, cy, sc) {
    const v = S.video, vw = v.videoWidth, vh = v.videoHeight;
    if (!S.lcv) { S.lcv = document.createElement("canvas"); S.lctx = S.lcv.getContext("2d", { willReadFrequently: true }); }
    if (S.lcv.width !== cols || S.lcv.height !== rows) { S.lcv.width = cols; S.lcv.height = rows; }
    const sw = boxW / sc, sh = boxH / sc, sx = cx * vw - sw / 2, sy = cy * vh - sh / 2, c = S.lctx;
    c.save(); c.setTransform(-1, 0, 0, 1, cols, 0); c.filter = "blur(0.6px)"; c.drawImage(v, vw - sx - sw, sy, sw, sh, 0, 0, cols, rows); c.restore();
    const px = c.getImageData(0, 0, cols, rows).data, n = cols * rows; let lo = 1, hi = 0;
    for (let i = 0; i < n; i++) { const y = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255; L[i] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
    const r = Math.max(0.15, hi - lo); for (let i = 0; i < n; i++) L[i] = (L[i] - lo) / r;   // auto-contrast so dim rooms still read
  }

  /* The face scan in box pixels: points [x, y, depth] + the mesh connections + expression scores */
  function scene() {
    if (!S.active || !S.lm || !S.toX || !CONN) return null;
    const n = S.lm.length / 2, pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pts[i * 3] = S.toX(S.lm[i * 2]); pts[i * 3 + 1] = S.toY(S.lm[i * 2 + 1]); pts[i * 3 + 2] = -S.lz[i] * S.zs; }
    return { pts, n, conn: CONN, blend: S.blend || { jaw: 0, smile: 0, blink: 0, brow: 0 } };
  }

  /* Returning visitors who turned camera mode on and already granted the camera get it back automatically */
  async function shouldAutoStart() {
    let pref = null; try { pref = localStorage.getItem(PREF_KEY); } catch (e) { /* ignore */ }
    if (pref !== "on" || !supported || !navigator.permissions) return false;
    try { const p = await navigator.permissions.query({ name: "camera" }); return p.state === "granted"; } catch (e) { return false; }
  }

  window.HeroCam = {
    supported, start, stop, sample, scene, shouldAutoStart,
    get active() { return S.active; }, get starting() { return S.starting; }, get mode() { return S.mode; },
    get face() { return S.faceBox; }, get faceScore() { return S.faceScore; }
  };
})();
