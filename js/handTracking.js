// Điều khiển cây thông Noel 3D bằng cử chỉ tay AI (MediaPipe Hands — tải theo yêu cầu)
// Các cử chỉ hỗ trợ:
// - Nắm tay (✊ Fist)      -> Gom hạt thành Cây thông Noel
// - Xòe tay (🖐 Open Palm) -> Bung hạt thành Dải ngân hà & xoay 3D chính xác theo tay
// - Chữ V (✌️ Peace)       -> Biến hình thành Trái tim 3D + Pháo hoa
// - Giữ chụm ngón (👌)     -> Phóng to dần thiệp lời chúc (thả tay ra tự động thu nhỏ & tắt)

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

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class HandGestureController {
  constructor({ videoEl, canvasEl, statusEl, onGesture, onPinchChange, onHandMove }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.statusEl = statusEl;
    this.onGesture = onGesture || (() => {});
    this.onPinchChange = onPinchChange || (() => {});
    this.onHandMove = onHandMove || (() => {});

    this.active = false;
    this.isSending = false;
    this.stream = null;
    this.hands = null;
    this.rafId = null;

    // Lọc vị trí tay thích ứng (di nhanh -> bám tức thì; đứng yên -> không rung)
    this.smoothX = 0.5;
    this.smoothY = 0.5;
    this.hasSmoothInit = false;

    // Ổn định trạng thái cử chỉ (tránh nhấp nháy nhưng phản hồi cực nhanh)
    this.pendingModeGesture = '';
    this.pendingModeFrames = 0;
    this.activeModeGesture = '';
    this.lastFireworkTime = 0;

    // Trạng thái giữ/thả cử chỉ 👌 (xem lời chúc)
    this.isPinching = false;
    this.pinchOnFrames = 0;
    this.pinchOffFrames = 0;
  }

  async start() {
    if (this.active) return;
    this.statusEl.textContent = 'Đang tải AI MediaPipe...';

    await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js');

    this.statusEl.textContent = 'Đang mở camera...';
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 30 }, facingMode: 'user' },
      audio: false,
    });

    this.videoEl.srcObject = this.stream;
    await this.videoEl.play();

    this.canvasEl.width = 320;
    this.canvasEl.height = 240;

    this.hands = new window.Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`,
    });

    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.5,
    });

    this.hands.onResults((res) => this._handleResults(res));
    this.active = true;
    this.hasSmoothInit = false;
    this.isPinching = false;
    this.pinchOnFrames = 0;
    this.pinchOffFrames = 0;
    this.activeModeGesture = '';
    this.statusEl.textContent = 'Đưa tay trước camera nhé!';
    this._loop();
  }

  stop() {
    this.active = false;
    this.isSending = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.isPinching) {
      this.isPinching = false;
      this.onPinchChange(false);
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.videoEl.srcObject = null;
    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    this.onHandMove(false, 0.5, 0.5);
  }

  _loop() {
    if (!this.active) return;

    // Không chồng lệnh send() để triệt tiêu hoàn toàn độ trễ hàng đợi
    if (!this.isSending && this.videoEl.readyState >= 2 && this.hands) {
      this.isSending = true;
      this.hands
        .send({ image: this.videoEl })
        .catch(() => {})
        .finally(() => {
          this.isSending = false;
        });
    }

    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _handleResults(results) {
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;
    this.ctx.clearRect(0, 0, w, h);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      this.statusEl.textContent = 'Đang chờ bàn tay...';
      this.hasSmoothInit = false;
      this.onHandMove(false, this.smoothX, this.smoothY);

      // Nếu đang xem lời chúc mà bỏ tay ra khỏi camera -> tự động tắt sau vài khung hình
      if (this.isPinching) {
        this.pinchOffFrames++;
        if (this.pinchOffFrames >= 5) {
          this.isPinching = false;
          this.pinchOnFrames = 0;
          this.pinchOffFrames = 0;
          this.onPinchChange(false);
        }
      }
      return;
    }

    const lm = results.multiHandLandmarks[0];
    this._drawHandSkeleton(lm, w, h);

    // 1. Theo dõi vị trí lòng bàn tay mượt + độ nhạy cao + chống rung khi đứng yên
    const rawX = 1.0 - lm[9].x;
    const rawY = lm[9].y;
    if (!this.hasSmoothInit) {
      this.smoothX = rawX;
      this.smoothY = rawY;
      this.hasSmoothInit = true;
    } else {
      const speed = Math.hypot(rawX - this.smoothX, rawY - this.smoothY);
      // Deadzone nhỏ lọc nhiễu micro; tay di chuyển nhanh -> bám ngay (alpha cao)
      if (speed > 0.004) {
        const alpha = Math.min(0.72, Math.max(0.22, speed * 9.5));
        this.smoothX += (rawX - this.smoothX) * alpha;
        this.smoothY += (rawY - this.smoothY) * alpha;
      }
    }
    this.onHandMove(true, this.smoothX, this.smoothY);

    // 2. Chuẩn hóa theo kích thước bàn tay (cổ tay -> gốc ngón giữa) để gần hay xa đều chính xác
    const wrist = lm[0];
    const handSize = Math.max(0.06, dist2D(wrist, lm[9]));

    // Kiểm tra ngón duỗi dựa trên khoảng cách tới cổ tay (chính xác kể cả khi nghiêng tay)
    const isExtended = (tipIdx, pipIdx) =>
      dist2D(lm[tipIdx], wrist) > dist2D(lm[pipIdx], wrist) * 1.14;

    const indexUp = isExtended(8, 6);
    const middleUp = isExtended(12, 10);
    const ringUp = isExtended(16, 14);
    const pinkyUp = isExtended(20, 18);

    const pinchRatio = dist2D(lm[4], lm[8]) / handSize;
    const otherExtendedCount = (middleUp ? 1 : 0) + (ringUp ? 1 : 0) + (pinkyUp ? 1 : 0);

    // Ngưỡng trễ (hysteresis) cho cử chỉ 👌: bắt nhạy, giữ chắc, thả ra là tắt ngay
    const pinchThreshold = this.isPinching ? 0.5 : 0.36;
    const pinchDetected = pinchRatio < pinchThreshold && otherExtendedCount >= 2;

    if (pinchDetected) {
      this.pinchOffFrames = 0;
      this.pinchOnFrames++;
      if (!this.isPinching && this.pinchOnFrames >= 3) {
        this.isPinching = true;
        this.onPinchChange(true);
      }
      this.statusEl.textContent = '👌 Đang xem lời chúc (thả tay để đóng)';
      return;
    } else if (this.isPinching) {
      this.pinchOnFrames = 0;
      this.pinchOffFrames++;
      if (this.pinchOffFrames >= 4) {
        this.isPinching = false;
        this.pinchOffFrames = 0;
        this.onPinchChange(false);
      } else {
        // Chờ đủ 4 frame (~130ms) để chắc chắn đã thả tay, tránh chớp tắt
        return;
      }
    } else {
      this.pinchOnFrames = 0;
      this.pinchOffFrames = 0;
    }

    // 3. Các cử chỉ chuyển chế độ 3D (phản hồi nhanh trong ~3 frame)
    let detectedMode = '';
    if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
      detectedMode = 'fist';
      this.statusEl.textContent = '✊ Nắm tay — Cây thông';
    } else if (indexUp && middleUp && !ringUp && !pinkyUp) {
      detectedMode = 'peace';
      this.statusEl.textContent = '✌️ Chữ V — Trái tim';
    } else if (indexUp && middleUp && ringUp && pinkyUp && pinchRatio >= 0.4) {
      detectedMode = 'open';
      this.statusEl.textContent = '🖐 Xòe tay — Ngân hà';
    } else {
      this.statusEl.textContent = '✨ Di tay để xoay 360°';
    }

    if (detectedMode) {
      if (detectedMode === this.pendingModeGesture) {
        this.pendingModeFrames++;
      } else {
        this.pendingModeGesture = detectedMode;
        this.pendingModeFrames = 1;
      }

      if (this.pendingModeFrames >= 3) {
        const now = performance.now();
        if (detectedMode !== this.activeModeGesture) {
          this.activeModeGesture = detectedMode;
          this.lastFireworkTime = now;
          this.onGesture(detectedMode);
        } else if (detectedMode === 'peace' && now - this.lastFireworkTime > 2600) {
          // Giữ chữ V lâu hơn sẽ bắn thêm pháo hoa nhẹ
          this.lastFireworkTime = now;
          this.onGesture('peace');
        }
      }
    } else {
      this.pendingModeGesture = '';
      this.pendingModeFrames = 0;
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

    this.ctx.strokeStyle = this.isPinching
      ? 'rgba(255, 224, 130, 0.98)'
      : 'rgba(243, 208, 120, 0.85)';
    this.ctx.lineWidth = this.isPinching ? 2.5 : 2;
    for (const [a, b] of connections) {
      this.ctx.beginPath();
      this.ctx.moveTo(lm[a].x * w, lm[a].y * h);
      this.ctx.lineTo(lm[b].x * w, lm[b].y * h);
      this.ctx.stroke();
    }

    this.ctx.fillStyle = '#fff6d6';
    for (let i = 0; i < lm.length; i++) {
      const p = lm[i];
      const r = this.isPinching && (i === 4 || i === 8) ? 5 : 3;
      this.ctx.beginPath();
      this.ctx.arc(p.x * w, p.y * h, r, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }
}
