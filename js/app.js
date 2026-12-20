import { ChristmasScene, THEMES } from './scene.js';
import { ChristmasAudio } from './audio.js';
import { HandGestureController } from './handTracking.js';

const DEFAULT_WISH = {
  to: 'những người bạn thân mến',
  from: 'Một người bạn luôn nhớ đến bạn ✨',
  msg: 'Chúc bạn một mùa Giáng Sinh thật ấm áp, rực rỡ như ngàn vì sao trên cây thông này. Mong mọi điều bình an, niềm vui và những giấc mơ đẹp nhất sẽ mỉm cười với bạn trong năm mới sắp tới!',
  theme: 'gold',
};

function parseUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const to = (params.get('to') || '').trim();
  const from = (params.get('from') || '').trim();
  const msg = (params.get('msg') || '').trim();
  const theme = (params.get('theme') || '').trim();

  return {
    hasCustom: Boolean(to || from || msg),
    to: to || DEFAULT_WISH.to,
    from: from || DEFAULT_WISH.from,
    msg: msg || DEFAULT_WISH.msg,
    theme: THEMES[theme] ? theme : DEFAULT_WISH.theme,
  };
}

function showToast(text, duration = 2600) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('show'), duration);
}

// Khởi tạo dữ liệu cá nhân hóa từ URL
const giftData = parseUrlParams();

// Tham chiếu DOM
const introOverlay = document.getElementById('intro-overlay');
const introTitle = document.getElementById('intro-title');
const introSubtitle = document.getElementById('intro-subtitle');
const topBar = document.getElementById('top-bar');
const bottomDock = document.getElementById('bottom-dock');
const recipientTag = document.getElementById('greeting-recipient-tag');
const mainHeading = document.getElementById('main-heading');

const btnOpenGift = document.getElementById('btn-open-gift');
const btnMusic = document.getElementById('btn-music');
const iconMusicOn = document.getElementById('icon-music-on');
const iconMusicOff = document.getElementById('icon-music-off');
const musicLabel = document.getElementById('music-label');

const btnHandTrack = document.getElementById('btn-hand-track');
const webcamPanel = document.getElementById('webcam-panel');
const btnCloseCam = document.getElementById('btn-close-cam');

const btnFirework = document.getElementById('btn-firework');
const btnCardModal = document.getElementById('btn-card-modal');
const btnShareOpen = document.getElementById('btn-share-open');
const photoUpload = document.getElementById('photo-upload');

const wishModal = document.getElementById('wish-modal');
const shareModal = document.getElementById('share-modal');
const photoModal = document.getElementById('photo-modal');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');

const wishCardTo = document.getElementById('wish-card-to');
const wishCardBody = document.getElementById('wish-card-body');
const wishCardFrom = document.getElementById('wish-card-from');
const wishGestureHint = document.getElementById('wish-gesture-hint');

// Quản lý đóng/mở modal có hiệu ứng phóng to dần lên & thu nhỏ dần êm ái
const modalCloseTimers = new WeakMap();
let wishOpenedByGesture = false;

function openModal(el) {
  if (!el) return;
  const pending = modalCloseTimers.get(el);
  if (pending) {
    clearTimeout(pending);
    modalCloseTimers.delete(el);
  }
  el.classList.remove('hidden', 'is-closing');
  // Force reflow để CSS transition phóng to dần từ scale nhỏ luôn chạy mượt
  void el.offsetWidth;
  requestAnimationFrame(() => {
    el.classList.add('is-open');
  });
}

function closeModal(el) {
  if (!el || el.classList.contains('hidden')) return;
  el.classList.remove('is-open');
  el.classList.add('is-closing');

  const pending = modalCloseTimers.get(el);
  if (pending) clearTimeout(pending);

  const timer = setTimeout(() => {
    el.classList.add('hidden');
    el.classList.remove('is-closing');
    if (el === wishModal) {
      wishOpenedByGesture = false;
      wishGestureHint?.classList.add('hidden');
    }
    modalCloseTimers.delete(el);
  }, 440);
  modalCloseTimers.set(el, timer);
}

const inputTo = document.getElementById('input-to');
const inputFrom = document.getElementById('input-from');
const inputMsg = document.getElementById('input-msg');
const inputTheme = document.getElementById('input-theme');
const generatedLink = document.getElementById('generated-link');
const btnCopyLink = document.getElementById('btn-copy-link');
const btnPreviewWish = document.getElementById('btn-preview-wish');
const btnNativeShare = document.getElementById('btn-native-share');

function applyGiftText(data) {
  if (data.hasCustom) {
    introTitle.textContent = `Gửi ${data.to} một món quà Giáng Sinh`;
    introSubtitle.textContent = `${data.from} đã chuẩn bị cây thông Noel 3D cùng một lời chúc đặc biệt dành riêng cho bạn.`;
    recipientTag.textContent = `GỬI TẶNG ${data.to.toUpperCase()}`;
    mainHeading.textContent = 'Giáng Sinh An Lành';
  } else {
    recipientTag.textContent = 'MERRY CHRISTMAS 2026';
    mainHeading.textContent = 'Giáng Sinh An Lành';
  }

  wishCardTo.textContent = `Gửi ${data.to},`;
  wishCardBody.textContent = data.msg;
  wishCardFrom.textContent = `— ${data.from}`;
}

