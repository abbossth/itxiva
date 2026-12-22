import type * as T from "three";

type Three = typeof import("three");

/** Rasm (tekstura) o'lchami va geometriya to'ri */
const TEX = 512;
const GRID = 256;

export type Gift3DLook = "common" | "rare" | "epic" | "legendary" | "mythic";

/**
 * Sovg'aning haqiqiy 3D ko'rinishi (WebGL): chizma rasmga aylantiriladi, shakl chegarasidan masofa bo'yicha
 * «puflab» shishiriladi (yumaloq qirralar, old va orqa tomon), PBR material + muhit yoritgichi, yaltiroq lak,
 * yumshoq soya, noyoblarida — uchqunlar. Surib aylantiriladi, qo'yib yuborilsa o'zi sekin aylanadi.
 */
export class Gift3DScene {
  private renderer: T.WebGLRenderer;
  private scene: T.Scene;
  private camera: T.PerspectiveCamera;
  private group: T.Group;
  private shadow: T.Mesh;
  private sparkles: T.Points[] = [];
  private disposables: { dispose: () => void }[] = [];
  private st = { yaw: -0.45, pitch: 0.12, vyaw: 0, drag: false, px: 0, py: 0, idleAt: 0 };
  private reduce: boolean;
  private start = performance.now();
  private last = performance.now();
  private alive = true;

