import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const THEMES = {
  gold: {
    name: 'Vàng Kim & Ngọc Lục Bảo',
    bg: 0x050814,
    fog: 0x050814,
    particles: [0x15803d, 0x0f5132, 0xf5c55a, 0xfff3c4, 0xdc2626],
    ribbon: 0xffd778,
    ornaments: [0xf5c55a, 0xdc2626, 0xfff2cc, 0x10b981],
    star: 0xffe494,
    ring: 0xd99f38,
    fireworks: [0xffd778, 0xff6b6b, 0xfff5d6, 0x34d399],
  },
  aurora: {
    name: 'Băng Tuyết & Cực Quang',
    bg: 0x04091a,
    fog: 0x04091a,
    particles: [0x0ea5e9, 0x38bdf8, 0x818cf8, 0xe0f2fe, 0x2dd4bf],
    ribbon: 0xa5f3fc,
    ornaments: [0x7dd3fc, 0xc4b5fd, 0xffffff, 0x5eead4],
    star: 0xe0f2fe,
    ring: 0x38bdf8,
    fireworks: [0x7dd3fc, 0xa78bfa, 0x5eead4, 0xffffff],
  },
  rose: {
    name: 'Hồng Champagne Lãng Mạn',
    bg: 0x100612,
    fog: 0x100612,
    particles: [0xf472b6, 0xfda4af, 0xfde68a, 0xfff1f2, 0xe879f9],
    ribbon: 0xfde68a,
    ornaments: [0xfda4af, 0xfde68a, 0xffffff, 0xf472b6],
    star: 0xfff1d6,
    ring: 0xf472b6,
    fireworks: [0xfda4af, 0xfde68a, 0xe879f9, 0xffffff],
  },
  crimson: {
    name: 'Đỏ Nhung Giáng Sinh',
    bg: 0x120508,
    fog: 0x120508,
    particles: [0xb91c1c, 0xef4444, 0xfbbf24, 0x166534, 0xfff5e0],
    ribbon: 0xfcd34d,
    ornaments: [0xef4444, 0xfbbf24, 0xfffbeb, 0x22c55e],
    star: 0xfde047,
    ring: 0xef4444,
    fireworks: [0xef4444, 0xfbbf24, 0x4ade80, 0xffffff],
  },
};

const DEFAULT_CARDS = [
  {
    title: 'An Lành',
    subtitle: 'Chúc đêm Giáng sinh ấm áp & bình yên',
    palette: ['#132444', '#26466d', '#f5c55a'],
    icon: 'star',
  },
  {
    title: 'Hạnh Phúc',
    subtitle: 'Mỗi ngày đều tràn ngập nụ cười tươi',
    palette: ['#2b1329', '#5a2248', '#fda4af'],
    icon: 'heart',
  },
  {
    title: 'Rực Rỡ',
    subtitle: 'Mọi ước mơ năm mới đều thành hiện thực',
    palette: ['#0f2922', '#1b4d3e', '#fde68a'],
    icon: 'tree',
  },
  {
    title: 'Sẻ Chia',
    subtitle: 'Cảm ơn vì đã là một người bạn tuyệt vời',
    palette: ['#2c1614', '#5c2620', '#fbbf24'],
    icon: 'gift',
  },
  {
    title: 'Bình An',
    subtitle: 'Gió đông lạnh nhưng lòng luôn ấm áp',
    palette: ['#111c3a', '#1d3566', '#7dd3fc'],
    icon: 'snow',
  },
  {
    title: 'Kỷ Niệm',
    subtitle: 'Bấm "Treo ảnh" để gắn ảnh tụi mình nhé!',
    palette: ['#1f1938', '#3e2d6b', '#f3d078'],
    icon: 'sparkle',
  },
];

export class ChristmasScene {
  constructor(container, { onCardClick, onFireworkBurst } = {}) {
    this.container = container;
    this.onCardClick = onCardClick || (() => {});
    this.onFireworkBurst = onFireworkBurst || (() => {});

    this.mode = 'tree'; // 'tree' | 'galaxy' | 'heart'
    this.themeKey = 'gold';
    this.mixTargets = { galaxy: 0, heart: 0 };
    this.mixCurrent = { galaxy: 0, heart: 0 };

    this.handInfluence = { active: false, rotX: 0, rotY: 0, baseRotY: 0, startX: 0.5, startY: 0.5 };
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.fireworks = [];
    this.ornamentData = [];
    this.polaroidCards = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this._initRenderer();
    this._initScene();
    this._initLights();
    this._initBackgroundStars();
    this._initGroundRings();
    this._initTreeParticles();
    this._initSpiralRibbons();
    this._initOrnaments();
    this._initTopStar();
    this._initSnow();
    this._initDefaultPolaroids();
    this._bindEvents();

    this._animate();
  }

  _initRenderer() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const theme = THEMES[this.themeKey];
    this.scene.background = new THREE.Color(theme.bg);
    this.scene.fog = new THREE.FogExp2(theme.fog, 0.016);

    this.camera = new THREE.PerspectiveCamera(46, this.width / this.height, 0.1, 200);
    this.camera.position.set(0, 2.0, 26.8);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 11;
    this.controls.maxDistance = 48;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.target.set(0, 1.0, 0);

    // Tự động điều chỉnh góc máy phù hợp màn hình dọc (điện thoại) hoặc ngang (máy tính)
    this._applyResponsiveCamera(true);

