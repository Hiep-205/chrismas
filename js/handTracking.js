// Điều khiển cây thông Noel 3D bằng cử chỉ tay AI (MediaPipe Hands — tải theo yêu cầu)
// Các cử chỉ hỗ trợ (chuẩn trend TikTok):
// - Nắm tay (Fist)      -> Gom hạt thành Cây thông Noel
// - Xòe tay (Open Palm) -> Bung hạt thành Dải ngân hà & xoay theo tay
// - Chữ V (Peace)       -> Biến hình thành Trái tim 3D + Pháo hoa
// - Chụm ngón (Pinch)   -> Mở xem một thiệp/ảnh kỷ niệm

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Không thể tải ${src}`));
    document.head.appendChild(s);
  });
}

export class HandGestureController {
  constructor({ videoEl, canvasEl, statusEl, onGesture, onHandMove }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.statusEl = statusEl;
    this.onGesture = onGesture;
    this.onHandMove = onHandMove;

    this.active = false;
    this.stream = null;
    this.hands = null;
    this.rafId = null;
    this.lastGesture = '';
    this.gestureCooldown = 0;
  }

  async start() {
    if (this.active) return;
    this.statusEl.textContent = 'Đang tải AI MediaPipe...';

    await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js');

    this.statusEl.textContent = 'Đang mở camera...';
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: 'user' },
      audio: false,
    });

    this.videoEl.srcObject = this.stream;
    await this.videoEl.play();

    this.canvasEl.width = 320;
    this.canvasEl.height = 240;

    /* global Hands */
    this.hands = new window.Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`,
    });

    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.55,
    });

    this.hands.onResults((res) => this._handleResults(res));
    this.active = true;
    this.statusEl.textContent = 'Đưa tay trước camera nhé!';
    this._loop();
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.videoEl.srcObject = null;
    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    this.onHandMove(false, 0.5, 0.5);
  }

  async _loop() {
    if (!this.active) return;
    if (this.videoEl.readyState >= 2 && this.hands) {
      try {
        await this.hands.send({ image: this.videoEl });
      } catch {
        // Bỏ qua khung hình lỗi nhỏ
      }
    }
    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _handleResults(results) {
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;
    this.ctx.clearRect(0, 0, w, h);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      this.statusEl.textContent = 'Đang chờ bàn tay...';
      this.onHandMove(false, 0.5, 0.5);
      return;
    }

    const lm = results.multiHandLandmarks[0];
    this._drawHandSkeleton(lm, w, h);

    // Xoay không gian 3D theo vị trí lòng bàn tay (landmark 9)
    const palm = lm[9];
    this.onHandMove(true, 1.0 - palm.x, palm.y);

    // Nhận diện cử chỉ ngón tay
    const isExtended = (tip, pip) => lm[tip].y < lm[pip].y - 0.03;
    const indexUp = isExtended(8, 6);
    const middleUp = isExtended(12, 10);
    const ringUp = isExtended(16, 14);
    const pinkyUp = isExtended(20, 18);

    const pinchDist = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);

    let gesture = '';
    if (pinchDist < 0.055 && middleUp && ringUp) {
      gesture = 'pinch';
      this.statusEl.textContent = '👌 Chụm ngón — Xem thiệp';
    } else if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
      gesture = 'fist';
      this.statusEl.textContent = '✊ Nắm tay — Cây thông';
    } else if (indexUp && middleUp && !ringUp && !pinkyUp) {
      gesture = 'peace';
      this.statusEl.textContent = '✌️ Chữ V — Trái tim';
    } else if (indexUp && middleUp && ringUp && pinkyUp) {
      gesture = 'open';
      this.statusEl.textContent = '🖐 Xòe tay — Ngân hà';
    } else {
      this.statusEl.textContent = '✨ Đang xoay theo tay';
    }

    const now = performance.now();
    if (gesture && (gesture !== this.lastGesture || now - this.gestureCooldown > 2400)) {
      this.lastGesture = gesture;
      this.gestureCooldown = now;
      this.onGesture(gesture);
    }
  }

  _drawHandSkeleton(lm, w, h) {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20],
      [0, 17],
    ];

    this.ctx.strokeStyle = 'rgba(243, 208, 120, 0.85)';
    this.ctx.lineWidth = 2;
    for (const [a, b] of connections) {
      this.ctx.beginPath();
      this.ctx.moveTo(lm[a].x * w, lm[a].y * h);
      this.ctx.lineTo(lm[b].x * w, lm[b].y * h);
      this.ctx.stroke();
    }

    this.ctx.fillStyle = '#fff6d6';
    for (const p of lm) {
      this.ctx.beginPath();
      this.ctx.arc(p.x * w, p.y * h, 3, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }
}