applyGiftText(giftData);

// Khởi tạo âm thanh & cảnh 3D
const audio = new ChristmasAudio();
const scene = new ChristmasScene(document.getElementById('canvas-container'), {
  onCardClick: (card) => {
    lightboxImg.src = card.dataUrl;
    lightboxCaption.textContent = card.caption || 'Kỷ niệm Giáng Sinh';
    openModal(photoModal);
    audio.playSparkleChime();
  },
  onFireworkBurst: () => {
    audio.playFireworkSound();
  },
});

// Áp dụng màu theme từ URL nếu có
function setActiveThemeUI(themeKey) {
  scene.setTheme(themeKey);
  document.querySelectorAll('.swatch').forEach((el) => {
    el.classList.toggle('active', el.dataset.theme === themeKey);
  });
  inputTheme.value = themeKey;
}
setActiveThemeUI(giftData.theme);

function setActiveModeUI(mode) {
  scene.setMode(mode);
  document.querySelectorAll('.dock-btn[data-mode]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
}

function updateMusicUI(playing) {
  iconMusicOn.classList.toggle('hidden', !playing);
  iconMusicOff.classList.toggle('hidden', playing);
  btnMusic.classList.toggle('active', playing);
  musicLabel.textContent = playing ? 'Đang phát' : 'Bật nhạc';
}

// 1. Nút mở quà (Intro Overlay)
btnOpenGift.addEventListener('click', () => {
  introOverlay.classList.add('fade-out');
  topBar.classList.remove('ui-hidden');
  bottomDock.classList.remove('ui-hidden');

  audio.playSparkleChime();
  audio.start();
  updateMusicUI(true);

  scene.pulseEffect();
  scene.launchFireworkSalvo(4);

  if (giftData.hasCustom) {
    setTimeout(() => {
      wishOpenedByGesture = false;
      wishGestureHint?.classList.add('hidden');
      openModal(wishModal);
    }, 1450);
  } else {
    showToast('✨ Kéo để xoay 360° • Nhấp đúp bầu trời để bắn pháo hoa!', 3600);
  }
});

// 2. Bật / tắt nhạc hộp Giáng sinh
btnMusic.addEventListener('click', () => {
  const playing = audio.toggle();
  updateMusicUI(playing);
  showToast(playing ? '🎵 Đang phát giai điệu hộp nhạc Giáng Sinh' : '🔇 Đã tạm tắt nhạc');
});

// 3. Chuyển chế độ biến hình (Cây thông / Ngân hà / Trái tim)
document.querySelectorAll('.dock-btn[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    setActiveModeUI(mode);
    audio.playSparkleChime();
    const labels = {
      tree: '🎄 Chế độ Cây Thông Noel',
      galaxy: '🌌 Chế độ Dải Ngân Hà — Kéo xoay 360° cực đẹp!',
      heart: '💖 Chế độ Trái Tim Ấm Áp',
    };
    showToast(labels[mode]);
  });
});

// 4. Đổi bảng màu ánh sáng
document.querySelectorAll('.swatch').forEach((swatch) => {
  swatch.addEventListener('click', () => {
    const key = swatch.dataset.theme;
    setActiveThemeUI(key);
    audio.playSparkleChime();
    showToast(`🎨 Đã đổi sang tông: ${THEMES[key].name}`);
  });
});

// 5. Pháo hoa
btnFirework.addEventListener('click', () => {
  scene.launchFireworkSalvo(5);
  showToast('🎆 Pháo hoa chúc mừng Giáng Sinh!');
});

// 6. Treo ảnh kỷ niệm từ máy lên cây thông 3D
photoUpload.addEventListener('change', (e) => {
  if (!e.target.files || !e.target.files.length) return;
  scene.addUserPhotos(e.target.files);
  audio.playSparkleChime();
  showToast(`📸 Đã treo ${Math.min(e.target.files.length, 12)} ảnh lên cây thông! Bấm vào ảnh để phóng to.`);
  e.target.value = '';
});

// 7. Modal Thiệp Chúc
btnCardModal.addEventListener('click', () => {
  wishOpenedByGesture = false;
  wishGestureHint?.classList.add('hidden');
  openModal(wishModal);
  audio.playSparkleChime();
});

document.getElementById('btn-wish-firework').addEventListener('click', () => {
  closeModal(wishModal);
  scene.launchFireworkSalvo(6);
});

document.getElementById('btn-wish-create-own').addEventListener('click', () => {
  closeModal(wishModal);
  setTimeout(openShareModal, 220);
});

