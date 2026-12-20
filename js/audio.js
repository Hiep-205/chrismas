// Hộp nhạc Giáng Sinh tổng hợp bằng Web Audio API (Celesta + Chuông pha lê + Pad ấm)
// Không cần file MP3 ngoài -> hoạt động ổn định 100% ở mọi nơi và không bị lỗi CORS

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
};

// Giai điệu kết hợp: We Wish You a Merry Christmas + Jingle Bells (đơn vị: phách)
const MELODY = [
  // We Wish You a Merry Christmas
  ['G4', 1, 'C3'], ['C5', 1, null], ['C5', 0.5, null], ['D5', 0.5, null], ['C5', 0.5, null], ['B4', 0.5, null],
  ['A4', 1, 'F3'], ['A4', 1, null], ['A4', 1, null],
  ['D5', 1, 'G3'], ['D5', 0.5, null], ['E5', 0.5, null], ['D5', 0.5, null], ['C5', 0.5, null],
  ['B4', 1, 'E3'], ['G4', 1, null], ['G4', 1, null],
  ['E5', 1, 'A3'], ['E5', 0.5, null], ['F5', 0.5, null], ['E5', 0.5, null], ['D5', 0.5, null],
  ['C5', 1, 'F3'], ['A4', 1, null], ['G4', 0.5, null], ['G4', 0.5, null],
  ['A4', 1, 'G3'], ['D5', 1, null], ['B4', 1, null], ['C5', 2.5, 'C3'],
  [null, 0.5, null],

  // Jingle Bells chorus
  ['E5', 1, 'C3'], ['E5', 1, null], ['E5', 2, 'G3'],
  ['E5', 1, 'C3'], ['E5', 1, null], ['E5', 2, 'G3'],
  ['E5', 1, 'C3'], ['G5', 1, null], ['C5', 1.5, 'C3'], ['D5', 0.5, null], ['E5', 3.5, 'C3'],
  [null, 0.5, null],
  ['F5', 1, 'F3'], ['F5', 1, null], ['F5', 1.5, 'F3'], ['F5', 0.5, null],
  ['F5', 1, 'C3'], ['E5', 1, null], ['E5', 1, null], ['E5', 0.5, null], ['E5', 0.5, null],
  ['E5', 1, 'G3'], ['D5', 1, null], ['D5', 1, null], ['E5', 1, null], ['D5', 2, 'G3'], ['G5', 2, 'G3'],
  ['E5', 1, 'C3'], ['E5', 1, null], ['E5', 2, 'G3'],
  ['E5', 1, 'C3'], ['E5', 1, null], ['E5', 2, 'G3'],
  ['E5', 1, 'C3'], ['G5', 1, null], ['C5', 1.5, 'C3'], ['D5', 0.5, null], ['E5', 3.5, 'C3'],
  [null, 0.5, null],
  ['F5', 1, 'F3'], ['F5', 1, null], ['F5', 1.5, 'F3'], ['F5', 0.5, null],
  ['F5', 1, 'C3'], ['E5', 1, null], ['E5', 1, null], ['E5', 0.5, null], ['E5', 0.5, null],
  ['G5', 1, 'G3'], ['G5', 1, null], ['F5', 1, null], ['D5', 1, null], ['C5', 3.5, 'C3'],
  [null, 1.0, null],
];

export class ChristmasAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.timerId = null;
    this.noteIdx = 0;
    this.tempoMs = 365; // Nhịp hộp nhạc dịu dàng, mơ màng
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _playBellNote(freq, durationSec, volume = 0.32) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;

    // Âm sắc Celesta / Hộp nhạc pha lê: sóng sin chính + họa âm bậc 2 nhẹ
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overtoneGain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    overtoneGain.gain.setValueAtTime(0.18, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.45, durationSec));

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec + 0.75);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    const stopAt = now + durationSec + 0.8;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  _playBassPad(freq, durationSec) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec + 1.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationSec + 1.3);
  }

  _scheduleNext() {
    if (!this.isPlaying) return;
    const [note, beats, bass] = MELODY[this.noteIdx];
    const durMs = beats * this.tempoMs;

    if (note && NOTE_FREQ[note]) {
      this._playBellNote(NOTE_FREQ[note], (durMs / 1000) * 1.15, 0.34);
    }
    if (bass && NOTE_FREQ[bass]) {
      this._playBassPad(NOTE_FREQ[bass], (durMs / 1000) * 2.2);
    }

    this.noteIdx = (this.noteIdx + 1) % MELODY.length;
    this.timerId = setTimeout(() => this._scheduleNext(), durMs);
  }

  start() {
    this._ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._scheduleNext();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  playSparkleChime() {
    try {
      this._ensureContext();
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((f, idx) => {
        setTimeout(() => this._playBellNote(f, 0.45, 0.2), idx * 55);
      });
    } catch {
      // Bỏ qua nếu trình duyệt chặn audio trước khi người dùng tương tác
    }
  }

  playFireworkSound() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      // Tiếng lấp lánh nhẹ như tia pháo bông pha lê
      const freqs = [880, 1174.66, 1567.98];
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * (0.95 + Math.random() * 0.1), now + i * 0.03);
        g.gain.setValueAtTime(0.0001, now + i * 0.03);
        g.gain.linearRampToValueAtTime(0.08, now + i * 0.03 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.03 + 0.35);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + i * 0.03);
        osc.stop(now + i * 0.03 + 0.4);
      });
    } catch {
      // Ignore
    }
  }
}
