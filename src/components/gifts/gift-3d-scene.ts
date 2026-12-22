import type * as T from "three";

type Three = typeof import("three");

/** Geometriya to'ri (tekstura o'lchami rasmning o'zidan olinadi: oddiylarga 512, noyoblarga 1024) */
const GRID = 256;

export type Gift3DLook = "common" | "rare" | "epic" | "legendary" | "mythic";

/** Noyoblar uchun rasm aniqligi */
export const texSizeFor = (look: Gift3DLook) => (look === "legendary" || look === "mythic" ? 1024 : 512);

const AURA: Record<Gift3DLook, number> = { common: 0x9ad8ff, rare: 0x7dd3fc, epic: 0xf0abfc, legendary: 0xffc94a, mythic: 0xff6fb5 };

/**
 * Sovg'aning haqiqiy 3D ko'rinishi (WebGL):
 * - chizma aniq masofa maydoni bo'yicha shishiriladi (yumaloq silliq qirralar);
 * - rangdan materiallar ajratiladi: oltin/jez qismlar — haqiqiy metall, to'q oyna — silliq, qolgani — lakli bo'yoq;
 * - yorug'likdan normal xarita: o'yma naqsh, gravyura, qirralar aylanganda bo'rtib ko'rinadi;
 * - orqa tomon — teskari yozuv emas, silliq «quyma» yuza;
 * - noyoblarda (afsonaviy/mifik) — oltin hoshiyali ko'rgazma tagligi, orqa nur halqasi, ko'tariluvchi uchqunlar.
 */
export class Gift3DScene {
  private renderer: T.WebGLRenderer;
  private scene: T.Scene;
  private camera: T.PerspectiveCamera;
  private group: T.Group;
  private shadow: T.Mesh;
  private sparkles: T.Points[] = [];
  private rising: { pts: T.Points; speed: Float32Array } | null = null;
  private halo: T.Sprite | null = null;
  private disposables: { dispose: () => void }[] = [];
  private st = { yaw: -0.45, pitch: 0.12, vyaw: 0, drag: false, px: 0, py: 0, idleAt: 0 };
  private reduce: boolean;
  private showcase: boolean;
  private baseY = 0;
  private start = performance.now();
  private last = performance.now();
  private alive = true;
  /** Yon ko'rinishdagi transport (mashina, yaxta, samolyot): yupqaroq hajm, kichikroq tebranish */
  private flat: boolean;
  /** Bo'yoq: sariq/to'q sariq rang oltin metall emas, lakli bo'yoq (mashinalar) */
  private paint: boolean;
  private yawMax: number;

