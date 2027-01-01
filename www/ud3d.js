/* Ud Öğreniyorum: 3B ud ve sol el (Three.js r159, MIT lisansı: three-LICENSE.txt)
   Ud ve el hazır model kullanılmadan kodla kurulur. Birimler santimetredir.
   Eksenler: x telin boyunca (eşik x = 0, sap sağda, gövde solda), y teller arası (6. tel üstte), z udun yüzünden dışarı. */
window.UD3D = (() => {
  const S = 58.5;                                   /* tel boyu (cm) */
  const TEL = window.UD_TELRENK = window.UD_TELRENK || ["#b45cff", "#3d7bff", "#1fd3e0", "#2ee06b", "#ff8a1c", "#ff3b5c"];
  const BASE = [0xcfc6b6, 0xcfc6b6, 0xcfc6b6, 0xf3ebda, 0xf3ebda, 0xf3ebda];
  let T = null, R = null, scene, cam, host = null, raf = 0, last = 0, ro = null;
  let tag, marker, ghost, courseMats = [], courseMesh = [], vib = [], rh = null, rhs = null, busy = 0, pre = 0, hand, fingers = [], cur = null, tgt = null, active = -1, ready = null, orn = null, lastU = null;
  const view = { az: -0.28, el: 0.38, r: 92, tx: -31, ty: -6.5, tz: -2, zoom: 1.0 };
  const HOME = { az: -0.28, el: 0.38 };

  /* tel konumları: aralık eşikten köprüye doğru açılır */
  const cl = v => Math.min(1, Math.max(0, v));
  const SY = (i, x) => (2.5 - i) * (0.92 + 0.78 * cl(-x / S));
  const SZ = x => 1.05 + 0.3 * cl(-x / S);
  const xOf = d => -(1 - Math.pow(2, -Math.max(0, d) / 53)) * S;

  function load(cb) {
    if (window.THREE) return cb(true);
    const s = document.createElement("script"); s.src = "three.min.js";
    s.onload = () => cb(!!window.THREE); s.onerror = () => cb(false);
    document.head.appendChild(s);
  }

  /* ---------- ud ---------- */
  const M = (c, r = 0.6, extra = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, extra));
  /* dokular: programın kendisi çizer (dışarıdan resim yok) */
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; };
  /* ahşap damarı: telin boyunca uzanan ince çizgiler */
  const grain = (base, dark, n, wav = 2) => canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const y = Math.random() * h, a = 0.04 + Math.random() * 0.12, ph = Math.random() * 6, fq = 0.004 + Math.random() * 0.006;
      g.strokeStyle = dark; g.globalAlpha = a; g.lineWidth = 0.6 + Math.random() * 1.6; g.beginPath();
      for (let x = 0; x <= w; x += 16) { const yy = y + Math.sin(x * fq + ph) * wav; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  /* kase dilimleri: koyu-açık sıralı, aralarda ince açık çıta */
  const ribTex = () => canvasTex(2048, 64, (g, w, h) => {
    const n = 23, cw = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * cw, gr = g.createLinearGradient(x, 0, x + cw, 0), c = i % 2 ? ["#4a2210", "#6b3517", "#4a2210"] : ["#7a4520", "#a3642f", "#7a4520"];
      gr.addColorStop(0, c[0]); gr.addColorStop(0.5, c[1]); gr.addColorStop(1, c[2]); g.fillStyle = gr; g.fillRect(x, 0, cw + 1, h);
      g.globalAlpha = 0.18; g.fillStyle = "#000"; for (let k = 0; k < 6; k++) g.fillRect(x + Math.random() * cw, 0, 1, h); g.globalAlpha = 1;
      g.fillStyle = "#e9d6ae"; g.fillRect(x, 0, 3, h);
    }
  });
  /* kafes deseni: iç içe geçmiş halkalar ve sekiz köşeli yıldız (fotoğraflardaki gibi oyma) */
  const roseTex = () => canvasTex(512, 512, (g, w) => {
    const c = w / 2, R = w / 2;
    g.fillStyle = "#0b0604"; g.fillRect(0, 0, w, w);
    g.strokeStyle = "#c8a067"; g.lineCap = "round";
    g.lineWidth = 7; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.beginPath(); g.arc(c + Math.cos(a) * R * 0.42, c + Math.sin(a) * R * 0.42, R * 0.36, 0, Math.PI * 2); g.stroke(); }
    g.lineWidth = 6; [0, Math.PI / 4].forEach(o => { g.beginPath(); for (let k = 0; k < 4; k++) { const a = o + k * Math.PI / 2; const x = c + Math.cos(a) * R * 0.3, y = c + Math.sin(a) * R * 0.3; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); });
    g.lineWidth = 5; g.beginPath(); g.arc(c, c, R * 0.12, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 14; g.strokeStyle = "#5a3418"; g.beginPath(); g.arc(c, c, R * 0.93, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4; g.strokeStyle = "#e6cf9e"; g.setLineDash([6, 7]); g.beginPath(); g.arc(c, c, R * 0.93, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#000"; g.globalCompositeOperation = "destination-in"; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill();
  });
  /* armut biçimi: gövde sapa doğru daralır, en geniş yer kuyruğa yakındır */
  const pearF = x => 1 - 0.5 * Math.pow(Math.max(0, x + 0.3), 1.2);
  const pear = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = pearF(p.getX(i)); p.setY(i, p.getY(i) * f); if (!g.userData.flat) p.setZ(i, p.getZ(i) * (0.85 + 0.15 * f)); } p.needsUpdate = true; g.computeVertexNormals(); return g; };
  const P = (c, extra = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.5, metalness: 0 }, extra));
  function cyl(a, b, r1, r2, mat, seg = 8) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = new T.Mesh(new T.CylinderGeometry(r2, r1, L, seg), mat);
    m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
  }
  const UDB = { BL: 24, BW: 18.5, BD: 16 }; UDB.bx = -S / 3 - UDB.BL + 0.5;
  function buildUd() {
    const g = new T.Group(), { BL, BW, BD, bx } = UDB;
    const rx = m => { m.receiveShadow = true; return m; };
    /* kase: dilimli, cilalı */
    const bowlG = new T.SphereGeometry(1, 128, 48, Math.PI, Math.PI); bowlG.rotateZ(-Math.PI / 2); pear(bowlG);
    const bowl = rx(new T.Mesh(bowlG, P(0xffffff, { map: ribTex(), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18, side: T.DoubleSide })));
    bowl.scale.set(BL, BW, BD); bowl.position.x = bx; g.add(bowl);
    /* göğüs (ladin): ince damarlı, hafif cilalı */
    const faceG = new T.CircleGeometry(1, 128); faceG.userData.flat = true; pear(faceG);
    const face = rx(new T.Mesh(faceG, P(0xffffff, { map: grain("#d4a160", "#7d4f22", 280, 1.5), roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35 })));
    face.scale.set(BL, BW, 1); face.position.set(bx, 0, 0.02); g.add(face);
    /* kenar şeritleri: koyu bağlama + ince açık fileto */
    [[0.982, 1.0, 0x2a140a, 0.04], [0.972, 0.978, 0xe8d3a6, 0.045], [0.962, 0.968, 0x2a140a, 0.045]].forEach(([r0, r1, c, z]) => {
      const rg = new T.RingGeometry(r0, r1, 128); rg.userData.flat = true; pear(rg);
      const m = new T.Mesh(rg, P(c, { roughness: 0.4, clearcoat: 0.6 })); m.scale.set(BL, BW, 1); m.position.set(bx, 0, z); g.add(m);
    });
    /* mızraplık: koyu gül ağacı, damla biçimli */
    const pgS = new T.Shape(); pgS.moveTo(-38.6, 0); pgS.bezierCurveTo(-39, 4.4, -54, 5.2, -56.5, 1.2); pgS.lineTo(-56.5, -1.2); pgS.bezierCurveTo(-54, -5.2, -39, -4.4, -38.6, 0);
    const pgT = grain("#3a1f10", "#0d0604", 180, 3); pgT.repeat.set(0.05, 0.1); pgT.wrapS = pgT.wrapT = T.RepeatWrapping;
    const pg = rx(new T.Mesh(new T.ShapeGeometry(pgS, 24), P(0xffffff, { map: pgT, roughness: 0.35, clearcoat: 0.8 }))); pg.position.z = 0.05; g.add(pg);
    /* kafesler: desenli oyma + kemik halka */
    const rose = (x, y, r) => {
      const m = new T.Mesh(new T.CircleGeometry(r, 64), P(0xffffff, { map: roseTex(), roughness: 0.6 })); m.position.set(x, y, 0.06); g.add(m);
      const ring = new T.Mesh(new T.RingGeometry(r, r + 0.38, 64), P(0x4a2a14, { roughness: 0.4, clearcoat: 0.6 })); ring.position.set(x, y, 0.065); g.add(ring);
      const ring2 = new T.Mesh(new T.RingGeometry(r + 0.38, r + 0.5, 64), P(0xe8d3a6, { roughness: 0.4 })); ring2.position.set(x, y, 0.065); g.add(ring2);
    };
    rose(-34.5, 0, 3.2); rose(-46.5, 6.6, 1.7); rose(-46.5, -6.6, 1.7);
    /* klavye: abanoz, gövdeye uzanır */
    const sh = new T.Shape(); sh.moveTo(0.3, 2.65); sh.lineTo(-29.5, 4.1); sh.quadraticCurveTo(-31.2, 0, -29.5, -4.1); sh.lineTo(0.3, -2.65); sh.closePath();
    const ebT = grain("#1c130d", "#000000", 200, 1); ebT.wrapS = ebT.wrapT = T.RepeatWrapping; ebT.repeat.set(0.035, 0.12);
    const fb = rx(new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }), P(0xffffff, { map: ebT, roughness: 0.3, clearcoat: 0.5 }))); g.add(fb);
    /* sap sırtı: koyu ceviz, damarlı */
    const nb = new T.CylinderGeometry(1, 1, 1, 36, 1, false, Math.PI / 2, Math.PI); nb.rotateZ(Math.PI / 2);
    const nkT = grain("#5a2e14", "#2a1208", 160, 2);
    const neck = new T.Mesh(nb, P(0xffffff, { map: nkT, roughness: 0.35, clearcoat: 0.8 })); neck.scale.set(S / 3 + 1, 2.8, 2.9); neck.position.x = -S / 6 + 0.3; g.add(neck);
    /* eşik ve köprü (kemik/abanoz), tel düğümleri */
    const nut = new T.Mesh(new T.BoxGeometry(0.7, 5.6, 1.0), P(0xf0e4c8, { roughness: 0.35 })); nut.position.set(0.35, 0, 0.6); g.add(nut);
    const brS = new T.Shape(); brS.moveTo(-0.65, -5.6); brS.lineTo(0.65, -5.2); brS.lineTo(0.65, 5.2); brS.lineTo(-0.65, 5.6); brS.closePath();
    const br = new T.Mesh(new T.ExtrudeGeometry(brS, { depth: 0.75, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2 }), P(0x1d120b, { roughness: 0.35, clearcoat: 0.6 }));
    br.position.set(-S - 0.4, 0, 0.05); br.castShadow = true; g.add(br);
    for (let i = 0; i < 6; i++) (i === 0 ? [0] : [-0.22, 0.22]).forEach(o => { const k = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), P(0xf3ebda)); k.position.set(-S - 0.95, SY(i, -S) + o * 1.4, 0.9); g.add(k); });
    /* burguluk: geriye kırılır; burgular abanoz, başları yassı */
    const pb = new T.Group(); pb.position.set(0.7, 0, 0.3); pb.rotation.y = 0.95; g.add(pb);
    const pbS = new T.Shape(); pbS.moveTo(0, -2.3); pbS.lineTo(17, -1.6); pbS.quadraticCurveTo(18.6, 0, 17, 1.6); pbS.lineTo(0, 2.3); pbS.closePath();
    const box = new T.Mesh(new T.ExtrudeGeometry(pbS, { depth: 2.0, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 2 }), P(0xffffff, { map: nkT, roughness: 0.35, clearcoat: 0.8 }));
    box.position.z = -1.9; pb.add(box);
    const ebony = P(0x15100c, { roughness: 0.3, clearcoat: 0.6 }), bone = P(0xefe4cc, { roughness: 0.4 });
    for (let k = 0; k < 11; k++) {
      const side = k % 2 ? 1 : -1, px = 2 + k * 1.4;
      pb.add(cyl([px, side * 1.6, -0.9], [px, side * 5.6, -0.9], 0.3, 0.38, ebony, 10));
      const hd = new T.Mesh(new T.SphereGeometry(1, 16, 12), ebony); hd.position.set(px, side * 6.3, -0.9); hd.scale.set(0.5, 0.9, 1.05); pb.add(hd);
      const dot = new T.Mesh(new T.SphereGeometry(0.2, 8, 6), bone); dot.position.set(px, side * 6.3, 0.1); pb.add(dot);
    }
    /* teller: 6. tel tek, diğerleri çift; pes teller sarmalı (metal), tizler naylon */
    courseMats = []; courseMesh = []; vib = [];
    for (let i = 0; i < 6; i++) {
      courseMesh.push([]); vib.push(0);
      const mat = M(i < 3 ? 0xcfc6b6 : 0xf3ebda, 0.3, { metalness: i < 3 ? 0.6 : 0.1, emissive: 0x000000 });
      courseMats.push(mat);
      (i === 0 ? [0] : [-0.22, 0.22]).forEach(o => { const m = cyl([0.35, SY(i, 0) + o * 0.8, SZ(0)], [-S - 0.4, SY(i, -S) + o * 1.4, SZ(-S)], i < 3 ? 0.075 : 0.055, i < 3 ? 0.075 : 0.055, mat, 6);
        m.castShadow = true; courseMesh[i].push(m); g.add(m); });
    }
    return g;
  }

  /* ---------- sol el (manken eli) ---------- */
  const FL = [[4.6, 2.9, 2.2], [5.0, 3.1, 2.3], [4.7, 3.0, 2.2], [3.8, 2.4, 1.9]];   /* işaret, orta, yüzük, serçe: boğum boyları */
  const FX = [0.4, -1.75, -3.8, -5.6];                                                  /* parmak köklerinin x'i (ele göre) */
  const FW = [0.74, 0.77, 0.72, 0.62];
  const K0 = { y: -4.0, z: -0.3 };                                                        /* parmak kökleri: sapın alt kenarının yanında */
  const BEND = [1, 1, 0.85];
  function fk2(n, a, b) {
    const L = FL[n]; let y = 0, z = 0, al = a; const pts = [];
    for (let j = 0; j < 3; j++) { if (j) al -= b * BEND[j]; y += L[j] * Math.cos(al); z += L[j] * Math.sin(al); pts.push([y, z, al]); }
    return pts;
  }
  /* parmak ucunu (ty, tz) noktasına götüren açılar; eklemler telin üstünde kalsın, uç tele yukarıdan insin */
  function solve(n, ty, tz, press) {
    let best = null;
    for (let a = -0.3; a <= 1.6; a += 0.025) for (let b = 0; b <= 1.75; b += 0.025) {
      const p = fk2(n, a, b), [y, z, al] = p[2];
      let e = 12 * ((y - ty) ** 2 + (z - tz) ** 2);
      e += 0.6 * Math.max(0, tz + (press ? 1.6 : 1.2) - p[0][1]) ** 2 + 0.6 * Math.max(0, tz + (press ? 1.0 : 0.6) - p[1][1]) ** 2;
      e += 0.08 * (al + (press ? 1.15 : 0.7)) ** 2;
      if (!best || e < best.e) best = { a, b, e };
    }
    return [best.a, best.b];
  }
  const relaxed = (n, x) => solve(n, SY(2.6 - n * 0.3, x) - 0.6 - K0.y, SZ(x) + 2.6 - K0.z, false);
  function buildHand() {
    const g = new T.Group();
    const skin = M(0xdcb488, 0.55), jm = M(0xc79d70, 0.6);
    fingers = FL.map((Ls, n) => {
      const root = new T.Group(); root.position.set(FX[n], K0.y - (n === 3 ? 0.5 : n === 2 ? 0.15 : 0), K0.z); g.add(root);
      let parent = root; const joints = [];
      Ls.forEach((L, j) => {
        const jg = new T.Group(); parent.add(jg); joints.push(jg);
        const r = FW[n] * (1 - j * 0.09);
        const cap = new T.Mesh(new T.CapsuleGeometry(r, Math.max(0.1, L - 2 * r * 0.9), 6, 14), skin); cap.position.y = L / 2; jg.add(cap);
        const ball = new T.Mesh(new T.SphereGeometry(r * 1.06, 14, 10), jm); jg.add(ball);
        const nx = new T.Group(); nx.position.y = L; jg.add(nx); parent = nx;
      });
      return { root, joints };
    });
    /* avuç, başparmak (sapın arkasında), bilek ve kol */
    const palm = new T.Mesh(new T.SphereGeometry(1, 28, 18), skin); palm.scale.set(4.3, 3.6, 1.6); palm.position.set(-2.4, -6.6, -2.4); palm.rotation.x = 0.75; g.add(palm);
    const th = new T.Group(); th.position.set(1.4, -5.6, -2.6); g.add(th);
    const tp = [[0, 0, 0], [0.2, 3.0, -1.6], [0.1, 5.4, -2.0]];
    th.add(cyl(tp[0], tp[1], 0.95, 0.85, skin, 14)); th.add(cyl(tp[1], tp[2], 0.85, 0.75, skin, 14));
    tp.forEach((p, j) => { const b = new T.Mesh(new T.SphereGeometry(j === 2 ? 0.75 : 0.95, 14, 10), j === 2 ? skin : jm); b.position.set(...p); th.add(b); });
    g.add(cyl([-2.2, -10.2, -4.4], [1.5, -24, -13], 2.0, 2.5, skin, 20));
    const wr = new T.Mesh(new T.SphereGeometry(2.05, 20, 14), jm); wr.position.set(-2.2, -10.2, -4.4); g.add(wr);
    return g;
  }
  function pose(st) {
    hand.position.x = st.hx;
    fingers.forEach((f, n) => { const [a, b] = st.f[n]; f.joints[0].rotation.x = a; f.joints[1].rotation.x = -b * BEND[1]; f.joints[2].rotation.x = -b * BEND[2]; });
  }

  /* ---------- sağ el ve mızrap ---------- */
  const PX = -54, AMP = 0.95;                      /* mızrabın tellere vurduğu yer (mızraplık üstü), vuruş genişliği */
  const ELBOW = [-80, 18, -6];                         /* dirsek: kasenin üst kenarının arkasında, köprü tarafında */
  const WR = [-2.2, 8.9, 5.9];                         /* bilek (mızrap ucuna göre) */
  /* el sırtı izleyiciye dönük, parmaklar gevşek kıvrık; mızrap başparmakla işaret parmağı arasında,
     ucu tele iner, kuyruğu serçe parmak tarafından köprüye doğru çıkar. Başlangıç noktası: mızrap ucu. */
  function strip(a, b, w, t, mat) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = new T.Mesh(new T.BoxGeometry(w, L, t), mat);
    m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
  }
  function buildRight() {
    const skin = M(0xdcb488, 0.55), jm = M(0xc79d70, 0.6), mzm = M(0x2e1a0e, 0.3);
    const g = new T.Group();
    const ball = (p, r, m = jm) => { const b = new T.Mesh(new T.SphereGeometry(r, 14, 10), m); b.position.set(...p); g.add(b); };
    /* mızrap: ince, esnek şerit; kuyruğu kıvrık */
    g.add(strip([0, 0, 0], [-6.4, 1.6, 4.4], 0.8, 0.1, mzm));
    g.add(strip([-6.4, 1.6, 4.4], [-8.6, 0.6, 4.6], 0.8, 0.1, mzm));
    g.add(strip([-8.6, 0.6, 4.6], [-9.2, -0.6, 3.9], 0.8, 0.1, mzm));
    /* parmaklar: kök, orta, uç boğum ve parmak ucu */
    const F = [
      [[-0.4, 4.3, 4.7], [-0.5, 2.0, 3.8], [-0.3, 0.8, 2.5], [0.1, 0.5, 1.3]],     /* işaret: mızrabın üstünde */
      [[-2.2, 4.4, 4.8], [-2.4, 2.1, 3.5], [-2.2, 1.4, 2.0], [-2.0, 2.4, 1.3]],    /* orta, yüzük, serçe: kıvrık */
      [[-3.9, 4.3, 4.6], [-4.1, 2.2, 3.4], [-3.9, 1.6, 2.0], [-3.7, 2.6, 1.4]],
      [[-5.4, 4.1, 4.3], [-5.6, 2.5, 3.3], [-5.4, 2.1, 2.2], [-5.2, 2.8, 1.7]]];
    const RR = [0.74, 0.77, 0.72, 0.62];
    F.forEach((p, n) => {
      for (let j = 0; j < 3; j++) { g.add(cyl(p[j], p[j + 1], RR[n] * (1 - j * 0.08), RR[n] * (1 - (j + 1) * 0.08), skin, 12)); ball(p[j], RR[n] * (1 - j * 0.08) * 1.06); }
      ball(p[3], RR[n] * 0.74, skin);
    });
    /* başparmak: mızrabı işaret parmağına bastırır */
    const TH = [[1.0, 7.4, 4.6], [2.0, 4.4, 3.3], [1.4, 2.0, 2.0], [0.7, 0.9, 1.1]];
    for (let j = 0; j < 3; j++) { g.add(cyl(TH[j], TH[j + 1], 1.0 - j * 0.1, 0.9 - j * 0.1, skin, 12)); ball(TH[j], 1.02 - j * 0.1); }
    ball(TH[3], 0.72, skin);
    /* el sırtı ve bilek */
    const palm = new T.Mesh(new T.SphereGeometry(1, 26, 18), skin); palm.scale.set(3.7, 2.7, 1.35); palm.position.set(-2.5, 6.4, 5.3); palm.rotation.x = 0.55; g.add(palm);
    ball(WR, 1.95);
    /* ön kol: dirsekten bileğe; bilek hareket ettikçe her karede yeniden yerleştirilir */
    const arm = new T.Mesh(new T.CylinderGeometry(2.1, 2.9, 1, 20), skin);
    const elbow = new T.Mesh(new T.SphereGeometry(3.0, 18, 14), skin); elbow.position.set(...ELBOW);
    return { g, arm, elbow };
  }
  const _w = () => new T.Vector3();
  function rhPlace(dt) {
    const now = performance.now() / 1000;
    let off, lift;
    const RS = rhs.ris;                                                 /* riş: kısa, hızlı aşağı-yukarı vuruşlar */
    if (RS) {
      if (now >= RS.t0 + RS.until) rhs.ris = null;
      else { const k = Math.floor((now - RS.t0) / RS.step);
        if (k > RS.k) { RS.k = k; rhs.dir = -rhs.dir; rhs.st = RS.t0 + k * RS.step; rhs.len = RS.step; rhs.from = rhs.off; rhs.to = -rhs.dir * AMP * 0.55; if (active >= 0) vib[active] = { t0: now }; } }
    }
    if (rhs.st && now < rhs.st + rhs.len) {
      const p = Math.max(0, (now - rhs.st) / rhs.len), e = p * p * (3 - 2 * p);
      off = rhs.from + (rhs.to - rhs.from) * e; lift = 0;               /* vuruş: tele değerek geçer */
      rhs.off = off;
    } else {
      const k = 1 - Math.exp(-dt / 0.09);
      rhs.off += (rhs.home - rhs.off) * k; off = rhs.off;             /* sonraki vuruşun başına hazırlan */
      lift = Math.min(0.7, Math.abs(off - rhs.home) * 0.6 + 0.35);
    }
    rhs.y += (rhs.ty - rhs.y) * (1 - Math.exp(-dt / 0.06));
    rh.g.position.set(PX, rhs.y + off, SZ(PX) + 0.05 + lift);
    /* bilek hareketi: el, mızrap ucunun çevresinde hafifçe döner (vuruş bilekten gelir) */
    rh.g.rotation.set(-off * 0.07, 0, -off * 0.03);
    const W = new T.Vector3(...(rh.wr || WR)).applyEuler(rh.g.rotation).add(rh.g.position), E = new T.Vector3(...ELBOW), d = W.clone().sub(E), L = d.length(), dn = d.clone().normalize();
    const put = (m, a, len) => { m.position.copy(a).addScaledVector(dn, len / 2); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dn); };
    if (rh.hd) {                                  /* kol yeni: dirsekten bileğin 1,3 cm ötesine (eklem yerini örter) */
      const W2 = W.clone().addScaledVector(new T.Vector3(...rh.hd).applyEuler(rh.g.rotation), 2.0), d2 = W2.clone().sub(E), L2 = d2.length();
      put(rh.arm, E, L2); rh.arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d2.normalize());
      rh.arm.children[0].scale.set(1, 1, 1 / L2);
    }
    else { rh.arm.position.copy(E).addScaledVector(d, 0.5); rh.arm.scale.set(1, L, 1); rh.arm.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dn); }
  }

  /* ---------- gerçekçi eller: WebXR "generic-hand" modelleri (MIT, Amazon) ----------
     Model metre cinsindendir; 100 ile büyütülür. Eklemler iskelette düz durur (iç içe değil): her eklemin yerini ve
     yönünü burada hesaplayıp yerleştiririz. Eklemin yerel -Z ekseni parmak boyunca, +Y ekseni elin sırtına bakar;
     yerel X ekseni etrafında eksi yönde dönmek parmağı avuca doğru büker. */
  let REAL = false, LH = null, RHM = null;
  const FN = ["index", "middle", "ring", "pinky"];
  const CH = n => n === "thumb" ? ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"]
    : ["metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip"].map(x => n + "-finger-" + x);
  const loadScript = src => new Promise(r => { const e = document.createElement("script"); e.src = src; e.onload = () => r(true); e.onerror = () => r(false); document.head.appendChild(e); });
  async function loadHands() {
    if (!T.GLTFLoader && !(await loadScript("gltf-loader.js"))) return null;
    if (!window.UD_HANDS && !(await loadScript("hands.js"))) return null;
    const bin = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
    const parse = b64 => new Promise(r => { try { new T.GLTFLoader().parse(bin(b64), "", g => r(g), () => r(null)); } catch (e) { r(null); } });
    const [L, Rr] = await Promise.all([parse(window.UD_HANDS.left), parse(window.UD_HANDS.right)]);
    return L && Rr ? { L, R: Rr } : null;
  }
  const skinMat = () => new T.MeshPhysicalMaterial({ color: 0xd9a07c, roughness: 0.55, metalness: 0, sheen: 0.4, sheenColor: new T.Color(0xff9e80), sheenRoughness: 0.6 });
  /* el kurulumu: F parmak yönü, D el sırtı yönü (ud koordinatlarında); kökün başlangıç noktası bilektir */
  function makeHand(g, F, D, roll = 0) {
    const root = new T.Group(), inner = g.scene; root.add(inner);
    const bones = {}; let mesh = null;
    inner.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) mesh = o; });
    mesh.material = skinMat(); mesh.frustumCulled = false;
    const rest = {}; Object.entries(bones).forEach(([n, b]) => rest[n] = { p: b.position.clone(), q: b.quaternion.clone() });
    const basis = (f, d) => { f = f.clone().normalize(); d = d.clone().sub(f.clone().multiplyScalar(f.dot(d))).normalize(); const l = new T.Vector3().crossVectors(f, d);
      return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f, d, l)); };
    const W = rest.wrist, fm = rest["middle-finger-phalanx-proximal"].p.clone().sub(W.p), dm = new T.Vector3(0, 1, 0).applyQuaternion(W.q);
    const Fv = new T.Vector3(...F).normalize(), Dv = new T.Vector3(...D).applyAxisAngle(Fv, roll);
    inner.quaternion.copy(basis(Fv, Dv).multiply(basis(fm, dm).invert()));
    inner.scale.setScalar(100);
    inner.position.copy(W.p.clone().multiplyScalar(100).applyQuaternion(inner.quaternion)).multiplyScalar(-1);
    inner.updateMatrix();
    const toRoot = p => p.clone().applyMatrix4(inner.matrix);            /* model noktası → kök (bilek) koordinatı */
    return { root, inner, bones, rest, toRoot };
  }
  /* parmak zinciri: ang = bükülme açıları (eklem başına, artı = avuca doğru); bones verilirse kemikler de yerleştirilir */
  function chainFK(h, name, ang, apply) {
    const J = CH(name), rot = name === "thumb" ? [0, 1, 2] : [1, 2, 3];
    const P = [], Q = []; let acc = new T.Quaternion();
    J.forEach((j, k) => {
      const r = h.rest[j];
      if (k === 0) P.push(r.p.clone());
      else P.push(P[k - 1].clone().add(r.p.clone().sub(h.rest[J[k - 1]].p).applyQuaternion(acc)));
      const ri = rot.indexOf(k);
      if (k === 0 && ang[3]) { const ay = new T.Vector3(0, 1, 0).applyQuaternion(r.q); acc = acc.clone().multiply(new T.Quaternion().setFromAxisAngle(ay, ang[3])); }
      if (ri >= 0) { const ax = new T.Vector3(1, 0, 0).applyQuaternion(r.q); acc = acc.clone().multiply(new T.Quaternion().setFromAxisAngle(ax, -ang[ri])); }
      Q.push(acc.clone().multiply(r.q));
    });
    if (apply) J.forEach((j, k) => { h.bones[j].position.copy(P[k]); h.bones[j].quaternion.copy(Q[k]); });
    return P;
  }
  /* sol el: sap altında; parmaklar yukarı (teller boyunca değil, tellere dik), el sırtı izleyiciye bakar */
  const LREL = [[0.35, 0.65], [0.4, 0.7], [0.45, 0.7], [0.5, 0.65]];   /* boştaki parmaklar: hafif kıvrık, tellerin üstünde */
  const LK = { y: -4.7, z: 0.5 }, LROLL = 0.33;   /* orta parmak kökünün (MCP) yeri */
  /* elin tellere dik kayması: 1. tele basarken el aşağı iner, 4-5-6. tellere giderken yukarı çıkar (i = 0 → 6. tel) */
  const HY = window.__HY || [1.3, 1.0, 0.5, -0.3, -1.1, -2.0];
  let LY0 = 0, LZ0 = 0;
  const HZK = window.__HZK != null ? window.__HZK : 1.6, hzOf = hy => HZK * Math.max(0, hy);   /* yukarı çıkan el sapın kenarına girmesin: biraz öne gelir */
  function buildRealLeft(g) {
    const h = makeHand(g, [0, 0.5, 0.87], [0, -0.87, 0.5], window.__ROLL != null ? window.__ROLL : LROLL);
    const mcp = h.toRoot(h.rest["middle-finger-phalanx-proximal"].p);
    h.root.position.set(0, LK.y - mcp.y, LK.z - mcp.z); LY0 = h.root.position.y; LZ0 = h.root.position.z;
    h.thumb = thumbFor(h, 0);
    chainFK(h, "thumb", h.thumb, true);
    /* ön kol ve kol yeni */
    const cloth = M(0x2c2925, 0.9);
    const w = h.root.position, hd = h.toRoot(h.rest["middle-finger-phalanx-proximal"].p).normalize();
    const c0 = w.clone().addScaledVector(hd, 1.3), e = new T.Vector3(w.x + 6, w.y - 24, w.z - 13);
    h.arm = new T.Group();
    h.arm.add(cyl(c0.toArray(), e.toArray(), 2.75, 3.5, cloth, 24));
    const cuff = new T.Mesh(new T.TorusGeometry(2.7, 0.28, 10, 28), cloth);
    cuff.position.copy(c0); cuff.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), e.clone().sub(c0).normalize()); h.arm.add(cuff);
    return h;
  }
  const tipRig = (h, P) => h.toRoot(P).add(h.root.position);
  /* başparmak: sapın sırtının arkasında; ucu eşiğin (x = 0) en az 3 cm gerisinde, hiçbir boğumu burguluğa taşmaz */
  const TCACHE = new Map();
  function thumbBin(h, key) {
    if (TCACHE.has(key)) return TCACHE.get(key);
    const hx = key / 2, sh = hx - h.root.position.x, tx = Math.min(hx + 5, -3.5);
    let tb = null;
    for (let c = -0.8; c <= 0.81; c += 0.2) for (let a = -0.6; a <= 0.8; a += 0.1) for (let b = -0.9; b <= 1.0; b += 0.1) {
      const pts = chainFK(h, "thumb", [a, b, b * 0.8, c]).map(pm => { const q = h.toRoot(pm).add(h.root.position); q.x += sh; return q; });
      const tip = pts[3];
      let e = (tip.y - 0.4) ** 2 + 1.5 * (tip.z + 4.3) ** 2 + 0.3 * (tip.x - tx) ** 2;
      for (let k = 1; k < pts.length; k++) for (let t = 0; t <= 1; t += 0.25) {          /* boğumlar ve aralarındaki noktalar */
        const q = pts[k - 1].clone().lerp(pts[k], t);
        const d = inside(q, false) + inPegbox(q) + (Math.abs(q.y) < 3.6 && q.z < 0 ? Math.max(0, q.z + 3.4 + 0.5 * Math.max(0, 3.2 - Math.abs(q.y))) * 0.5 : 0);
        e += 40 * d * d;
        if (q.x > -1.5) e += 12 * (q.x + 1.5) ** 2;
      }
      if (!tb || e < tb.e) tb = { a, b, c, e };
    }
    const r = [tb.a, tb.b, tb.b * 0.8, tb.c]; TCACHE.set(key, r); return r;
  }
  function thumbFor(h, hx) {           /* 0,5 cm'lik adımlar arasında yumuşak geçiş */
    const k = hx * 2, k0 = Math.floor(k), t = k - k0, A = thumbBin(h, k0), B = thumbBin(h, k0 + 1);
    return A.map((v, i) => v + (B[i] - v) * t);
  }
  /* finger n'in ucunu T noktasına götür: el sap boyunca kayar (hx), parmak bükülür (a, b) */
  /* p noktası udun içine ne kadar girmiş (cm); 0 = dışarıda */
  function inside(p, strings) {
    const x = p.x, y = Math.abs(p.y);
    if (x > 1 || x < -S - 2) return 0;
    let top, hw;
    if (x > -S / 3) { hw = 2.65 + 1.45 * (-x / 29.5) + 0.3; top = 0.65; }                       /* sap ve klavye */
    else { const u = (x - UDB.bx) / UDB.BL; if (Math.abs(u) >= 1) return 0; hw = UDB.BW * Math.sqrt(1 - u * u) * pearF(u); top = x > -29.5 && y < 4.4 ? 0.65 : 0.1; }
    if (y > hw) return 0;
    if (strings && y < Math.abs(SY(0, x)) + 0.4) top = Math.max(top, SZ(x) + 0.35);              /* tellerin bulunduğu şerit */
    const back = x > -S / 3 ? -2.9 * Math.sqrt(Math.max(0, 1 - (y / hw) ** 2)) : -UDB.BD;
    return p.z < top && p.z > back - 0.5 ? top - p.z : 0;
  }
  /* burguluk ve burgular: eşikten sonra geriye kırılan kutu */
  const PBA = 0.95, PBc = Math.cos(PBA), PBs = Math.sin(PBA);
  function inPegbox(p) {
    const rx = p.x - 0.7, rz = p.z - 0.3, along = rx * PBc - rz * PBs, perp = rx * PBs + rz * PBc, y = Math.abs(p.y);
    if (along < -0.6 || along > 19) return 0;
    if (y < 2.7 && perp > -2.5 && perp < 0.5) return Math.min(perp + 2.5, 0.5 - perp, 2.7 - y) + 0.3;
    if (y < 7.2 && perp > -1.8 && perp < 0.2 && along > 1 && along < 17) return 0.4;
    return 0;
  }
  /* bir parmağın boğumları ve aralarındaki noktalar için toplam batma */
  function collide(h, Pm, hxShift, pressing) {
    let pen = 0; const pts = [];
    for (let k = 1; k < Pm.length; k++) for (let t = 0; t < 1; t += 0.34) pts.push(Pm[k - 1].clone().lerp(Pm[k], t));
    pts.push(Pm[Pm.length - 1]);
    pts.forEach((pm, i) => { const p = tipRig(h, pm); p.x += hxShift; const last = i >= pts.length - 2; pen += inside(p, !(pressing && last)) ** 2; });
    return pen;
  }
  const SCACHE = new Map();
  function solveReal(n, Tg, fixHx, hy = 0) {
    const key = n + "|" + Tg.x.toFixed(1) + "|" + Tg.y.toFixed(1) + "|" + Tg.z.toFixed(1) + "|" + (fixHx != null ? fixHx.toFixed(1) : "-") + "|" + hy.toFixed(2);
    const c = SCACHE.get(key); if (c) return c;
    const y0 = LH.root.position.y, z0 = LH.root.position.z; LH.root.position.y = LY0 + hy; LH.root.position.z = LZ0 + hzOf(hy);
    const r = solveRealRaw(n, Tg, fixHx); LH.root.position.y = y0; LH.root.position.z = z0;
    if (SCACHE.size > 3000) SCACHE.clear();
    SCACHE.set(key, r); return r;
  }
  function solveRealRaw(n, Tg, fixHx) {
    const h = LH; let hx = fixHx != null ? fixHx : h.root.position.x, best = null;
    for (let it = 0; it < (fixHx != null ? 1 : 3); it++) {
      best = null;
      for (let a = 0; a <= 1.7; a += 0.05) for (let b = 0; b <= 1.9; b += 0.05) {
        const P = chainFK(h, FN[n], [a, b, 0.75 * b]), tp = tipRig(h, P[4]); tp.x += hx - h.root.position.x;
        const pip = tipRig(h, P[2]), dip = tipRig(h, P[3]);
        let e = 10 * ((tp.y - Tg.y) ** 2 + (tp.z - Tg.z) ** 2);
        e += 0.8 * Math.max(0, Tg.z + 1.4 - pip.z) ** 2 + 0.8 * Math.max(0, Tg.z + 0.8 - dip.z) ** 2 + 0.02 * a;
        if (e < (best ? best.e : 1e9)) e += 40 * collide(h, P, hx - h.root.position.x, Tg.z < SZ(Tg.x) + 1);
        if (!best || e < best.e) best = { a, b, e, tx: tp.x };
      }
      if (fixHx != null) break;
      hx += Tg.x - best.tx;
    }
    return { hx, ang: [best.a, best.b], ex: Math.abs(Tg.x - best.tx) };
  }
  /* boştaki parmak: tellerin ~1,8 cm üstünde, hafif kıvrık bekler */
  const hoverAng = (m, hx, hy = 0) => { const x = hx - 6; return solveReal(m, new T.Vector3(x, 0.9 - m * 0.55 + hy * 0.8, SZ(x) + 1.8), hx, hy).ang; };
  function poseReal(st) {
    LH.root.position.x = st.hx; LH.root.position.y = LY0 + (st.hy || 0); LH.root.position.z = LZ0 + hzOf(st.hy || 0);
    LH.thumb = thumbFor(LH, st.hx); chainFK(LH, "thumb", LH.thumb, true);
    FN.forEach((f, n) => { const [a, b] = st.f[n]; chainFK(LH, f, [a, b, 0.75 * b], true); });
    if (LH.arm) { LH.arm.position.x = st.hx - LH.arm.userData.x0; LH.arm.position.y = st.hy || 0; LH.arm.position.z = hzOf(st.hy || 0); }
  }
  /* sağ el: mızrap tutuşu; el sırtı izleyiciye, parmaklar aşağı ve tellere doğru */
  function buildRealRight(g) {
    const h = makeHand(g, [0.25, -0.72, -0.62], [0.1, -0.55, 0.8]);
    chainFK(h, "index", [0.75, 1.05, 0.55], true);
    chainFK(h, "middle", [1.05, 1.35, 0.8], true);
    chainFK(h, "ring", [1.15, 1.35, 0.8], true);
    chainFK(h, "pinky", [1.2, 1.3, 0.8], true);
    const TP = chainFK(h, "thumb", [0.1, 0.35, 0.3], true);
    const IP = chainFK(h, "index", [0.75, 1.05, 0.55]);
    /* tutma noktası: başparmak ucu ile işaret parmağının uç boğumu arasında; mızrap oradan tele 1,6 cm çıkar */
    const pinch = h.toRoot(TP[3]).add(h.toRoot(IP[3])).multiplyScalar(0.5);
    const tipRel = pinch.clone().add(new T.Vector3(0.2, -0.5, -1.5));
    const g2 = new T.Group(); g2.add(h.root); h.root.position.copy(tipRel).multiplyScalar(-1);
    const mzm = M(0x2e1a0e, 0.3), side = h.toRoot(h.rest["pinky-finger-phalanx-proximal"].p).sub(h.toRoot(h.rest["index-finger-phalanx-proximal"].p)).normalize();
    const P0 = new T.Vector3(0, 0, 0), P1 = pinch.clone().sub(tipRel), P2 = P1.clone().addScaledVector(side, 6.5).add(new T.Vector3(0, 0.5, 0.6)), P3 = P2.clone().add(new T.Vector3(-1.2, -1.3, -0.4));
    g2.add(strip(P0.toArray(), P1.toArray(), 0.8, 0.1, mzm), strip(P1.toArray(), P2.toArray(), 0.8, 0.1, mzm), strip(P2.toArray(), P3.toArray(), 0.8, 0.1, mzm));
    const wr = h.root.position.clone();                                   /* bilek, mızrap ucuna göre */
    const cloth = M(0x2c2925, 0.9);
    const arm = new T.Mesh(new T.CylinderGeometry(3.05, 3.7, 1, 24), cloth);
    const cuff = new T.Mesh(new T.TorusGeometry(3.0, 0.3, 10, 28), cloth); arm.add(cuff); cuff.rotation.x = Math.PI / 2; cuff.position.y = 0.5;
    const elbow = new T.Mesh(new T.SphereGeometry(3.6, 18, 14), cloth); elbow.position.set(...ELBOW);
    const hd = h.toRoot(h.rest["middle-finger-phalanx-proximal"].p).normalize();       /* bilekten parmaklara doğru */
    return { g: g2, arm, elbow, wr: wr.toArray(), hd: hd.toArray(), hand: h };
  }

  /* ---------- sahne ---------- */
  function placeCam() {
    const { az, el, r, tx, ty, tz } = view;
    cam.position.set(tx + r * Math.sin(az) * Math.cos(el), ty + r * Math.sin(el), tz + r * Math.cos(az) * Math.cos(el));
    cam.lookAt(tx, ty, tz);
  }
  function size() {
    if (!host) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); cam.aspect = w / h; wake(300);
    view.r = Math.max(96 / cam.aspect, 34) / (2 * Math.tan(15 * Math.PI / 180)) * (view.zoom || 1);
    cam.updateProjectionMatrix(); placeCam();
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    const now = performance.now();
    if (now > busy) return;                          /* hareket yoksa çizme: işlemciyi yormaz */
    if (pre && now >= pre.at) { const p = pre; pre = 0; aim(p.u, p.keep); if (p.ca) { const up = upperPose(p.u, p.ca, tgt.f); if (up) tgt.f = up; } }
    if (orn && orn.seq.length) {                     /* çarpma / tril: üst parmak vurup kalkar */
      const el = (now - orn.t0) / 1000;
      while (orn.seq.length && orn.seq[0][0] <= el) tgt.f = orn.seq.shift()[1];
      if (!orn.seq.length) tgt.tau = orn.tau;
    }
    if (tgt) {
      const k = 1 - Math.exp(-dt / (tgt.tau || 0.055));
      cur.hx += (tgt.hx - cur.hx) * k; cur.hy = (cur.hy || 0) + ((tgt.hy || 0) - (cur.hy || 0)) * k;
      cur.f.forEach((p, n) => { p[0] += (tgt.f[n][0] - p[0]) * k; p[1] += (tgt.f[n][1] - p[1]) * k; });
      (REAL ? poseReal : pose)(cur);
      if (orn && orn.vib) {                          /* titreşim: el sap boyunca hafifçe sallanır */
        const e = (now - orn.t0) / 1000 - orn.vib.at, L = orn.vib.until - orn.vib.at;
        if (e > 0 && e < L) { const dx = 0.22 * Math.min(1, e / 0.15) * Math.min(1, (L - e) / 0.1) * Math.sin(2 * Math.PI * 5.6 * e);
          hand.position.x += dx; if (REAL && LH.arm) LH.arm.position.x += dx; }
      }
    }
    if (rh) rhPlace(dt);
    vib.forEach((a, i) => { if (!a) return; const t = now / 1000 - a.t0, amp = 0.09 * Math.exp(-t / 0.35);
      courseMesh[i].forEach((m, j) => { m.position.z = m.userData.z0 + amp * Math.sin(t * 190 + j); });
      courseMats[i].emissiveIntensity = (i === active ? 0.45 : 1) + 0.8 * Math.exp(-t / 0.2);
      if (amp < 0.004) { vib[i] = 0; courseMesh[i].forEach(m => m.position.z = m.userData.z0); courseMats[i].emissiveIntensity = i === active ? 0.45 : 1; } });
    R.render(scene, cam);
    if (tag && marker.visible) {
      const v = marker.getWorldPosition(new T.Vector3()); v.y += 1.2; v.project(cam);
      tag.style.transform = `translate(${(v.x + 1) / 2 * host.clientWidth}px, ${(1 - v.y) / 2 * host.clientHeight}px) translate(-50%, -130%)`;
      tag.style.opacity = 1;
    } else if (tag) tag.style.opacity = 0;
  }
  function mount(el, onReady) {
    if (host === el && R) { onReady && onReady(); return; }
    unmount(); host = el; ready = onReady;
    el.innerHTML = `<div class="u3-load">3B ud hazırlanıyor…</div>`;
    load(async ok => {
      if (host !== el) return;
      if (!ok) { el.innerHTML = `<div class="u3-load">3B görünüm açılamadı (three.min.js bulunamadı).</div>`; return; }
      T = window.THREE;
      el.innerHTML = `<div class="u3-load">3B ud ve eller hazırlanıyor…</div>`;
      const hands = await loadHands().catch(() => null);
      if (host !== el) return;
      try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); }
      catch (e) { el.innerHTML = `<div class="u3-load">Bu bilgisayarda 3B görünüm desteklenmiyor (WebGL yok). 2B sapı kullanın.</div>`; return; }
      R.setPixelRatio(Math.min(innerWidth < 720 ? 1.5 : 2, window.devicePixelRatio || 1)); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.08;
      R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
      scene = new T.Scene();
      cam = new T.PerspectiveCamera(30, 3, 1, 600);
      scene.add(new T.HemisphereLight(0xfff1dc, 0x2a1810, 1.0));
      const d1 = new T.DirectionalLight(0xfff4e6, 2.1); d1.position.set(-45, 45, 80); scene.add(d1);
      d1.target.position.set(-28, -4, 0); scene.add(d1.target);
      d1.castShadow = true; d1.shadow.mapSize.set(innerWidth < 720 ? 1024 : 2048, innerWidth < 720 ? 1024 : 2048); d1.shadow.bias = -0.0004; d1.shadow.normalBias = 0.03; d1.shadow.radius = 4;
      Object.assign(d1.shadow.camera, { left: -60, right: 60, top: 50, bottom: -50, near: 20, far: 220 });
      const d2 = new T.DirectionalLight(0xffd9a8, 0.9); d2.position.set(40, -30, 30); scene.add(d2);
      const rig = new T.Group(); rig.rotation.set(-0.2, 0.05, 0.13); scene.add(rig);
      rig.add(buildUd());
      REAL = !!hands;
      const casts = o => o.traverse(m => { if (m.isMesh) m.castShadow = true; });
      if (REAL) {
        LH = buildRealLeft(hands.L); hand = LH.root; rig.add(hand, LH.arm); LH.arm.userData.x0 = 0;
        rh = buildRealRight(hands.R); rig.add(rh.g, rh.arm, rh.elbow);
        [hand, LH.arm, rh.g, rh.arm].forEach(casts);
      } else {
        hand = buildHand(); rig.add(hand);
        rh = buildRight(); rig.add(rh.g, rh.arm, rh.elbow);
        [hand, rh.g, rh.arm].forEach(casts);
      }
      rhs = { y: SY(3, PX), ty: SY(3, PX), off: AMP, home: AMP, st: 0, len: 0.1, dir: 1, from: AMP, to: -AMP, ris: null };
      courseMesh.forEach(a => a.forEach(m => m.userData.z0 = m.position.z));
      marker = new T.Mesh(new T.SphereGeometry(0.42, 16, 12), M(0xffc24a, 0.3, { emissive: 0xc08a1e, emissiveIntensity: 1.2 })); marker.visible = false; rig.add(marker);
      ghost = new T.Mesh(new T.TorusGeometry(0.7, 0.08, 8, 24), M(0x2bb3a3, 0.4, { emissive: 0x2bb3a3, emissiveIntensity: 0.8 })); ghost.visible = false; rig.add(ghost);
      const x0 = xOf(9);
      if (REAL) { const s0 = solveReal(0, new T.Vector3(x0, SY(3, x0), SZ(x0) + 0.3)); cur = { hx: s0.hx, f: FN.map((_, m) => hoverAng(m, s0.hx)) }; }
      else cur = { hx: x0 - FX[0], f: FL.map((_, n) => relaxed(n, x0)) };
      tgt = { hx: cur.hx, f: cur.f.map(p => p.slice()) };
      (REAL ? poseReal : pose)(cur);
      el.innerHTML = ""; el.appendChild(R.domElement); R.domElement.className = "u3-cv";
      const hint = document.createElement("div"); hint.className = "u3-hint"; hint.textContent = "Sürükleyerek çevirin · tekerlekle yakınlaştırın · çift tık: ilk görünüm"; el.appendChild(hint);
      bindOrbit(R.domElement);
      ro = new ResizeObserver(size); ro.observe(el); size();
      last = 0; wake(1500); raf = requestAnimationFrame(frame);
      ready && ready();
    });
  }
  function bindOrbit(cv) {
    let drag = null;
    cv.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!drag) return; wake(300); view.az = drag.az - (e.clientX - drag.x) * 0.006; view.el = Math.max(-0.9, Math.min(1.2, drag.el + (e.clientY - drag.y) * 0.006)); placeCam(); };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    cv.onwheel = e => { e.preventDefault(); wake(300); view.zoom = Math.max(0.45, Math.min(1.8, (view.zoom || 1) * (e.deltaY > 0 ? 1.1 : 0.9))); size(); };
    cv.ondblclick = () => { wake(300); view.az = HOME.az; view.el = HOME.el; view.zoom = 1.0; size(); };
  }
  function unmount() {
    cancelAnimationFrame(raf); raf = 0;
    if (ro) { ro.disconnect(); ro = null; }
    if (R) { R.dispose(); R.forceContextLoss && R.forceContextLoss(); R = null; }
    if (host) host.innerHTML = "";
    host = null; tag = null; rh = null; pre = 0; active = -1; orn = null; lastU = null; LH = null; REAL = false; SCACHE.clear(); TCACHE.clear();
  }

  /* çalınan tel: kendi renginde, kalın ve parlak; diğerleri doğal renginde */
  function paint(i, on) {
    const m = courseMats[i];
    if (on) { m.color.set(TEL[i]); m.emissive.set(TEL[i]); m.emissiveIntensity = 0.45; m.metalness = 0; m.toneMapped = false; }
    else { m.color.setHex(BASE[i]); m.emissive.setHex(0x000000); m.emissiveIntensity = 1; m.metalness = i < 3 ? 0.6 : 0.1; m.toneMapped = true; }
    m.needsUpdate = true;
    courseMesh[i].forEach(ms => ms.scale.set(on ? 2.7 : 1, 1, on ? 2.7 : 1));
  }
  const wake = ms => { busy = Math.max(busy, performance.now() + ms); };
  /* sol eli u notasına götür; keep: önceki notanın parmağı basılı kalsın (legato) */
  const tgtOf = uu => { const xx = xOf(uu.d); return new T.Vector3(xx, SY(uu.c.i, xx), SZ(xx) + 0.3); };
  function aim(u, keep) {
    if (REAL) {
      const n = u.f > 0 ? Math.min(3, u.f - 1) : -1, kn = keep && keep.f > 0 ? Math.min(3, keep.f - 1) : -1;
      let pressN = null;
      if (n >= 0) { tgt.hy = HY[u.c.i]; const r = solveReal(n, tgtOf(u), null, tgt.hy); tgt.hx = r.hx; pressN = r.ang; }
      else tgt.hy = (tgt.hy || 0) * 0.5 + HY[u.c.i] * 0.5;
      const hy = tgt.hy || 0, f = FN.map((_, m) => m === n ? pressN : hoverAng(m, tgt.hx, hy));
      if (kn >= 0 && kn !== n) { const r = solveReal(kn, tgtOf(keep), tgt.hx, hy); if (r.ex < 0.8) f[kn] = r.ang; }
      tgt.f = f; wake(700); return;
    }
    const x = u.f === 0 ? null : xOf(u.d);
    const press = (m, uu) => { const xx = xOf(uu.d); return solve(m, SY(uu.c.i, xx) - K0.y + (m === 3 ? 0.5 : m === 2 ? 0.15 : 0), SZ(xx) - K0.z + 0.2, true); };
    const n = u.f > 0 ? Math.min(3, u.f - 1) : -1, kn = keep && keep.f > 0 ? Math.min(3, keep.f - 1) : -1;
    if (n >= 0) tgt.hx = x - FX[n];
    tgt.f = FL.map((_, m) => m === n ? press(m, u) : (m === kn && Math.abs((xOf(keep.d) - FX[m]) - tgt.hx) < 2.2) ? press(m, keep) : relaxed(m, tgt.hx + FX[m]));
    wake(700);
  }
  /* çarpma / tril için: asıl parmak basılıyken bir üst parmak c koma yukarıya basar */
  function upperPose(u, c, base) {
    if (!REAL || !c) return null;
    const n = u.f > 0 ? Math.min(3, u.f - 1) : -1, d2 = u.d + c;
    const fd = d2 <= 0.5 ? 0 : d2 <= 10.5 ? 1 : d2 <= 15.5 ? 2 : d2 <= 19.5 ? 3 : 4;
    const m2 = Math.min(3, Math.max(n + 1, fd - 1));
    if (m2 === n || m2 < 0) return null;
    const hy = tgt.hy || 0, T2 = tgtOf({ c: u.c, d: d2 });
    let r = solveReal(m2, T2, tgt.hx, hy);
    if (r.ex > 0.8) {                                /* uzanamıyorsa el biraz kayar; asıl parmak yerinde kalmalı */
      const free = solveReal(m2, T2, null, hy), hx2 = n < 0 ? free.hx : tgt.hx + (free.hx - tgt.hx) * 0.5;
      const r2 = solveReal(m2, T2, hx2, hy), rm = n >= 0 ? solveReal(n, tgtOf(u), hx2, hy) : null;
      if (r2.ex < r.ex && (!rm || rm.ex < 1.0)) {
        tgt.hx = hx2; r = r2;
        FN.forEach((_, m) => { if (m === n) base[m] = rm.ang; else if (m !== m2) base[m] = hoverAng(m, hx2, hy); });
      }
    }
    if (r.ex > 1.2) return null;
    const f = base.map(p => p.slice()); f[m2] = r.ang; return f;
  }
  /* u: { c: {i, no}, d, f } (nota.js'deki parmak önerisi), next: sıradaki notanınki
     o: { pluck, mz: "D"|"U", nmz, dur (sn) } */
  function set(u, text, next, o = {}) {
    if (!R || !u) return;
    if (active >= 0 && active !== u.c.i) paint(active, false);
    active = u.c.i; paint(active, true);
    const x = u.f === 0 ? -0.9 : xOf(u.d), y = SY(u.c.i, x), z = SZ(x);
    marker.position.set(x, y, z + 0.32); marker.visible = false;   /* parmakları kapatmasın */
    const dur = o.dur || 0, P = o.orn || null, nowMs = performance.now();
    tgt.tau = dur ? Math.max(0.018, Math.min(0.06, dur * 0.22)) : 0.055;
    pre = 0; orn = null;
    /* kaydırma: önceki notanın parmağı teli bırakmadan yeni perdeye kayar */
    const au = P && P.gl && lastU && lastU.f > 0 && lastU.c.i === u.c.i ? Object.assign({}, u, { f: lastU.f }) : u;
    aim(au);
    if (P && P.gl) tgt.tau = Math.max(0.015, P.gl / 3);
    let oend = 0;
    if (P && REAL) {
      const base = tgt.f.map(p => p.slice()), sq = [];
      if (P.ca) { const up = upperPose(au, P.ca.c, base); if (up) { sq.push([0, up], [P.ca.t, base]); oend = P.ca.t; } }
      else if (P.tr) { const up = upperPose(au, P.tr.c, base), s = P.tr.st; if (up) { sq.push([s, up], [2 * s, base], [3 * s, up], [4 * s, base]); oend = 4 * s; } }
      if (sq.length || P.vib) {
        orn = { t0: nowMs, seq: sq, vib: P.vib || null, tau: tgt.tau };
        if (sq.length) { tgt.tau = 0.012; tgt.f = sq[0][0] === 0 ? sq.shift()[1] : base; }
      }
    }
    lastU = au;
    if (tag) { tag.textContent = text; tag.style.borderColor = TEL[u.c.i]; tag.style.boxShadow = `0 0 0 2px ${TEL[u.c.i]}55`; }
    if (next && (next.c.i !== u.c.i || Math.abs(next.d - u.d) > 0.3)) {
      const nx = next.f === 0 ? -0.9 : xOf(next.d); ghost.position.set(nx, SY(next.c.i, nx), SZ(nx) + 0.3); ghost.visible = true;
      ghost.material.color.set(TEL[next.c.i]); ghost.material.emissive.set(TEL[next.c.i]);
    } else ghost.visible = false;
    /* sağ el: vuruş */
    rhs.ty = SY(u.c.i, PX);
    if (o.pluck) {
      const dir = o.mz === "U" ? -1 : 1;
      rhs.dir = dir; rhs.from = dir * AMP; rhs.to = -dir * AMP;
      rhs.len = P && P.ris ? P.ris.step : Math.max(0.035, Math.min(0.1, (dur || 0.3) * 0.35)); rhs.st = nowMs / 1000;
      vib[u.c.i] = { t0: nowMs / 1000 };
    }
    rhs.ris = o.pluck && P && P.ris ? { t0: nowMs / 1000, step: P.ris.step, until: P.ris.until, k: 0 } : null;
    rhs.home = (o.nmz === "U" ? -1 : 1) * AMP;
    /* sıradaki nota: sesi gelmeden biraz önce sol el yerine gitsin (kaydırmada gitmez: kayış sesle olur) */
    if (next && dur > 0.09 && !o.ngl) pre = { at: nowMs + Math.max(40, (dur - Math.min(0.12, dur * 0.4)) * 1000, oend * 1000 + 30), u: next, keep: au, ca: o.nca || 0 };
    wake(Math.max(800, dur * 1000 + 400));
  }
  return { _int: () => ({ LH, inside, inPegbox, tipRig, chainFK, FN, cur, tgt, orn, rhs, rh, hand, T }), _pen: () => REAL ? FN.map((f, n) => +collide(LH, chainFK(LH, f, [cur.f[n][0], cur.f[n][1], 0.75 * cur.f[n][1]]), 0, false).toFixed(2)) : null, _view: (a, e, z, tx, ty) => { view.az = HOME.az = a; view.el = HOME.el = e; view.zoom = z || 1; if (tx != null) { view.tx = tx; view.ty = ty; } size(); wake(500); }, mount, unmount, set, get mounted() { return host; } };
})();