    // Post-processing Bloom cân chỉnh sắc nét: chỉ làm bừng sáng các điểm nhấn lấp lánh
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.42, // strength
      0.45, // radius
      0.62  // threshold
    );
    this.composer.addPass(this.bloomPass);
  }

  _initScene() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);
  }

  _initLights() {
    this.ambientLight = new THREE.AmbientLight(0xdce6ff, 0.75);
    this.scene.add(this.ambientLight);

    this.topLight = new THREE.PointLight(0xffe19c, 4.2, 36, 1.5);
    this.topLight.position.set(0, 8.6, 0);
    this.rootGroup.add(this.topLight);

    this.orbitLight1 = new THREE.PointLight(0xffbe55, 3.0, 28, 1.4);
    this.orbitLight1.position.set(6, 2, 6);
    this.rootGroup.add(this.orbitLight1);

    this.orbitLight2 = new THREE.PointLight(0x5eead4, 2.0, 28, 1.4);
    this.orbitLight2.position.set(-6, -1, -6);
    this.rootGroup.add(this.orbitLight2);
  }

  _initBackgroundStars() {
    const count = 1600;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 38 + Math.random() * 65;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.85 - 12;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      sizes[i] = 0.6 + Math.random() * 1.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float twinkle = 0.55 + 0.45 * sin(uTime * 1.4 + position.x * 0.7 + position.z * 0.5);
          vAlpha = twinkle * 0.65;
          gl_PointSize = aSize * uPixelRatio * (120.0 / -mv.z);
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(0.95, 0.96, 1.0, glow * glow * vAlpha);
        }
      `,
    });

    this.bgStars = new THREE.Points(geo, mat);
    this.scene.add(this.bgStars);
  }

  _initGroundRings() {
    this.groundGroup = new THREE.Group();
    this.groundGroup.position.y = -6.5;
    this.rootGroup.add(this.groundGroup);

    // Đĩa phản chiếu ánh sáng dịu trên mặt nền
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 512;
    floorCanvas.height = 512;
    const ctx = floorCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(256, 256, 8, 256, 256, 256);
    grad.addColorStop(0, 'rgba(255, 224, 140, 0.32)');
    grad.addColorStop(0.35, 'rgba(217, 159, 56, 0.12)');
    grad.addColorStop(0.7, 'rgba(217, 159, 56, 0.03)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    const floorTex = new THREE.CanvasTexture(floorCanvas);
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: THEMES[this.themeKey].ring,
    });
    this.floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), floorMat);
    this.floorGlow.rotation.x = -Math.PI / 2;
    this.groundGroup.add(this.floorGlow);

    // Các vòng hạt sáng đồng tâm trên mặt nền
    const ringCount = 900;
    const pos = new Float32Array(ringCount * 3);
    for (let i = 0; i < ringCount; i++) {
      const ringIdx = i % 3;
      const baseR = [5.2, 7.6, 10.4][ringIdx] + (Math.random() - 0.5) * 0.55;
      const angle = (i / ringCount) * Math.PI * 18 + Math.random() * 0.4;
      pos[i * 3] = Math.cos(angle) * baseR;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
      pos[i * 3 + 2] = Math.sin(angle) * baseR;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.groundRingsMat = new THREE.PointsMaterial({
      color: THEMES[this.themeKey].ring,
      size: 0.11,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.groundRings = new THREE.Points(rGeo, this.groundRingsMat);
    this.groundGroup.add(this.groundRings);
  }

  _initTreeParticles() {
    const count = 7200;
    this.particleCount = count;

    const posTree = new Float32Array(count * 3);
    const posGalaxy = new Float32Array(count * 3);
    const posHeart = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const colorIndices = new Uint8Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = THEMES[this.themeKey].particles.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const rand = Math.random();

      // ---- 1. VỊ TRÍ CÂY THÔNG NOEL (Tán nhiều tầng sống động + thân cây ấm áp) ----
      if (i < count * 0.055) {
        // Thân cây ánh đồng ấm ở chân
        const h = Math.random() * 2.1;
        const r = 0.55 + Math.random() * 0.35;
        const angle = Math.random() * Math.PI * 2;
        posTree[i3] = Math.cos(angle) * r;
        posTree[i3 + 1] = -6.4 + h;
        posTree[i3 + 2] = Math.sin(angle) * r;
        colorIndices[i] = 2; // gold/amber
        sizes[i] = 0.9 + Math.random() * 0.9;
      } else {
        // Phân bố tán cây thông hình nón phân tầng
        const t = Math.pow(Math.random(), 0.86); // mật độ dày hơn phía dưới một chút
        const y = -4.9 + t * 12.9; // từ -4.9 đến +8.0

        // Hiệu ứng phân tầng cành thông (7 tầng mềm mại)
        const tierWave = 0.82 + 0.24 * Math.sin(t * Math.PI * 14.0);
        const maxR = (1.0 - t) * 5.45 * tierWave + 0.12;

        // Phần lớn hạt tập trung gần vỏ tán để sắc nét, một phần bên trong tạo chiều sâu 3D
        const shellFactor = Math.pow(Math.random(), 0.38);
        const r = maxR * shellFactor;

        // Xoắn nhẹ theo góc vàng
        const angle = t * 24.0 + Math.random() * Math.PI * 2;
        posTree[i3] = Math.cos(angle) * r;
        posTree[i3 + 1] = y + (Math.random() - 0.5) * 0.22;
        posTree[i3 + 2] = Math.sin(angle) * r;

        // Phối màu: tán lá + đèn vàng kim + điểm nhấn lấp lánh
        let ci;
        if (shellFactor > 0.88 && rand < 0.34) {
          ci = rand < 0.16 ? 2 : rand < 0.26 ? 3 : 4;
        } else {
          ci = rand < 0.48 ? 0 : rand < 0.78 ? 1 : rand < 0.92 ? 2 : 3;
        }
        colorIndices[i] = ci;
        sizes[i] = (ci >= 2 ? 1.15 : 0.75) + Math.random() * 1.45;
      }

      // ---- 2. VỊ TRÍ DẢI NGÂN HÀ 3D (Xoáy thiên hà 3 nhánh) ----
      const arm = i % 3;
      const gRadius = 1.6 + Math.pow(Math.random(), 0.75) * 14.5;
      const spinAngle = gRadius * 0.42 + (arm * Math.PI * 2) / 3;
      const scatter = (Math.random() - 0.5) * (0.9 + gRadius * 0.22);
      const scatterY = (Math.random() - 0.5) * (2.6 + (1.0 / (gRadius * 0.2 + 0.5)) * 2.2);

      posGalaxy[i3] = Math.cos(spinAngle) * gRadius + scatter;
      posGalaxy[i3 + 1] = 0.8 + scatterY;
      posGalaxy[i3 + 2] = Math.sin(spinAngle) * gRadius + (Math.random() - 0.5) * 1.6;

      // ---- 3. VỊ TRÍ TRÁI TIM 3D PHỒNG MỀM ----
      const ht = Math.random() * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(ht), 3);
      const hy =
        13 * Math.cos(ht) -
        5 * Math.cos(2 * ht) -
        2 * Math.cos(3 * ht) -
        Math.cos(4 * ht);
      const fill = Math.pow(Math.random(), 0.42);
      const zSpread = (Math.random() - 0.5) * 2.0;
      const thickness = Math.sqrt(Math.max(0.05, 1.0 - fill * fill * 0.65)) * 3.8;

      posHeart[i3] = hx * 0.34 * fill;
      posHeart[i3 + 1] = hy * 0.34 * fill + 1.5;
      posHeart[i3 + 2] = zSpread * thickness * 0.75;

      // Gán màu ban đầu
      const col = palette[colorIndices[i]];
      colors[i3] = col.r;
      colors[i3 + 1] = col.g;
      colors[i3 + 2] = col.b;

      phases[i] = Math.random() * Math.PI * 2;
    }

    this.colorIndices = colorIndices;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosGalaxy', new THREE.BufferAttribute(posGalaxy, 3));
    geo.setAttribute('aPosHeart', new THREE.BufferAttribute(posHeart, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.treeMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMixGalaxy: { value: 0 },
        uMixHeart: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uPulse: { value: 0 },
      },
      vertexShader: `
        attribute vec3 aPosGalaxy;
        attribute vec3 aPosHeart;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;

        uniform float uTime;
        uniform float uMixGalaxy;
        uniform float uMixHeart;
        uniform float uPixelRatio;
        uniform float uPulse;

        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vec3 treeP = position;
          // Hiệu ứng thở nhẹ cho cây thông
          float sway = sin(uTime * 1.3 + aPhase + treeP.y * 0.45) * 0.06;
          treeP.x += sway;
          treeP.z += cos(uTime * 1.1 + aPhase) * 0.05;

          // Hiệu ứng nhịp đập trái tim khi ở chế độ Heart
          float beat = 1.0 + 0.045 * sin(uTime * 3.4) * uMixHeart;
          vec3 heartP = aPosHeart * beat;

          // Xoay nhẹ các hạt khi ở chế độ Galaxy
          float gAngle = uTime * 0.14 * uMixGalaxy;
          float cg = cos(gAngle);
          float sg = sin(gAngle);
          vec3 galaxyP = vec3(
            aPosGalaxy.x * cg - aPosGalaxy.z * sg,
            aPosGalaxy.y + sin(uTime * 0.8 + aPhase) * 0.25,
            aPosGalaxy.x * sg + aPosGalaxy.z * cg
          );

          // Hòa trộn mượt giữa 3 hình thái
          float baseWeight = max(0.0, 1.0 - uMixGalaxy - uMixHeart);
          vec3 finalPos = treeP * baseWeight + galaxyP * uMixGalaxy + heartP * uMixHeart;

          // Sóng lan tỏa năng lượng khi nhấn mở quà / đổi chế độ
          finalPos *= (1.0 + uPulse * 0.06);

          vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          float twinkle = 0.58 + 0.42 * sin(uTime * 2.8 + aPhase * 3.0);
          vTwinkle = twinkle;
          vColor = aColor * (0.68 + 0.32 * twinkle + uPulse * 0.28);

          float pointSize = aSize * uPixelRatio * (84.0 / -mvPosition.z);
          gl_PointSize = clamp(pointSize, 1.4, 18.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;

          // Lõi sáng tinh tế + quầng bokeh mảnh giúp nhìn rõ từng hạt màu
          float core = smoothstep(0.16, 0.0, d);
          float halo = pow(smoothstep(0.5, 0.0, d), 2.4);
          float alpha = (halo * 0.44 + core * 0.38) * vTwinkle;
          vec3 col = vColor + vec3(core * 0.22);

          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.treePoints = new THREE.Points(geo, this.treeMaterial);
    this.rootGroup.add(this.treePoints);
  }

  _initSpiralRibbons() {
    // 2 dải ánh sáng xoắn ốc bay lượn quanh cây thông
    const count = 1800;
    const positions = new Float32Array(count * 3);
    const galaxyPos = new Float32Array(count * 3);
    const heartPos = new Float32Array(count * 3);
    const progress = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const strand = i % 2;
      const t = (i / count);
      const turns = 5.2;
      const angle = t * Math.PI * 2 * turns + strand * Math.PI;
      const radius = (1.0 - t) * 5.65 + 0.25;
      const y = -4.9 + t * 12.95;

      const jitter = (Math.random() - 0.5) * 0.18;
      positions[i3] = Math.cos(angle) * (radius + jitter);
      positions[i3 + 1] = y + (Math.random() - 0.5) * 0.14;
      positions[i3 + 2] = Math.sin(angle) * (radius + jitter);

      // Galaxy ring halo
      const ga = t * Math.PI * 4 + strand * Math.PI;
      const gr = 8.5 + strand * 3.5 + (Math.random() - 0.5) * 0.8;
      galaxyPos[i3] = Math.cos(ga) * gr;
      galaxyPos[i3 + 1] = (Math.random() - 0.5) * 1.4 + 0.8;
      galaxyPos[i3 + 2] = Math.sin(ga) * gr;

      // Heart outline ribbon
      const ht = t * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(ht), 3);
      const hy = 13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht);
      heartPos[i3] = hx * 0.365;
      heartPos[i3 + 1] = hy * 0.365 + 1.5;
      heartPos[i3 + 2] = (strand === 0 ? 1 : -1) * 0.5 + (Math.random() - 0.5) * 0.3;

      progress[i] = t;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPosGalaxy', new THREE.BufferAttribute(galaxyPos, 3));
    geo.setAttribute('aPosHeart', new THREE.BufferAttribute(heartPos, 3));
    geo.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));

    this.ribbonMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(THEMES[this.themeKey].ribbon) },
        uMixGalaxy: { value: 0 },
        uMixHeart: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute vec3 aPosGalaxy;
        attribute vec3 aPosHeart;
        attribute float aProgress;

        uniform float uTime;
        uniform float uMixGalaxy;
        uniform float uMixHeart;
        uniform float uPixelRatio;

        varying float vFlow;

        void main() {
          float baseW = max(0.0, 1.0 - uMixGalaxy - uMixHeart);
          vec3 p = position * baseW + aPosGalaxy * uMixGalaxy + aPosHeart * uMixHeart;

          // Sóng ánh sáng chạy dọc từ chân lên đỉnh cây
          float flow = 0.45 + 0.55 * sin(aProgress * 22.0 - uTime * 3.6);
          vFlow = flow;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((0.85 + flow * 1.0) * uPixelRatio * (90.0 / -mv.z), 1.4, 15.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vFlow;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float glow = pow(smoothstep(0.5, 0.0, d), 2.2);
          vec3 col = mix(uColor, vec3(1.0, 0.96, 0.86), vFlow * 0.35);
          gl_FragColor = vec4(col, glow * (0.26 + vFlow * 0.36));
        }
      `,
    });

    this.ribbonPoints = new THREE.Points(geo, this.ribbonMaterial);
    this.rootGroup.add(this.ribbonPoints);
  }

  _initOrnaments() {
    // Quả châu bóng loáng & hộp quà mini xoay theo cây thông
    const sphereCount = 115;
    const boxCount = 36;

    const sphereGeo = new THREE.SphereGeometry(0.24, 18, 18);
    this.sphereMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.78,
      roughness: 0.18,
      emissive: 0x332200,
      emissiveIntensity: 0.45,
    });
    this.ornamentSpheres = new THREE.InstancedMesh(sphereGeo, this.sphereMat, sphereCount);

    const boxGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    this.boxMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.6,
      roughness: 0.25,
      emissive: 0x2a1400,
      emissiveIntensity: 0.38,
    });
    this.ornamentBoxes = new THREE.InstancedMesh(boxGeo, this.boxMat, boxCount);

    this.rootGroup.add(this.ornamentSpheres);
    this.rootGroup.add(this.ornamentBoxes);

    this.dummy = new THREE.Object3D();
    this.ornamentItems = [];

    const setupList = (mesh, count, isBox) => {
      for (let i = 0; i < count; i++) {
        const t = 0.06 + (i / count) * 0.86;
        const y = -4.6 + t * 12.2;
        const tierWave = 0.84 + 0.22 * Math.sin(t * Math.PI * 14.0);
        const r = ((1.0 - t) * 5.2 * tierWave + 0.35) * (isBox ? 0.92 : 0.98);
        const angle = i * 2.39996 + (isBox ? 1.2 : 0); // Golden angle phân bố cực đều!

        const treePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);

        // Galaxy orbit position
        const gr = 5.5 + Math.random() * 10.5;
        const ga = Math.random() * Math.PI * 2;
        const galaxyPos = new THREE.Vector3(
          Math.cos(ga) * gr,
          (Math.random() - 0.5) * 6.5 + 1.0,
          Math.sin(ga) * gr
        );

        // Heart position
        const ht = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(ht), 3) * 0.33;
        const hy = (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.33 + 1.5;
        const heartPos = new THREE.Vector3(hx, hy, (Math.random() - 0.5) * 2.6);

        this.ornamentItems.push({
          mesh,
          index: i,
          treePos,
          galaxyPos,
          heartPos,
          scale: isBox ? 0.78 + Math.random() * 0.48 : 0.72 + Math.random() * 0.62,
          colorIdx: i % 4,
          phase: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 1.4,
        });
      }
    };

    setupList(this.ornamentSpheres, sphereCount, false);
    setupList(this.ornamentBoxes, boxCount, true);
    this._applyOrnamentColors();
  }

  _applyOrnamentColors() {
    const palette = THEMES[this.themeKey].ornaments.map((hex) => new THREE.Color(hex));
    for (const item of this.ornamentItems) {
      item.mesh.setColorAt(item.index, palette[item.colorIdx % palette.length]);
    }
    this.ornamentSpheres.instanceColor.needsUpdate = true;
    this.ornamentBoxes.instanceColor.needsUpdate = true;
  }

  _initTopStar() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 8.45, 0);
    this.rootGroup.add(this.starGroup);

    // Tạo hình ngôi sao 5 cánh sắc nét dạng 3D Extrude
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.92;
    const innerR = 0.38;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.08,
      bevelSegments: 3,
    });
    extrudeGeo.center();

    this.starMat = new THREE.MeshStandardMaterial({
      color: THEMES[this.themeKey].star,
      emissive: THEMES[this.themeKey].star,
      emissiveIntensity: 1.05,
      metalness: 0.85,
      roughness: 0.15,
    });
    this.starMesh = new THREE.Mesh(extrudeGeo, this.starMat);
    this.starGroup.add(this.starMesh);

    // Quầng sáng hào quang quanh ngôi sao đỉnh
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256;
    haloCanvas.height = 256;
    const hctx = haloCanvas.getContext('2d');
    const hGrad = hctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    hGrad.addColorStop(0, 'rgba(255, 246, 205, 0.72)');
    hGrad.addColorStop(0.28, 'rgba(255, 214, 110, 0.32)');
    hGrad.addColorStop(0.62, 'rgba(255, 190, 65, 0.08)');
    hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    hctx.fillStyle = hGrad;
    hctx.fillRect(0, 0, 256, 256);

    const haloTex = new THREE.CanvasTexture(haloCanvas);
    this.starHaloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: THEMES[this.themeKey].star,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starHalo = new THREE.Sprite(this.starHaloMat);
    this.starHalo.scale.set(3.4, 3.4, 1);
    this.starGroup.add(this.starHalo);
  }

  _initSnow() {
    const count = 1300;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 46;
      positions[i3 + 1] = Math.random() * 34 - 10;
      positions[i3 + 2] = (Math.random() - 0.5) * 46;

      velocities[i3] = (Math.random() - 0.5) * 0.4;
      velocities[i3 + 1] = -(0.85 + Math.random() * 1.4);
      velocities[i3 + 2] = (Math.random() - 0.5) * 0.4;
      sizes[i] = 0.6 + Math.random() * 1.4;
    }

    this.snowVelocities = velocities;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float aSize;
        uniform float uPixelRatio;
        varying float vOpacity;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = -mv.z;
          vOpacity = smoothstep(45.0, 8.0, dist) * 0.72;
          gl_PointSize = clamp(aSize * uPixelRatio * (110.0 / dist), 1.5, 16.0);
        }
      `,
      fragmentShader: `
        varying float vOpacity;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float soft = pow(smoothstep(0.5, 0.0, d), 1.6);
          gl_FragColor = vec4(0.92, 0.96, 1.0, soft * vOpacity);
        }
      `,
    });

    this.snowPoints = new THREE.Points(geo, mat);
    this.scene.add(this.snowPoints);
  }

  _createDefaultCardCanvas(card) {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 580;
    const ctx = canvas.getContext('2d');

    // Khung giấy Polaroid kem ấm sang trọng
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(0, 0, 480, 580);

    // Viền trong nghệ thuật
    const g = ctx.createLinearGradient(28, 28, 452, 446);
    g.addColorStop(0, card.palette[0]);
    g.addColorStop(1, card.palette[1]);
    ctx.fillStyle = g;
    ctx.fillRect(28, 28, 424, 416);

    // Các đốm tuyết lấp lánh bên trong tranh
    for (let i = 0; i < 42; i++) {
      const x = 38 + Math.random() * 404;
      const y = 38 + Math.random() * 396;
      const r = 1.2 + Math.random() * 3.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 250, 235, ${0.15 + Math.random() * 0.55})`;
      ctx.fill();
    }

    // Vòng hào quang trung tâm
    const rad = ctx.createRadialGradient(240, 215, 10, 240, 215, 145);
    rad.addColorStop(0, `${card.palette[2]}55`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(28, 28, 424, 416);

    // Biểu tượng trung tâm vẽ vector nét mảnh
    ctx.save();
    ctx.translate(240, 200);
    ctx.strokeStyle = card.palette[2];
    ctx.fillStyle = card.palette[2];
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (card.icon === 'star' || card.icon === 'sparkle') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 64 : 18;
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 0.25;
      ctx.fill();
    } else if (card.icon === 'tree') {
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(44, -8);
      ctx.lineTo(22, -8);
      ctx.lineTo(56, 48);
      ctx.lineTo(-56, 48);
      ctx.lineTo(-22, -8);
      ctx.lineTo(-44, -8);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 0.22;
      ctx.fill();
    } else if (card.icon === 'heart') {
      ctx.beginPath();
      ctx.moveTo(0, 52);
      ctx.bezierCurveTo(-76, 4, -68, -62, 0, -24);
      ctx.bezierCurveTo(68, -62, 76, 4, 0, 52);
      ctx.stroke();
      ctx.globalAlpha = 0.22;
      ctx.fill();
    } else if (card.icon === 'gift') {
      ctx.strokeRect(-42, -26, 84, 72);
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(0, 46);
      ctx.moveTo(-42, 6);
      ctx.lineTo(42, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-18, -38, 18, 11, -0.35, 0, Math.PI * 2);
      ctx.ellipse(18, -38, 18, 11, 0.35, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Snowflake
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -60);
        ctx.moveTo(0, -34);
        ctx.lineTo(-14, -46);
        ctx.moveTo(0, -34);
        ctx.lineTo(14, -46);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();

    // Chữ tiêu đề trên ảnh
    ctx.fillStyle = '#fff9eb';
    ctx.font = '600 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.title, 240, 355);

    ctx.fillStyle = 'rgba(255,248,232,0.82)';
    ctx.font = '400 18px sans-serif';
    ctx.fillText('MERRY CHRISTMAS 2026', 240, 396);

    // Chú thích phía dưới khung Polaroid
    ctx.fillStyle = '#2d2620';
    ctx.font = '500 20px sans-serif';
    ctx.fillText(card.subtitle, 240, 515, 420);

    return {
      canvas,
      dataUrl: canvas.toDataURL('image/png'),
      caption: `${card.title} — ${card.subtitle}`,
    };
  }

  _initDefaultPolaroids() {
    this.polaroidGroup = new THREE.Group();
    this.rootGroup.add(this.polaroidGroup);

    DEFAULT_CARDS.forEach((card, idx) => {
      const rendered = this._createDefaultCardCanvas(card);
      const tex = new THREE.CanvasTexture(rendered.canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      this._spawnPolaroidMesh(tex, rendered.dataUrl, rendered.caption, idx, DEFAULT_CARDS.length);
    });
  }

  _spawnPolaroidMesh(texture, dataUrl, caption, index, total) {
    const geo = new THREE.PlaneGeometry(1.62, 1.96);
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      color: 0xc8c3b8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
    });
    const mesh = new THREE.Mesh(geo, mat);

    const angle = (index / total) * Math.PI * 2;
    const t = 0.16 + ((index % 5) / 5) * 0.62;
    const y = -3.4 + t * 8.6;
    const r = (1.0 - t) * 5.2 + 2.6;

    mesh.userData = {
      isPolaroid: true,
      dataUrl,
      caption,
      baseAngle: angle,
      treeRadius: r,
      treeY: y,
      galaxyRadius: 8.8 + (index % 2) * 2.4,
      galaxyY: (index % 3 - 1) * 1.8 + 1.0,
      phase: index * 1.15,
    };

    mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    mesh.lookAt(0, y, 0);
    mesh.rotateY(Math.PI);

    this.polaroidGroup.add(mesh);
    this.polaroidCards.push(mesh);
  }

  addUserPhotos(files) {
    const list = Array.from(files).slice(0, 12);
    if (!list.length) return;

    // Xóa các thiệp mặc định lần đầu người dùng thêm ảnh thật
    if (!this._hasUserPhotos) {
      this._hasUserPhotos = true;
      for (const m of this.polaroidCards) {
        this.polaroidGroup.remove(m);
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
      this.polaroidCards = [];
    }

    list.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          // Vẽ ảnh vào khung Polaroid trắng đẹp mắt
          const c = document.createElement('canvas');
          c.width = 480;
          c.height = 580;
          const ctx = c.getContext('2d');

          ctx.fillStyle = '#faf6ee';
          ctx.fillRect(0, 0, 480, 580);

          // Crop center cover vào khung 424x424
          const boxW = 424;
          const boxH = 424;
          const scale = Math.max(boxW / img.width, boxH / img.height);
          const sw = boxW / scale;
          const sh = boxH / scale;
          const sx = (img.width - sw) / 2;
          const sy = (img.height - sh) / 2;
          ctx.drawImage(img, sx, sy, sw, sh, 28, 28, boxW, boxH);

          const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 28) || 'Kỷ niệm Giáng Sinh';
          ctx.fillStyle = '#2d2620';
          ctx.font = '500 22px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText(cleanName, 240, 520, 420);

          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          const total = this.polaroidCards.length + 1;
          this._spawnPolaroidMesh(tex, ev.target.result, cleanName, total - 1, Math.max(total, 6));
          this._rebalancePolaroids();
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  _rebalancePolaroids() {
    const n = this.polaroidCards.length;
    this.polaroidCards.forEach((m, i) => {
      m.userData.baseAngle = (i / n) * Math.PI * 2;
      const t = 0.14 + ((i % Math.min(n, 6)) / Math.max(1, Math.min(n, 6))) * 0.64;
      m.userData.treeY = -3.4 + t * 8.6;
      m.userData.treeRadius = (1.0 - t) * 5.1 + 2.7;
    });
  }

  launchFirework(origin3D = null) {
    const palette = THEMES[this.themeKey].fireworks;
    const colorHex = palette[Math.floor(Math.random() * palette.length)];
    const secondHex = palette[Math.floor(Math.random() * palette.length)];

    const center = origin3D
      ? origin3D.clone()
      : new THREE.Vector3(
          (Math.random() - 0.5) * 16,
          4.5 + Math.random() * 6.5,
          (Math.random() - 0.5) * 10 - 2
        );

    const count = 170;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const c1 = new THREE.Color(colorHex);
    const c2 = new THREE.Color(secondHex);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = center.x;
      positions[i3 + 1] = center.y;
      positions[i3 + 2] = center.z;

      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const speed = 3.2 + Math.random() * 4.8;

      velocities[i3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i3 + 1] = Math.cos(phi) * speed;
      velocities[i3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = i % 3 === 0 ? c2 : c1;
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.24,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.fireworks.push({
      points,
      velocities,
      age: 0,
      lifetime: 1.7 + Math.random() * 0.5,
    });

    this.onFireworkBurst();
  }

  launchFireworkSalvo(count = 4) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => this.launchFirework(), i * 240);
    }
  }

  setMode(mode) {
    if (!['tree', 'galaxy', 'heart'].includes(mode)) return;
    this.mode = mode;
    this.mixTargets.galaxy = mode === 'galaxy' ? 1 : 0;
    this.mixTargets.heart = mode === 'heart' ? 1 : 0;
    this.pulseEffect();
  }

  pulseEffect() {
    this._pulseEnergy = 1.0;
  }

  setTheme(themeKey) {
    if (!THEMES[themeKey]) return;
    this.themeKey = themeKey;
    const theme = THEMES[themeKey];

    this.scene.background.setHex(theme.bg);
    this.scene.fog.color.setHex(theme.fog);

    const palette = theme.particles.map((hex) => new THREE.Color(hex));
    const colAttr = this.treePoints.geometry.attributes.aColor;
    for (let i = 0; i < this.particleCount; i++) {
      const col = palette[this.colorIndices[i]];
      colAttr.setXYZ(i, col.r, col.g, col.b);
    }
    colAttr.needsUpdate = true;

    this.ribbonMaterial.uniforms.uColor.value.setHex(theme.ribbon);
    this.starMat.color.setHex(theme.star);
    this.starMat.emissive.setHex(theme.star);
    this.starHaloMat.color.setHex(theme.star);
    this.topLight.color.setHex(theme.star);
    this.floorGlow.material.color.setHex(theme.ring);
    this.groundRingsMat.color.setHex(theme.ring);
    this._applyOrnamentColors();
    this.pulseEffect();
  }

  setHandRotation(active, normX = 0.5, normY = 0.5) {
    if (active && !this.handInfluence.active) {
      // Neo theo góc xoay hiện tại khi vừa đưa tay vào -> không bị xoay giật đột ngột
      this.handInfluence.baseRotY = this.rootGroup.rotation.y;
      this.handInfluence.startX = normX;
      this.handInfluence.startY = normY;
    }
    this.handInfluence.active = active;
    if (active) {
      this.handInfluence.rotY = this.handInfluence.baseRotY + (normX - this.handInfluence.startX) * Math.PI * 2.8;
      this.handInfluence.rotX = THREE.MathUtils.clamp((normY - this.handInfluence.startY) * 1.15, -0.55, 0.55);
    }
  }

  getRandomCard() {
    if (!this.polaroidCards.length) return null;
    const card = this.polaroidCards[Math.floor(Math.random() * this.polaroidCards.length)];
    return card.userData;
  }

  _applyResponsiveCamera(resetPosition = false) {
    const aspect = this.width / Math.max(1, this.height);
    const isPortrait = aspect < 0.85;

    // Trên điện thoại màn hình dọc: tăng nhẹ FOV & lùi camera ra để ôm trọn cây thông + Polaroid
    this.camera.fov = isPortrait ? 54 : 46;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    this.controls.minDistance = isPortrait ? 15 : 11;
    this.controls.maxDistance = isPortrait ? 54 : 42;

    if (resetPosition) {
      if (isPortrait) {
        const zDist = Math.min(40, Math.max(30.5, 19.5 / Math.max(0.45, aspect)));
        this.camera.position.set(0, 1.5, zDist);
        this.controls.target.set(0, 0.55, 0);
      } else {
        this.camera.position.set(0, 2.0, 26.8);
        this.controls.target.set(0, 1.0, 0);
      }
      this.controls.update();
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      const prevPortrait = this.width < this.height;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      const nowPortrait = this.width < this.height;
      this._applyResponsiveCamera(prevPortrait !== nowPortrait);
      this.renderer.setSize(this.width, this.height);
      this.composer.setSize(this.width, this.height);
      const pr = Math.min(window.devicePixelRatio, 2);
      this.treeMaterial.uniforms.uPixelRatio.value = pr;
      this.ribbonMaterial.uniforms.uPixelRatio.value = pr;
    });

    // Click / chạm lên Polaroid 3D để xem ảnh phóng to + Chạm đúp bầu trời bắn pháo hoa (hỗ trợ cả mobile)
    let pointerDownPos = { x: 0, y: 0 };
    let lastTapTime = 0;
    let lastTapPos = { x: 0, y: 0 };
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 10) return; // Đang kéo xoay camera, không phải chạm/click

      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const hits = this.raycaster.intersectObjects(this.polaroidCards, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        this.onCardClick(data);
        lastTapTime = 0;
        return;
      }

      // Phát hiện chạm đúp (double-tap) trên điện thoại / chuột để bắn pháo hoa ngay tại điểm chạm
      const now = performance.now();
      const tapDist = Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y);
      if (now - lastTapTime < 340 && tapDist < 36) {
        const target = new THREE.Vector3();
        const depth = this.width < this.height ? 24 : 18;
        this.raycaster.ray.at(depth, target);
        target.y = Math.max(target.y, 1.0);
        this.launchFirework(target);
        lastTapTime = 0;
      } else {
        lastTapTime = now;
        lastTapPos = { x: e.clientX, y: e.clientY };
      }
    });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // 1. Lerp mượt mà các trọng số morphing
    const lerpSpeed = Math.min(1, dt * 3.0);
    this.mixCurrent.galaxy += (this.mixTargets.galaxy - this.mixCurrent.galaxy) * lerpSpeed;
    this.mixCurrent.heart += (this.mixTargets.heart - this.mixCurrent.heart) * lerpSpeed;

    if (this._pulseEnergy > 0.001) {
      this._pulseEnergy *= Math.pow(0.08, dt);
    } else {
      this._pulseEnergy = 0;
    }

    // 2. Cập nhật uniforms cho shader hạt và ruy-băng
    this.treeMaterial.uniforms.uTime.value = this.elapsed;
    this.treeMaterial.uniforms.uMixGalaxy.value = this.mixCurrent.galaxy;
    this.treeMaterial.uniforms.uMixHeart.value = this.mixCurrent.heart;
    this.treeMaterial.uniforms.uPulse.value = this._pulseEnergy;

    this.ribbonMaterial.uniforms.uTime.value = this.elapsed;
    this.ribbonMaterial.uniforms.uMixGalaxy.value = this.mixCurrent.galaxy;
    this.ribbonMaterial.uniforms.uMixHeart.value = this.mixCurrent.heart;

    this.bgStars.material.uniforms.uTime.value = this.elapsed;

    // 3. Xoay cụm cây thông (tự xoay dịu hoặc bám tức thì & chính xác theo cử chỉ tay AI)
    if (this.handInfluence.active) {
      const follow = 1 - Math.exp(-13.5 * dt);
      this.rootGroup.rotation.y += (this.handInfluence.rotY - this.rootGroup.rotation.y) * follow;
      this.rootGroup.rotation.x += (this.handInfluence.rotX - this.rootGroup.rotation.x) * follow;
    } else {
      const baseSpeed = this.mode === 'galaxy' ? 0.12 : 0.22;
      this.rootGroup.rotation.y += dt * baseSpeed;
      this.rootGroup.rotation.x += (0 - this.rootGroup.rotation.x) * (1 - Math.exp(-4.0 * dt));
    }

    // 4. Đèn động quay nhẹ quanh cây
    this.orbitLight1.position.x = Math.cos(this.elapsed * 0.7) * 7;
    this.orbitLight1.position.z = Math.sin(this.elapsed * 0.7) * 7;
    this.orbitLight2.position.x = Math.cos(this.elapsed * 0.5 + Math.PI) * 7;
    this.orbitLight2.position.z = Math.sin(this.elapsed * 0.5 + Math.PI) * 7;

    // 5. Ngôi sao đỉnh cây (ẩn mượt khi sang chế độ Trái tim)
    const starVis = Math.max(0.001, 1.0 - this.mixCurrent.heart * 0.92 - this.mixCurrent.galaxy * 0.4);
    this.starGroup.scale.setScalar(starVis);
    this.starGroup.position.y = 8.45 + Math.sin(this.elapsed * 2.0) * 0.14;
    this.starMesh.rotation.y = this.elapsed * 0.85;
    const haloScale = 3.2 + Math.sin(this.elapsed * 3.2) * 0.4;
    this.starHalo.scale.set(haloScale, haloScale, 1);

    // Mặt nền vòng sáng
    this.groundRings.rotation.y = -this.elapsed * 0.12;
    this.groundGroup.visible = this.mixCurrent.galaxy < 0.85;
    this.groundRingsMat.opacity = 0.55 * (1.0 - this.mixCurrent.galaxy);

    // 6. Cập nhật quả châu & hộp quà 3D theo hình thái hiện tại
    const baseW = Math.max(0, 1.0 - this.mixCurrent.galaxy - this.mixCurrent.heart);
    for (const item of this.ornamentItems) {
      const px =
        item.treePos.x * baseW +
        item.galaxyPos.x * this.mixCurrent.galaxy +
        item.heartPos.x * this.mixCurrent.heart;
      const py =
        item.treePos.y * baseW +
        item.galaxyPos.y * this.mixCurrent.galaxy +
        item.heartPos.y * this.mixCurrent.heart +
        Math.sin(this.elapsed * 1.6 + item.phase) * 0.08;
      const pz =
        item.treePos.z * baseW +
        item.galaxyPos.z * this.mixCurrent.galaxy +
        item.heartPos.z * this.mixCurrent.heart;

      this.dummy.position.set(px, py, pz);
      this.dummy.rotation.set(
        this.elapsed * item.rotSpeed * 0.4,
        this.elapsed * item.rotSpeed,
        0
      );
      this.dummy.scale.setScalar(item.scale * (0.94 + 0.08 * Math.sin(this.elapsed * 2.4 + item.phase)));
      this.dummy.updateMatrix();
      item.mesh.setMatrixAt(item.index, this.dummy.matrix);
    }
    this.ornamentSpheres.instanceMatrix.needsUpdate = true;
    this.ornamentBoxes.instanceMatrix.needsUpdate = true;

    // 7. Thiệp Polaroid bay vòng quanh
    for (const card of this.polaroidCards) {
      const d = card.userData;
      const orbitA = d.baseAngle + this.elapsed * 0.14;
      const radius = THREE.MathUtils.lerp(d.treeRadius, d.galaxyRadius, this.mixCurrent.galaxy);
      const y =
        THREE.MathUtils.lerp(d.treeY, d.galaxyY, this.mixCurrent.galaxy) +
        Math.sin(this.elapsed * 1.3 + d.phase) * 0.25;

      card.position.set(Math.cos(orbitA) * radius, y, Math.sin(orbitA) * radius);
      card.lookAt(this.camera.position);
      const s = THREE.MathUtils.lerp(1.0, 1.32, this.mixCurrent.galaxy) * (1.0 - this.mixCurrent.heart * 0.2);
      card.scale.setScalar(s);
    }

    // 8. Tuyết rơi dịu nhẹ
    const snowAttr = this.snowPoints.geometry.attributes.position;
    for (let i = 0; i < snowAttr.count; i++) {
      const i3 = i * 3;
      let x = snowAttr.array[i3] + (this.snowVelocities[i3] + Math.sin(this.elapsed * 0.6 + i) * 0.22) * dt;
      let y = snowAttr.array[i3 + 1] + this.snowVelocities[i3 + 1] * dt;
      let z = snowAttr.array[i3 + 2] + this.snowVelocities[i3 + 2] * dt;

      if (y < -10) {
        y = 22 + Math.random() * 4;
        x = (Math.random() - 0.5) * 46;
        z = (Math.random() - 0.5) * 46;
      }
      snowAttr.array[i3] = x;
      snowAttr.array[i3 + 1] = y;
      snowAttr.array[i3 + 2] = z;
    }
    snowAttr.needsUpdate = true;

    // 9. Pháo hoa 3D
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.age += dt;
      if (fw.age >= fw.lifetime) {
        this.scene.remove(fw.points);
        fw.points.geometry.dispose();
        fw.points.material.dispose();
        this.fireworks.splice(i, 1);
        continue;
      }

      const posAttr = fw.points.geometry.attributes.position;
      const drag = Math.pow(0.32, dt);
      for (let j = 0; j < posAttr.count; j++) {
        const j3 = j * 3;
        fw.velocities[j3] *= drag;
        fw.velocities[j3 + 1] = fw.velocities[j3 + 1] * drag - 2.6 * dt;
        fw.velocities[j3 + 2] *= drag;

        posAttr.array[j3] += fw.velocities[j3] * dt;
        posAttr.array[j3 + 1] += fw.velocities[j3 + 1] * dt;
        posAttr.array[j3 + 2] += fw.velocities[j3 + 2] * dt;
      }
      posAttr.needsUpdate = true;
      const lifeRatio = fw.age / fw.lifetime;
      fw.points.material.opacity = Math.max(0, 1.0 - Math.pow(lifeRatio, 1.5));
    }

    this.controls.update();
    this.composer.render();
  }
}
