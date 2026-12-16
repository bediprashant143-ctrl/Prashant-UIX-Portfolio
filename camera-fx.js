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
   silhouette, face detection gives the tracking box. If MediaPipe
   can't load, a simple motion-only mode is used instead.
   ============================================================ */
(function () {
  const MP_VER = "1.4.0";
  const MP_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VER;
  const SEG_MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
  const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite";
  const PREF_KEY = "pb_hero_cam";

  const S = {
    active: false, starting: false, mode: "",       // mode: "ai" | "motion"
    stream: null, video: null, seg: null, face: null,
    mask: null, mw: 0, mh: 0,                        // latest person mask (low res, mirrored)
    prevMask: null, motion: null,                    // per-mask-pixel motion energy
    faceBox: null, faceScore: 0,                     // normalised to the video frame, mirrored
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
    try { face = await make(vision.FaceDetector, { baseOptions: { modelAssetPath: FACE_MODEL }, runningMode: "VIDEO", minDetectionConfidence: 0.5 }); } catch (e) { /* the silhouette still works */ }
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
        const r = S.face.detectForVideo(v, now), d = r && r.detections && r.detections[0];
        if (d && d.boundingBox) {
          const b = d.boundingBox, W = v.videoWidth, H = v.videoHeight;
          const nb = { x: 1 - (b.originX + b.width) / W, y: b.originY / H, w: b.width / W, h: b.height / H };
          S.faceBox = S.faceBox ? lerpBox(S.faceBox, nb, 0.45) : nb;
          S.faceScore = (d.categories && d.categories[0] && d.categories[0].score) || 0;
        } else { S.faceBox = null; S.faceScore = 0; }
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
    S.active = false; stopTracks(); S.mask = null; S.faceBox = null;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    if (remember !== false) { try { localStorage.setItem(PREF_KEY, "off"); } catch (e) { /* ignore */ } }
  }

  /* Sample the silhouette for a text grid that is shown in a box of boxW x boxH pixels (video is cover-fitted to the box) */
  function sample(cols, rows, boxW, boxH, out) {
    if (!S.mask || !S.video || !S.video.videoWidth) return null;
    const vw = S.video.videoWidth, vh = S.video.videoHeight, sc = Math.max(boxW / vw, boxH / vh);
    const dw = vw * sc, dh = vh * sc, ox = (dw - boxW) / 2, oy = (dh - boxH) / 2;
    const n = cols * rows;
    if (!out || out.p.length !== n) out = { p: new Float32Array(n), m: new Float32Array(n) };
    for (let y = 0; y < rows; y++) {
      const fy = (oy + (y + 0.5) * boxH / rows) / dh, my = Math.min(S.mh - 1, Math.max(0, Math.floor(fy * S.mh)));
      for (let x = 0; x < cols; x++) {
        const fx = (ox + (x + 0.5) * boxW / cols) / dw, mx = Math.min(S.mw - 1, Math.max(0, Math.floor(fx * S.mw)));
        const k = my * S.mw + mx;
        out.p[y * cols + x] = S.mode === "ai" ? S.mask[k] : 0;
        out.m[y * cols + x] = S.mode === "ai" ? S.motion[k] : S.mask[k];
      }
    }
    out.map = (b) => b && { x: (b.x * dw - ox) / boxW, y: (b.y * dh - oy) / boxH, w: (b.w * dw) / boxW, h: (b.h * dh) / boxH };
    return out;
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