  constructor(
    private THREE: Three,
    private canvas: HTMLCanvasElement,
    art: HTMLCanvasElement,
    look: Gift3DLook,
    RoomEnvironment: new () => T.Scene,
    opts: Gift3DOptions = {}
  ) {
    this.flat = !!opts.flat;
    this.paint = !!opts.paint;
    this.yawMax = this.flat ? 0.85 : 1.22;
    if (this.flat) this.st.yaw = -0.3;
    const W = canvas.clientWidth || 300;
    const H = canvas.clientHeight || 300;
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.showcase = look === "legendary" || look === "mythic";

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene.environment = env;
    this.disposables.push(env, pmrem);

    this.camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
    if (this.showcase) {
      this.camera.position.set(0, 0.3, 5);
      this.camera.lookAt(0, -0.28, 0);
    } else {
      this.camera.position.set(0, 0.05, 4.6);
      this.camera.lookAt(0, -0.05, 0);
    }

    // Asosiy yorug'lik chap-yuqori-old tomondan, orqadan qirralarni ajratuvchi rangli nur, tepadan yumshoq «spot»
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(-2.5, 3, 4);
    const rim = new THREE.DirectionalLight(AURA[look], 1.6);
    rim.position.set(2.5, 1.5, -3.5);
    const top = new THREE.DirectionalLight(0xfff4e0, 0.7);
    top.position.set(0.5, 5, 1);
    this.scene.add(key, rim, top, new THREE.AmbientLight(0xffffff, 0.22));

    const maps = this.prepare(art);
    const geo = this.inflate(maps.heights, look);
    const ani = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    for (const t of [maps.front, maps.back, maps.alpha, maps.normal, maps.orm, maps.ormBack]) t.anisotropy = ani;
    const front = new THREE.MeshPhysicalMaterial({
      map: maps.front,
      alphaMap: maps.alpha,
      alphaTest: 0.5,
      alphaToCoverage: true,
      normalMap: maps.normal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: maps.orm,
      metalnessMap: maps.orm,
      roughness: 1,
      metalness: 1,
      clearcoat: 0.7,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.25,
      iridescence: look === "mythic" ? 0.3 : 0,
      iridescenceIOR: 1.35,
      sheen: look === "epic" ? 0.4 : 0,
      sheenColor: new THREE.Color(0xf5d0fe),
    });
    const back = new THREE.MeshPhysicalMaterial({
      map: maps.back,
      alphaMap: maps.alpha,
      alphaTest: 0.5,
      alphaToCoverage: true,
      roughnessMap: maps.ormBack,
      metalnessMap: maps.ormBack,
      roughness: 1,
      metalness: 1,
      clearcoat: 0.5,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.1,
    });
    this.disposables.push(maps.front, maps.back, maps.alpha, maps.normal, maps.orm, maps.ormBack, geo, front, back);

    this.group = new THREE.Group();
    const fm = new THREE.Mesh(geo, front);
    const bm = new THREE.Mesh(geo, back);
    bm.scale.z = -1;
    // Aylanish o'qi — shaklning o'z markazida; ko'rgazmada pastki cheti taglikka yaqin turadi
    fm.position.x = bm.position.x = -maps.centerX;
    if (this.showcase) this.baseY = -1.13 - maps.bottom;
    this.group.add(fm, bm);
    this.scene.add(this.group);

    // Yumshoq kontakt soyasi
    const stex = new THREE.CanvasTexture(radial(128, [[0, "rgba(0,0,0,0.6)"], [0.5, "rgba(0,0,0,0.24)"], [1, "rgba(0,0,0,0)"]]));
    const smat = new THREE.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false });
    const sgeo = new THREE.PlaneGeometry(1.9, 0.5);
    this.shadow = new THREE.Mesh(sgeo, smat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = this.showcase ? -1.228 : -1.18;
    this.scene.add(this.shadow);
    this.disposables.push(stex, smat, sgeo);

    if (this.showcase) this.addShowcase(look);
    if (look === "legendary" || look === "mythic" || look === "epic") this.addSparkles(look);

    canvas.addEventListener("pointerdown", this.down);
    window.addEventListener("pointermove", this.move);
    window.addEventListener("pointerup", this.up);
    window.addEventListener("pointercancel", this.up);
    renderer.setAnimationLoop(this.tick);
  }

  /** Rasmdan: old rang (chetlarga rang oqizilgan), alfa, orqa (xira «quyma»), normal va material (G=g'adir-budurlik, B=metall) xaritalari, balandlik */
  private prepare(art: HTMLCanvasElement) {
    const THREE = this.THREE;
    const N = art.width;
    const ctx = art.getContext("2d", { willReadFrequently: true })!;
    const img = ctx.getImageData(0, 0, N, N);
    const d = img.data;
    const alpha = new Float32Array(N * N);
    let minX = N, maxX = 0, maxY = 0;
    for (let i = 0; i < N * N; i++) {
      alpha[i] = d[i * 4 + 3] / 255;
      if (alpha[i] > 0.5) {
        const x = i % N, y = (i / N) | 0;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    // Ko'rinadigan shaklning pastki chegarasi va gorizontal markazi (dunyo birligida)
    const bottom = 1.15 - (maxY / N) * 2.3;
    const centerX = ((minX + maxX) / 2 / N) * 2.3 - 1.15;

    // Rang oqizish: shaffof piksellar qo'shni ko'rinadigan piksellar rangini oladi (alfa o'zgarmaydi)
    const filled = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) filled[i] = d[i * 4 + 3] > 8 ? 1 : 0;
    for (let pass = 0; pass < 6; pass++) {
      const next = filled.slice();
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const i = y * N + x;
          if (filled[i]) continue;
          let r = 0, g = 0, b = 0, n = 0;
          if (x + 1 < N && filled[i + 1]) { r += d[i * 4 + 4]; g += d[i * 4 + 5]; b += d[i * 4 + 6]; n++; }
          if (x > 0 && filled[i - 1]) { r += d[i * 4 - 4]; g += d[i * 4 - 3]; b += d[i * 4 - 2]; n++; }
          if (y + 1 < N && filled[i + N]) { const j = (i + N) * 4; r += d[j]; g += d[j + 1]; b += d[j + 2]; n++; }
          if (y > 0 && filled[i - N]) { const j = (i - N) * 4; r += d[j]; g += d[j + 1]; b += d[j + 2]; n++; }
          if (n) {
            d[i * 4] = r / n; d[i * 4 + 1] = g / n; d[i * 4 + 2] = b / n;
            next[i] = 1;
          }
        }
      }
      filled.set(next);
    }
    const frontC = canvasOf(N);
    frontC.getContext("2d")!.putImageData(img, 0, 0);

    // Alfa (kulrang) va o'rtacha rang
    const aImg = new ImageData(N, N);
    let ar = 0, ag = 0, ab = 0, an = 0;
    for (let i = 0; i < N * N; i++) {
      const a = d[i * 4 + 3];
      aImg.data[i * 4] = aImg.data[i * 4 + 1] = aImg.data[i * 4 + 2] = a;
      aImg.data[i * 4 + 3] = 255;
      if (a > 128) { ar += d[i * 4]; ag += d[i * 4 + 1]; ab += d[i * 4 + 2]; an++; }
    }
    const alphaC = canvasOf(N);
    alphaC.getContext("2d")!.putImageData(aImg, 0, 0);
    an = an || 1;

    // Orqa: o'rtacha rang ustiga kuchli xiralashgan rasm (yozuvlar o'qilmaydi), biroz to'qroq
    const backC = canvasOf(N);
    const bx = backC.getContext("2d")!;
    bx.fillStyle = `rgb(${ar / an},${ag / an},${ab / an})`;
    bx.fillRect(0, 0, N, N);
    bx.filter = `blur(${Math.round(N * 0.03)}px)`;
    bx.drawImage(frontC, 0, 0);
    bx.filter = "none";
    bx.fillStyle = "rgba(10,6,20,0.22)";
    bx.fillRect(0, 0, N, N);

    // Yorug'lik (luminance) → balandlik → normal; rang → material
    const L = new Float32Array(N * N);
    const orm = new ImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      L[i] = alpha[i] > 0.5 ? (0.299 * r + 0.587 * g + 0.114 * b) / 255 : 0;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const v = mx / 255, s = mx ? (mx - mn) / mx : 0;
      let h = 0;
      if (mx !== mn) {
        if (mx === r) h = ((g - b) / (mx - mn)) * 60;
        else if (mx === g) h = (2 + (b - r) / (mx - mn)) * 60;
        else h = (4 + (r - g) / (mx - mn)) * 60;
        if (h < 0) h += 360;
      }
      let rough = 0.42, metal = 0;
      if (!this.paint && h >= 26 && h <= 58 && s > 0.34 && v > 0.22) {
        // Oltin / jez — haqiqiy metall
        metal = 1;
        rough = 0.2 + (1 - v) * 0.15;
      } else if (v < 0.14) rough = 0.16; // to'q oyna, lak
      else if (s < 0.1 && v > 0.6) rough = 0.3; // oq bo'yoq, chinni
      else if (this.paint && s > 0.34) rough = 0.24; // lakli kuzov bo'yog'i
      orm.data[i * 4] = 255;
      orm.data[i * 4 + 1] = Math.round(rough * 255);
      orm.data[i * 4 + 2] = Math.round(metal * 255);
      orm.data[i * 4 + 3] = 255;
    }
    const ormC = canvasOf(N);
    ormC.getContext("2d")!.putImageData(orm, 0, 0);
    // Orqa tomon uchun — xiralashgan material (naqsh/yozuv akslari ko'rinmasin)
    const ormBackC = canvasOf(N);
    const obx = ormBackC.getContext("2d")!;
    obx.filter = `blur(${Math.round(N * 0.03)}px)`;
    obx.drawImage(ormC, 0, 0);
    obx.filter = "none";
    const rb = Math.max(1, Math.round(N / 512));
    boxBlur(L, N, rb);
    const k = 2.2 * (N / 512);
    const nImg = new ImageData(N, N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        const gx = (L[y * N + Math.min(N - 1, x + 1)] - L[y * N + Math.max(0, x - 1)]) * k;
        const gy = (L[Math.min(N - 1, y + 1) * N + x] - L[Math.max(0, y - 1) * N + x]) * k;
        // Kanvas y pastga, tekstura v yuqoriga: (−gx, +gy, 1)
        let nx = -gx, ny = gy, nz = 1;
        const len = Math.hypot(nx, ny, nz);
        nx /= len; ny /= len; nz /= len;
        nImg.data[i * 4] = (nx * 0.5 + 0.5) * 255;
        nImg.data[i * 4 + 1] = (ny * 0.5 + 0.5) * 255;
        nImg.data[i * 4 + 2] = (nz * 0.5 + 0.5) * 255;
        nImg.data[i * 4 + 3] = 255;
      }
    const normalC = canvasOf(N);
    normalC.getContext("2d")!.putImageData(nImg, 0, 0);

    const tex = (c: HTMLCanvasElement, srgb: boolean) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    };
    return {
      front: tex(frontC, true),
      back: tex(backC, true),
      alpha: tex(alphaC, false),
      normal: tex(normalC, false),
      orm: tex(ormC, false),
      ormBack: tex(ormBackC, false),
      heights: this.heightsFrom(alpha, N),
      bottom,
      centerX,
    };
  }

  /**
   * Ishorali masofa (EDT ichkariga va tashqariga, sub-piksel chegara) → yumaloq profil → GRID tuguniga bilinear.
   * Tashqarida balandlik manfiy davom etadi: shunda alfa kesigi (chok) aniq 0 balandlikdan o'tadi — yon tomonda tishlar chiqmaydi.
   */
  private heightsFrom(alpha: Float32Array, N: number) {
    const INF = 1e12;
    const fin = new Float64Array(N * N);
    const fout = new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const inside = alpha[i] > 0.5;
      fin[i] = inside ? INF : 0;
      fout[i] = inside ? 0 : INF;
    }
    edt2d(fin, N);
    edt2d(fout, N);
    let max = 0;
    const sd = new Float32Array(N * N);
    const sc = 512 / N; // masofa 512 o'lchamdagi birlikda
    for (let i = 0; i < N * N; i++) {
      const v = fin[i] ? Math.sqrt(fin[i]) - 0.5 + (alpha[i] - 0.5) : -(Math.sqrt(fout[i]) - 0.5 + (0.5 - alpha[i]));
      sd[i] = Math.max(-20, v * sc);
      if (sd[i] > max) max = sd[i];
    }
    const r = Math.max(2, Math.round(2 / sc));
    blurAll(sd, N, r);
    blurAll(sd, N, r);
    const R = Math.max(10, Math.min(51, max * 0.85));
    const out = new Float32Array(GRID * GRID);
    const k = (N - 1) / (GRID - 1);
    for (let gy = 0; gy < GRID; gy++)
      for (let gx = 0; gx < GRID; gx++) {
        const x = gx * k, y = gy * k;
        const x0 = Math.floor(x), y0 = Math.floor(y);
        const x1 = Math.min(N - 1, x0 + 1), y1 = Math.min(N - 1, y0 + 1);
        const fx = x - x0, fy = y - y0;
        const v = sd[y0 * N + x0] * (1 - fx) * (1 - fy) + sd[y0 * N + x1] * fx * (1 - fy) + sd[y1 * N + x0] * (1 - fx) * fy + sd[y1 * N + x1] * fx * fy;
        const t = Math.min(1, v / R);
        out[gy * GRID + gx] = t >= 0 ? 1 - (1 - t) * (1 - t) * (1 - t) : Math.max(-0.6, 3 * t);
      }
    return out;
  }

  private inflate(h: Float32Array, look: Gift3DLook) {
    const THREE = this.THREE;
    const geo = new THREE.PlaneGeometry(2.3, 2.3, GRID - 1, GRID - 1);
    const pos = geo.attributes.position as T.BufferAttribute;
    const depth = look === "common" ? 0.18 : look === "legendary" || look === "mythic" ? 0.3 : 0.22;
    const dz = this.flat ? depth * 0.6 : depth;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, h[i] * dz);
    geo.computeVertexNormals();
    return geo;
  }

  /** Ko'rgazma: oltin hoshiyali qora lak taglik, ustida yorug' disk, orqada nur halqasi, ko'tariluvchi uchqunlar */
  private addShowcase(look: Gift3DLook) {
    const THREE = this.THREE;
    const aura = new THREE.Color(AURA[look]);
    const hex = `#${aura.getHexString()}`;
    const ped = new THREE.CylinderGeometry(0.95, 1.06, 0.26, 96);
    const pedM = new THREE.MeshPhysicalMaterial({ color: 0x0f0a1c, roughness: 0.4, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.3 });
    const pedMesh = new THREE.Mesh(ped, pedM);
    pedMesh.position.y = -1.36;
    const gold = new THREE.MeshPhysicalMaterial({ color: 0xf4c150, roughness: 0.22, metalness: 1 });
    const ringTop = new THREE.TorusGeometry(0.95, 0.03, 16, 128);
    const ringBot = new THREE.TorusGeometry(1.06, 0.035, 16, 128);
    const rt = new THREE.Mesh(ringTop, gold);
    rt.rotation.x = Math.PI / 2;
    rt.position.y = -1.23;
    const rbm = new THREE.Mesh(ringBot, gold);
    rbm.rotation.x = Math.PI / 2;
    rbm.position.y = -1.49;
    const glowT = new THREE.CanvasTexture(radial(256, [[0, hexA(hex, 0.9)], [0.45, hexA(hex, 0.35)], [1, hexA(hex, 0)]]));
    const disc = new THREE.CircleGeometry(0.93, 96);
    const discM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 });
    const dm = new THREE.Mesh(disc, discM);
    dm.rotation.x = -Math.PI / 2;
    dm.position.y = -1.229;
    // Ustki yuza — to'q baxmal (oqarib ketmasin)
    const topG = new THREE.CircleGeometry(0.94, 96);
    const topM = new THREE.MeshStandardMaterial({ color: look === "mythic" ? 0x24081c : 0x1c1206, roughness: 0.85, metalness: 0, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -1 });
    const tm = new THREE.Mesh(topG, topM);
    tm.rotation.x = -Math.PI / 2;
    tm.position.y = -1.2295;
    this.scene.add(pedMesh, tm, rt, rbm, dm);
    this.disposables.push(topG, topM);

    // Orqa nur halqasi (har doim kameraga qaraydi)
    const haloT = new THREE.CanvasTexture(radial(256, [[0, hexA(hex, 0.55)], [0.35, hexA(hex, 0.22)], [0.7, hexA(hex, 0.06)], [1, hexA(hex, 0)]]));
    const haloM = new THREE.SpriteMaterial({ map: haloT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.halo = new THREE.Sprite(haloM);
    this.halo.scale.set(3.6, 3.6, 1);
    this.halo.position.set(0, 0.05, -0.9);
    this.scene.add(this.halo);

    // Ko'tariluvchi uchqunlar
    const n = 40;
    const arr = new Float32Array(n * 3);
    const speed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.3 + Math.random() * 0.62;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = -1.2 + Math.random() * 2.6;
      arr[i * 3 + 2] = Math.sin(a) * r;
      speed[i] = 0.15 + Math.random() * 0.3;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const dotT = new THREE.CanvasTexture(radial(64, [[0, "rgba(255,255,255,1)"], [0.3, "rgba(255,255,255,0.6)"], [1, "rgba(255,255,255,0)"]]));
    const pm = new THREE.PointsMaterial({ map: dotT, color: aura, size: 0.06, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
    const pts = new THREE.Points(pg, pm);
    this.scene.add(pts);
    this.rising = { pts, speed };
    this.disposables.push(ped, pedM, gold, ringTop, ringBot, glowT, disc, discM, haloT, haloM, pg, dotT, pm);
  }

  private addSparkles(look: Gift3DLook) {
    const THREE = this.THREE;
    const c = canvasOf(64);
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
      const n = look === "epic" ? 10 : 14;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 1.2 + Math.random() * 0.4;
        arr[i * 3] = Math.cos(a) * r;
        arr[i * 3 + 1] = (Math.random() - 0.35) * 1.9;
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
    s.yaw = clampYaw(s.yaw + dx * 0.012, this.yawMax);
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
      // Inersiya so'nadi, keyin old tomon atrofida yumshoq tebranish (±30°) — yassi yon tomoni ko'rinmaydi
      s.vyaw *= 0.9;
      s.yaw = clampYaw(s.yaw + s.vyaw, this.yawMax);
      if (now >= s.idleAt) {
        const amp = this.flat ? 0.34 : 0.52;
        const sway = this.reduce ? -0.3 : Math.sin(t * 0.55) * amp;
        s.yaw += (sway - s.yaw) * Math.min(1, dt * 0.0022);
      }
      s.pitch += (0.1 - s.pitch) * 0.03;
    }
    this.group.rotation.set(s.pitch, s.yaw, 0);
    const bob = this.reduce ? 0 : Math.sin(t * 1.6) * 0.045;
    this.group.position.y = this.baseY + bob;
    const face = Math.abs(Math.cos(s.yaw));
    this.shadow.scale.set(0.5 + face * 0.5, 1, 1);
    (this.shadow.material as T.MeshBasicMaterial).opacity = 0.75 - bob * 3;
    this.sparkles.forEach((p, k) => {
      p.rotation.y = t * (k ? -0.25 : 0.18);
      (p.material as T.PointsMaterial).opacity = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + k * 1.6));
    });
    if (this.halo) (this.halo.material as T.SpriteMaterial).opacity = 0.75 + Math.sin(t * 1.3) * 0.2;
    if (this.rising && !this.reduce) {
      const { pts, speed } = this.rising;
      const pos = pts.geometry.attributes.position as T.BufferAttribute;
      for (let i = 0; i < speed.length; i++) {
        let y = pos.getY(i) + speed[i] * (dt / 1000);
        if (y > 1.45) y = -1.2;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
      pts.rotation.y = t * 0.15;
    }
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

/** Surib aylantirish chegarasi: ±70° (yon ko'rinishdagi transport — ±49°) */
const clampYaw = (y: number, max: number) => Math.max(-max, Math.min(max, y));

export type Gift3DOptions = { flat?: boolean; paint?: boolean };

function canvasOf(n: number) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  return c;
}

function radial(n: number, stops: [number, string][]) {
  const c = canvasOf(n);
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, n, n);
  return c;
}

const hexA = (hex: string, a: number) => {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
};

/** Sovg'a chizmasini (SVG yoki emoji) size×size kanvasga chizadi */
export async function rasterizeGift(svg: SVGSVGElement | null, emoji: string, size = 512): Promise<HTMLCanvasElement> {
  const c = canvasOf(size);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  if (svg) {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.removeAttribute("class");
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    // Chizma 0..100 dan biroz chiqishi mumkin — chetda joy qoldiriladi
    clone.setAttribute("viewBox", "-8 -8 116 116");
    clone.setAttribute("width", String(size));
    clone.setAttribute("height", String(size));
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
      ctx.drawImage(img, 0, 0, size, size);
    } finally {
      URL.revokeObjectURL(url);
    }
  } else {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${size * 0.72}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.fillText(emoji, size / 2, size * 0.54);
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

/** Ajraladigan quti-xiralash — barcha piksellar (ishorali maydon uchun) */
function blurAll(a: Float32Array, n: number, r: number) {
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
      let s = 0;
      for (let i = -r; i <= r; i++) s += tmp[Math.min(n - 1, Math.max(0, y + i)) * n + x];
      a[y * n + x] = s / w;
    }
}
