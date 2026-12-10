/* =========================================================
   JOBGENIE - CAMERA PROCTOR (100% Free, Client-Side)
   ---------------------------------------------------------
   1. Checks for a working camera before allowing a test/interview.
   2. Detects face presence, stepping away from screen, and
      excessive movement using browser FaceDetector / MediaPipe
      with an automatic built-in canvas presence/motion fallback.
   3. Raises live warnings and logs them to the session summary.
   ========================================================= */

class CameraProctor {
  constructor({ videoEl, statusEl, warnCountEl, warnLogEl, bannerEl, onBlocked, onWarning }) {
    this.video = videoEl;
    this.statusEl = statusEl;
    this.warnCountEl = warnCountEl;
    this.warnLogEl = warnLogEl;
    this.bannerEl = bannerEl;
    this.onBlocked = onBlocked || (() => {});
    this.onWarning = onWarning || (() => {});

    this.stream = null;
    this.running = false;
    this.warnings = [];
    this.lastWarnAt = {};
    this.absentSince = null;
    this.movedSince = null;
    this.prevFrame = null;
    this.detector = null;
    this.detectorKind = 'canvas';
    this.timer = null;
    this.audioCtx = null;

    this.canvas = document.createElement('canvas');
    this.canvas.width = 96;
    this.canvas.height = 72;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  // Check whether any camera device exists before starting
  static async hasCameraDevice() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, reason: 'Camera API is not supported in this browser (or requires localhost / HTTPS).' };
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter(d => d.kind === 'videoinput');
      if (!cams.length) {
        return { ok: false, reason: 'No camera detected on this device. Connect a webcam to take this test.' };
      }
      return { ok: true, count: cams.length };
    } catch (err) {
      return { ok: false, reason: 'Unable to check camera devices: ' + err.message };
    }
  }

  // Request camera permission and verify live video stream
  async startCamera() {
    const devCheck = await CameraProctor.hasCameraDevice();
    if (!devCheck.ok) return devCheck;

    this.stop();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
    } catch (err) {
      const msg = err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError'
        ? 'No camera found on this device. You cannot take this test without a camera.'
        : err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Camera permission was denied. Allow camera access in your browser to start.'
          : 'Camera could not be started (' + err.message + ').';
      return { ok: false, reason: msg };
    }

    const track = this.stream.getVideoTracks()[0];
    if (!track || track.readyState !== 'live') {
      this.stop();
      return { ok: false, reason: 'Camera video track is not active.' };
    }

    track.addEventListener('ended', () => {
      if (this.running) {
        this.addWarning('Camera disconnected during the session.', 'camera', true);
        this.setStatus('Camera disconnected', 'warn');
        this.onBlocked('Camera disconnected. Reconnect your camera to continue.');
      }
    });

    this.video.srcObject = this.stream;
    await new Promise(resolve => {
      if (this.video.readyState >= 2) return resolve();
      this.video.onloadedmetadata = () => resolve();
      setTimeout(resolve, 1500);
    });
    await this.video.play().catch(() => {});

    this.initFaceDetector();
    return { ok: true };
  }

  // Try native browser FaceDetector first, then free MediaPipe FaceDetector; keep canvas fallback ready
  async initFaceDetector() {
    if ('FaceDetector' in window) {
      try {
        this.detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 3 });
        this.detectorKind = 'native';
        return;
      } catch (_) {}
    }

    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const vision = await mod.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      this.detector = await mod.FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'
        },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.5
      });
      this.detectorKind = 'mediapipe';
    } catch (_) {
      this.detectorKind = 'canvas';
    }
  }

  startMonitoring() {
    this.running = true;
    this.warnings = [];
    this.lastWarnAt = {};
    this.absentSince = null;
    this.movedSince = null;
    this.prevFrame = null;
    this.renderWarnings();
    this.setStatus('Monitoring active · Face centered', 'ok');

    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 400);
  }

  stop() {
    this.running = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
    if (this.video) this.video.srcObject = null;
  }

  setStatus(text, state) {
    if (!this.statusEl) return;
    this.statusEl.textContent = text;
    this.statusEl.dataset.state = state || 'ok';
  }

  beep() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
      const ctx = this.audioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 720;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch (_) {}
  }

  addWarning(msg, kind = 'general', force = false) {
    const now = Date.now();
    if (!force && this.lastWarnAt[kind] && now - this.lastWarnAt[kind] < 4000) return;
    this.lastWarnAt[kind] = now;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    this.warnings.unshift({ msg, kind, time });
    this.renderWarnings();
    this.beep();
    if (typeof toast === 'function') toast(msg);
    this.onWarning(msg, this.warnings.length);
  }

  renderWarnings() {
    if (this.warnCountEl) this.warnCountEl.textContent = this.warnings.length;
    if (this.bannerEl) {
      if (this.warnings.length) {
        this.bannerEl.hidden = false;
        this.bannerEl.textContent = '⚠ ' + this.warnings[0].msg;
      } else {
        this.bannerEl.hidden = true;
      }
    }
    if (this.warnLogEl) {
      this.warnLogEl.innerHTML = this.warnings.length
        ? this.warnings.slice(0, 4).map(w => `<li><small>${esc(w.time)}</small> ${esc(w.msg)}</li>`).join('')
        : '<li class="mute">No warnings so far. Stay centered in front of the camera.</li>';
    }
  }

  // Analyze video frame for face presence, off-screen movement, and excessive motion
  async tick() {
    if (!this.running || !this.video || this.video.readyState < 2) return;
    const track = this.stream && this.stream.getVideoTracks()[0];
    if (!track || track.readyState !== 'live') {
      this.addWarning('Camera stream stopped. Keep your camera on.', 'camera');
      this.setStatus('Camera inactive', 'warn');
      return;
    }

    const w = this.canvas.width, h = this.canvas.height;
    this.ctx.drawImage(this.video, 0, 0, w, h);
    const frame = this.ctx.getImageData(0, 0, w, h).data;

    // 1. Brightness & motion delta calculation
    let lumSum = 0, motionCount = 0, skinCount = 0, skinX = 0, skinY = 0;
    const total = w * h;

    for (let i = 0; i < frame.length; i += 4) {
      const r = frame[i], g = frame[i + 1], b = frame[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lumSum += lum;

      if (this.prevFrame) {
        const prevLum = this.prevFrame[i >> 2];
        if (Math.abs(lum - prevLum) > 26) motionCount++;
      }

      // YCbCr skin-region heuristic for fallback presence + centering check
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      if (lum > 45 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173) {
        const idx = i >> 2;
        skinCount++;
        skinX += idx % w;
        skinY += Math.floor(idx / w);
      }
    }

    const currentLum = new Uint8Array(total);
    for (let i = 0; i < frame.length; i += 4) {
      currentLum[i >> 2] = 0.299 * frame[i] + 0.587 * frame[i + 1] + 0.114 * frame[i + 2];
    }
    const motionRatio = this.prevFrame ? motionCount / total : 0;
    this.prevFrame = currentLum;

    const avgLum = lumSum / total;
    if (avgLum < 12) {
      this.setStatus('Camera blocked or too dark', 'warn');
      this.addWarning('Camera appears covered or too dark. Please uncover your camera.', 'dark');
      return;
    }

    // 2. Face detection (ML when available, canvas skin-cluster fallback otherwise)
    let faces = null;
    if (this.detector && this.detectorKind === 'native') {
      try {
        const res = await this.detector.detect(this.video);
        faces = res.map(f => ({
          cx: (f.boundingBox.x + f.boundingBox.width / 2) / (this.video.videoWidth || 640),
          cy: (f.boundingBox.y + f.boundingBox.height / 2) / (this.video.videoHeight || 480)
        }));
      } catch (_) {}
    } else if (this.detector && this.detectorKind === 'mediapipe') {
      try {
        const res = this.detector.detectForVideo(this.video, performance.now());
        const vw = this.video.videoWidth || 640, vh = this.video.videoHeight || 480;
        faces = (res.detections || []).map(d => ({
          cx: (d.boundingBox.originX + d.boundingBox.width / 2) / vw,
          cy: (d.boundingBox.originY + d.boundingBox.height / 2) / vh
        }));
      } catch (_) {}
    }

    let facePresent = false;
    let offCenter = false;
    let multipleFaces = false;

    if (faces !== null) {
      facePresent = faces.length > 0;
      multipleFaces = faces.length > 1;
      if (facePresent) {
        const { cx, cy } = faces[0];
        offCenter = cx < 0.2 || cx > 0.8 || cy < 0.15 || cy > 0.85;
      }
    } else {
      // Fallback: requires plausible central skin-tone region
      const skinRatio = skinCount / total;
      facePresent = skinRatio > 0.025;
      if (facePresent) {
        const cx = (skinX / skinCount) / w;
        const cy = (skinY / skinCount) / h;
        offCenter = cx < 0.18 || cx > 0.82 || cy < 0.12 || cy > 0.88;
      }
    }

    const now = Date.now();

    if (!facePresent) {
      if (!this.absentSince) this.absentSince = now;
      if (now - this.absentSince >= 1200) {
        this.setStatus('Face not detected · Moved away!', 'warn');
        this.addWarning('Warning: Face not detected — you moved away from the screen.', 'absent');
      } else {
        this.setStatus('Looking for face...', 'warn');
      }
      return;
    }

    this.absentSince = null;

    if (multipleFaces) {
      this.setStatus('Multiple faces detected', 'warn');
      this.addWarning('Warning: Multiple faces detected in camera view.', 'multi');
      return;
    }

    if (offCenter || motionRatio > 0.28) {
      if (!this.movedSince) this.movedSince = now;
      if (offCenter || now - this.movedSince >= 800) {
        this.setStatus('Movement / off-center detected', 'warn');
        this.addWarning('Warning: Excessive movement or looking away from screen detected.', 'move');
      }
      return;
    }

    this.movedSince = null;
    this.setStatus('Camera active · Face detected', 'ok');
  }
}