// 8. Modal Tạo Link Cá Nhân Hóa Gửi Bạn Bè
function buildShareUrl() {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  const toVal = inputTo.value.trim();
  const fromVal = inputFrom.value.trim();
  const msgVal = inputMsg.value.trim();
  const themeVal = inputTheme.value;

  if (toVal) params.set('to', toVal);
  if (fromVal) params.set('from', fromVal);
  if (msgVal) params.set('msg', msgVal);
  if (themeVal && themeVal !== 'gold') params.set('theme', themeVal);

  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

function updateGeneratedLink() {
  generatedLink.value = buildShareUrl();
}

function openShareModal() {
  if (!inputTo.value && giftData.hasCustom) inputTo.value = giftData.to;
  if (!inputFrom.value && giftData.hasCustom) inputFrom.value = giftData.from;
  if (!inputMsg.value) inputMsg.value = giftData.msg;
  inputTheme.value = scene.themeKey;
  updateGeneratedLink();
  openModal(shareModal);

  if (navigator.share) {
    btnNativeShare.classList.remove('hidden');
  }
}

btnShareOpen.addEventListener('click', openShareModal);
[inputTo, inputFrom, inputMsg, inputTheme].forEach((el) => {
  el.addEventListener('input', updateGeneratedLink);
  el.addEventListener('change', updateGeneratedLink);
});

btnCopyLink.addEventListener('click', async () => {
  const url = buildShareUrl();
  generatedLink.value = url;
  try {
    await navigator.clipboard.writeText(url);
    showToast('✅ Đã sao chép link! Gửi ngay cho bạn bè nhé 💌', 3200);
  } catch {
    generatedLink.select();
    document.execCommand('copy');
    showToast('✅ Đã sao chép đường link!', 2800);
  }
});

btnPreviewWish.addEventListener('click', () => {
  const custom = {
    hasCustom: Boolean(inputTo.value.trim() || inputFrom.value.trim() || inputMsg.value.trim()),
    to: inputTo.value.trim() || DEFAULT_WISH.to,
    from: inputFrom.value.trim() || DEFAULT_WISH.from,
    msg: inputMsg.value.trim() || DEFAULT_WISH.msg,
    theme: inputTheme.value,
  };
  applyGiftText(custom);
  setActiveThemeUI(custom.theme);
  closeModal(shareModal);
  setTimeout(() => {
    wishOpenedByGesture = false;
    wishGestureHint?.classList.add('hidden');
    openModal(wishModal);
  }, 240);
  scene.launchFireworkSalvo(3);
});

btnNativeShare.addEventListener('click', async () => {
  const url = buildShareUrl();
  try {
    await navigator.share({
      title: '🎄 Món Quà Giáng Sinh 3D Dành Cho Bạn',
      text: `Mở link để ngắm cây thông Noel 3D và đọc lời chúc Giáng sinh nhé!`,
      url,
    });
  } catch {
    // Người dùng hủy bảng chia sẻ
  }
});

// 9. Điều khiển cử chỉ tay AI (MediaPipe Hands)
const handController = new HandGestureController({
  videoEl: document.getElementById('webcam-video'),
  canvasEl: document.getElementById('webcam-overlay'),
  statusEl: document.getElementById('gesture-status'),
  onGesture: (gesture) => {
    if (gesture === 'fist') {
      setActiveModeUI('tree');
      audio.playSparkleChime();
    } else if (gesture === 'open') {
      setActiveModeUI('galaxy');
      audio.playSparkleChime();
    } else if (gesture === 'peace') {
      setActiveModeUI('heart');
      scene.launchFireworkSalvo(4);
      audio.playSparkleChime();
    }
  },
  onPinchChange: (isPinching) => {
    if (isPinching) {
      wishOpenedByGesture = true;
      wishGestureHint?.classList.remove('hidden');
      openModal(wishModal);
      scene.pulseEffect();
      audio.playSparkleChime();
    } else if (wishOpenedByGesture) {
      closeModal(wishModal);
    }
  },
  onHandMove: (active, nx, ny) => {
    scene.setHandRotation(active, nx, ny);
  },
});

async function toggleHandTracking() {
  if (handController.active) {
    handController.stop();
    webcamPanel.classList.add('hidden');
    btnHandTrack.classList.remove('active');
    showToast('📷 Đã tắt điều khiển cử chỉ tay');
    return;
  }

  webcamPanel.classList.remove('hidden');
  btnHandTrack.classList.add('active');
  try {
    await handController.start();
    showToast('🖐 Đã bật AI cử chỉ tay! Thử nắm tay hoặc xòe bàn tay nhé', 3600);
  } catch (err) {
    webcamPanel.classList.add('hidden');
    btnHandTrack.classList.remove('active');
    showToast('⚠️ Không thể mở camera (hãy cấp quyền camera hoặc dùng chuột/chạm tay).', 3800);
    console.warn('Hand tracking error:', err);
  }
}

btnHandTrack.addEventListener('click', toggleHandTracking);
btnCloseCam.addEventListener('click', () => {
  if (handController.active) toggleHandTracking();
  else {
    webcamPanel.classList.add('hidden');
    btnHandTrack.classList.remove('active');
  }
});

// 10. Đóng mở các modal mượt mà
document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.close;
    closeModal(document.getElementById(id));
  });
});

[wishModal, shareModal, photoModal].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal(backdrop);
  });
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal(wishModal);
    closeModal(shareModal);
    closeModal(photoModal);
  }
});