  constructor(
    private THREE: Three,
    private canvas: HTMLCanvasElement,
    art: HTMLCanvasElement,
    look: Gift3DLook,
    RoomEnvironment: new () => T.Scene
  ) {
    const W = canvas.clientWidth || 300;
    const H = canvas.clientHeight || 300;
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    this.scene.environment = env;
    this.disposables.push(env, pmrem);

    this.camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
    this.camera.position.set(0, 0.05, 4.6);
    this.camera.lookAt(0, -0.05, 0);

    // Asosiy yorug'lik chap-yuqori-old tomondan, orqadan esa qirralarni ajratuvchi nur
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-2.5, 3, 4);
    const rim = new THREE.DirectionalLight(look === "mythic" ? 0xff7ab8 : look === "legendary" ? 0xffd27a : 0x9ad8ff, 1.4);
    rim.position.set(2.5, 1.5, -3.5);
    this.scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.25));

    // Rasm → tekstura va balandlik xaritasi
    const { texture, heights } = this.prepare(art);
    const geo = this.inflate(heights, look);
    const mat = new THREE.MeshPhysicalMaterial({
      map: texture,
      alphaTest: 0.5,
      alphaToCoverage: true,
      roughness: look === "legendary" ? 0.28 : 0.36,
      metalness: look === "legendary" ? 0.22 : look === "mythic" ? 0.12 : 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.1,
      iridescence: look === "mythic" ? 0.55 : 0,
      iridescenceIOR: 1.4,
      sheen: look === "epic" ? 0.4 : 0,
      sheenColor: new THREE.Color(0xf5d0fe),
    });
    this.disposables.push(texture, geo, mat);

    this.group = new THREE.Group();
    const front = new THREE.Mesh(geo, mat);
    // Orqa tomon — o'sha shakl ko'zgudek (old tomon rasmi teskari ko'rinadi, xuddi shishadagi naqshdek)
    const back = new THREE.Mesh(geo, mat);
    back.scale.z = -1;
    this.group.add(front, back);
    this.scene.add(this.group);

    // Yumshoq kontakt soyasi
    const sc = document.createElement("canvas");
    sc.width = sc.height = 128;
    const sx = sc.getContext("2d")!;
    const grad = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(0.5, "rgba(0,0,0,0.22)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    sx.fillStyle = grad;
    sx.fillRect(0, 0, 128, 128);
    const stex = new THREE.CanvasTexture(sc);
    const smat = new THREE.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false });
    const sgeo = new THREE.PlaneGeometry(1.9, 0.5);
    this.shadow = new THREE.Mesh(sgeo, smat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = -1.18;
    this.scene.add(this.shadow);
    this.disposables.push(stex, smat, sgeo);

    if (look === "legendary" || look === "mythic" || look === "epic") this.addSparkles(look);

    canvas.addEventListener("pointerdown", this.down);
    window.addEventListener("pointermove", this.move);
    window.addEventListener("pointerup", this.up);
    window.addEventListener("pointercancel", this.up);
    renderer.setAnimationLoop(this.tick);
  }

  /** Rasmni teksturaga aylantiradi (shaffof chetlarga rang «oqizilib», qirrada qora hoshiya chiqmaydi) va GRID×GRID alfa olinadi */
  private prepare(art: HTMLCanvasElement) {
    const THREE = this.THREE;
    const ctx = art.getContext("2d", { willReadFrequently: true })!;
    const img = ctx.getImageData(0, 0, TEX, TEX);
    const d = img.data;
    // Rang oqizish: shaffof piksellar qo'shni ko'rinadigan piksellar rangini oladi (alfa o'zgarmaydi)
    const filled = new Uint8Array(TEX * TEX);
    for (let i = 0; i < TEX * TEX; i++) filled[i] = d[i * 4 + 3] > 8 ? 1 : 0;
    for (let pass = 0; pass < 6; pass++) {
      const next = filled.slice();
      for (let y = 0; y < TEX; y++) {
        for (let x = 0; x < TEX; x++) {
          const i = y * TEX + x;
          if (filled[i]) continue;
          let r = 0, g = 0, b = 0, n = 0;
          for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const xx = x + ox, yy = y + oy;
            if (xx < 0 || yy < 0 || xx >= TEX || yy >= TEX) continue;
            const j = yy * TEX + xx;
            if (!filled[j]) continue;
            r += d[j * 4]; g += d[j * 4 + 1]; b += d[j * 4 + 2]; n++;
          }
          if (n) {
            d[i * 4] = r / n; d[i * 4 + 1] = g / n; d[i * 4 + 2] = b / n;
            next[i] = 1;
          }
        }
      }
      filled.set(next);
    }
    const out = document.createElement("canvas");
    out.width = out.height = TEX;
    out.getContext("2d")!.putImageData(img, 0, 0);
    const texture = new THREE.CanvasTexture(out);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const alpha = new Float32Array(TEX * TEX);
    for (let i = 0; i < TEX * TEX; i++) alpha[i] = d[i * 4 + 3] / 255;
    return { texture, heights: this.heightsFrom(alpha) };
  }

  /** Aniq masofa (EDT, to'liq o'lchamda, sub-piksel chegara) → yumaloq profil → silliqlash → GRID tuguniga bilinear */
  private heightsFrom(alpha: Float32Array) {
    const N = TEX;
    const INF = 1e12;
    const f = new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) f[i] = alpha[i] > 0.5 ? INF : 0;
    edt2d(f, N);
    let max = 0;
    const dist = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) {
      if (!f[i]) continue;
      dist[i] = Math.max(0, Math.sqrt(f[i]) - 0.5 + (alpha[i] - 0.5));
      if (dist[i] > max) max = dist[i];
    }
    boxBlur(dist, N, 2);
    boxBlur(dist, N, 2);
    // Ingichka qismlar ham yumaloq; keng qismlarda tepa tekis. Qirrada qiyalik cheklangan (zinapoya chiqmaydi)
    const R = Math.max(10, Math.min(N * 0.1, max * 0.85));
    const out = new Float32Array(GRID * GRID);
    const k = (N - 1) / (GRID - 1);
    for (let gy = 0; gy < GRID; gy++)
      for (let gx = 0; gx < GRID; gx++) {
        const x = gx * k, y = gy * k;
        const x0 = Math.floor(x), y0 = Math.floor(y);
        const x1 = Math.min(N - 1, x0 + 1), y1 = Math.min(N - 1, y0 + 1);
        const fx = x - x0, fy = y - y0;
        const v =
          dist[y0 * N + x0] * (1 - fx) * (1 - fy) + dist[y0 * N + x1] * fx * (1 - fy) + dist[y1 * N + x0] * (1 - fx) * fy + dist[y1 * N + x1] * fx * fy;
        const t = Math.min(1, v / R);
        out[gy * GRID + gx] = 1 - (1 - t) * (1 - t) * (1 - t);
      }
    return out;
  }

  private inflate(h: Float32Array, look: Gift3DLook) {
    const THREE = this.THREE;
    const geo = new THREE.PlaneGeometry(2.3, 2.3, GRID - 1, GRID - 1);
    const pos = geo.attributes.position as T.BufferAttribute;
    const depth = look === "common" ? 0.16 : 0.2;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, h[i] * depth);
    geo.computeVertexNormals();
    return geo;
  }

  private addSparkles(look: Gift3DLook) {
    const THREE = this.THREE;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    // To'rt qirrali yulduzcha
    x.moveTo(32, 0);
    x.quadraticCurveTo(36, 28, 64, 32);
    x.quadraticCurveTo(36, 36, 32, 64);
    x.quadraticCurveTo(28, 36, 0, 32);
    x.quadraticCurveTo(28, 28, 32, 0);
    x.fill();
    const tex = new THREE.CanvasTexture(c);
    this.disposables.push(tex);
    const color = look === "mythic" ? 0xffb4d9 : look === "legendary" ? 0xffe08a : 0xf0abfc;
    for (let k = 0; k < 2; k++) {
      const n = look === "epic" ? 10 : 18;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 1.15 + Math.random() * 0.45;
        arr[i * 3] = Math.cos(a) * r;
        arr[i * 3 + 1] = (Math.random() - 0.4) * 2;
        arr[i * 3 + 2] = Math.sin(a) * r * 0.6;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.PointsMaterial({ map: tex, color, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
      const pts = new THREE.Points(geo, mat);
      this.sparkles.push(pts);
      this.scene.add(pts);
      this.disposables.push(geo, mat);
    }
  }

  private down = (e: PointerEvent) => {
    const s = this.st;
    s.drag = true;
    s.px = e.clientX;
    s.py = e.clientY;
    s.vyaw = 0;
  };
  private move = (e: PointerEvent) => {
    const s = this.st;
    if (!s.drag) return;
    const dx = e.clientX - s.px;
    const dy = e.clientY - s.py;
    s.px = e.clientX;
    s.py = e.clientY;
    s.yaw += dx * 0.012;
    s.vyaw = dx * 0.012;
    s.pitch = Math.max(-0.5, Math.min(0.5, s.pitch + dy * 0.008));
  };
  private up = () => {
    const s = this.st;
    if (!s.drag) return;
    s.drag = false;
    s.idleAt = performance.now() + 1400;
  };

  private tick = (now: number) => {
    if (!this.alive) return;
    const s = this.st;
    const dt = Math.min(50, now - this.last);
    this.last = now;
    const t = (now - this.start) / 1000;
    if (!s.drag) {
      s.vyaw *= 0.93;
      const auto = this.reduce || now < s.idleAt ? 0 : 0.00055 * dt;
      s.yaw += s.vyaw + auto;
      s.pitch += (0.12 - s.pitch) * 0.03;
    }
    this.group.rotation.set(s.pitch, s.yaw, 0);
    const bob = this.reduce ? 0 : Math.sin(t * 1.6) * 0.045;
    this.group.position.y = bob;
    const face = Math.abs(Math.cos(s.yaw));
    this.shadow.scale.set(0.5 + face * 0.5, 1, 1);
    (this.shadow.material as T.MeshBasicMaterial).opacity = 0.75 - bob * 3;
    this.sparkles.forEach((p, k) => {
      p.rotation.y = t * (k ? -0.25 : 0.18);
      (p.material as T.PointsMaterial).opacity = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + k * 1.6));
    });
    this.renderer.render(this.scene, this.camera);
  };

  resize() {
    const W = this.canvas.clientWidth;
    const H = this.canvas.clientHeight;
    if (!W || !H) return;
    this.renderer.setSize(W, H, false);
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.alive = false;
    this.renderer.setAnimationLoop(null);
    this.canvas.removeEventListener("pointerdown", this.down);
    window.removeEventListener("pointermove", this.move);
    window.removeEventListener("pointerup", this.up);
    window.removeEventListener("pointercancel", this.up);
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** Sovg'a chizmasini (SVG yoki emoji) TEX×TEX kanvasga chizadi */
export async function rasterizeGift(svg: SVGSVGElement | null, emoji: string): Promise<HTMLCanvasElement> {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  if (svg) {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.removeAttribute("class");
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    // Chizma 0..100 dan biroz chiqishi mumkin — chetda joy qoldiriladi
    clone.setAttribute("viewBox", "-8 -8 116 116");
    clone.setAttribute("width", String(TEX));
    clone.setAttribute("height", String(TEX));
    const xml = new XMLSerializer().serializeToString(clone);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    try {
      const img = new Image();
      img.decoding = "async";
      await new Promise<void>((ok, fail) => {
        img.onload = () => ok();
        img.onerror = () => fail(new Error("svg"));
        img.src = url;
      });
      ctx.drawImage(img, 0, 0, TEX, TEX);
    } finally {
      URL.revokeObjectURL(url);
    }
  } else {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${TEX * 0.72}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.fillText(emoji, TEX / 2, TEX * 0.54);
  }
  return c;
}

/** Felzenszwalb–Huttenlocher: kvadrat masofa (joyida), bir o'lchovli o'tish */
function edt1d(f: Float64Array, off: number, stride: number, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    const fq = f[off + q * stride];
    let s = (fq + q * q - (f[off + v[k] * stride] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (fq + q * q - (f[off + v[k] * stride] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[off + v[k] * stride];
  }
  for (let q = 0; q < n; q++) f[off + q * stride] = d[q];
}

function edt2d(f: Float64Array, n: number) {
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < n; x++) edt1d(f, x, n, n, d, v, z);
  for (let y = 0; y < n; y++) edt1d(f, y * n, 1, n, d, v, z);
}

/** Ajraladigan quti-xiralash (faqat musbat — ichki — piksellar o'zgaradi, tashqi 0 qoladi) */
function boxBlur(a: Float32Array, n: number, r: number) {
  const tmp = new Float32Array(n * n);
  const w = 2 * r + 1;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += a[y * n + Math.min(n - 1, Math.max(0, x + i))];
      tmp[y * n + x] = s / w;
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (!a[y * n + x]) continue;
      let s = 0;
      for (let i = -r; i <= r; i++) s += tmp[Math.min(n - 1, Math.max(0, y + i)) * n + x];
      a[y * n + x] = s / w;
    }
}
