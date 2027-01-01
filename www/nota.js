/* Ud Öğreniyorum: nota görüntüleyici ve çalar (SymbTr verisi, bkz. eserler.js) */
window.NOTA = (() => {
  let C = null;                                   /* { fk, A, fmt } app.js verir */
  const G = 9;                                    /* porte çizgileri arası (px) */
  const LET = "CDEFGABC";
  const INK = "#2a1a12", PAPER = "#f7f0e3", GOLD = "#c08a1e", MUT = "#7d6a58", ORN = "#17806f";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const parseAE = ae => { const m = /^([A-G])(\d)([b#])?(\d)?$/.exec(ae || ""); return m ? { L: m[1], o: +m[2], acc: m[3] ? m[3] + (m[4] || "") : "" } : null; };
  const stepOf = p => LET.indexOf(p.L) + 7 * p.o;          /* E4 = 30 (alt çizgi), B4 = 34 (orta çizgi) */
  const ACC_NAME = { "b1": "koma bemol", "b4": "bakiye bemol", "b5": "küçük mücennep bemol", "b8": "büyük mücennep bemol",
    "#1": "koma diyez", "#4": "bakiye diyez", "#5": "küçük mücennep diyez", "#8": "büyük mücennep diyez" };
  const TRL = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
  const trName = p => TRL[p.L] + (p.acc ? " " + p.acc.slice(1) + " koma " + (p.acc[0] === "b" ? "bemol" : "diyez") : "");

  /* ---------- AEU değiştirme işaretleri (SVG yolları) ---------- */
  function accSVG(x, y, a) {
    const s = `stroke="${INK}" fill="none" stroke-linecap="round"`;
    const flat = (mir) => { const d = mir ? -1 : 1; return `<path d="M${x},${y - 13} V${y + 4}" ${s} stroke-width="1.3"/><path d="M${x},${y + 4} C${x + 7.5 * d},${y + 0.5} ${x + 7 * d},${y - 6} ${x},${y - 2.5}" ${s} stroke-width="1.7"/>`; };
    const slash = `<path d="M${x - 3.5},${y - 5} L${x + 3.5},${y - 9.5}" ${s} stroke-width="1.3"/>`;
    const sharp = (one, extra) => (one ? `<path d="M${x},${y - 10} V${y + 10}" ${s} stroke-width="1.2"/>` :
      `<path d="M${x - 2},${y - 9} V${y + 10} M${x + 2},${y - 10} V${y + 9}" ${s} stroke-width="1.2"/>`) +
      `<path d="M${x - 4.5},${y - 2} L${x + 4.5},${y - 4.5} M${x - 4.5},${y + 4.5} L${x + 4.5},${y + 2}" ${s} stroke-width="2.4"/>` +
      (extra ? `<path d="M${x + 6},${y - 7} V${y + 7}" ${s} stroke-width="1.2"/>` : "");
    switch (a) {
      case "b4": return flat(false);
      case "b1": return flat(false) + slash;
      case "b5": return flat(true);
      case "b8": return flat(true) + slash;
      case "#4": return sharp(false, false);
      case "#1": return sharp(true, false);
      case "#5": return sharp(false, true);
      case "#8": return sharp(false, true) + `<path d="M${x - 6},${y - 7} V${y + 7}" ${s} stroke-width="1.2"/>`;
      case "n": return `<path d="M${x - 2.5},${y - 10} V${y + 4.5} M${x + 2.5},${y - 4.5} V${y + 10}" ${s} stroke-width="1.2"/><path d="M${x - 2.5},${y - 1.5} L${x + 2.5},${y - 3.5} M${x - 2.5},${y + 4.5} L${x + 2.5},${y + 2.5}" ${s} stroke-width="2.2"/>`;
    }
    return "";
  }

  /* ---------- süre → nota şekli ---------- */
  function shape(pay, payda) {
    const d = pay / payda;
    for (const v of [1, 1 / 2, 1 / 4, 1 / 8, 1 / 16, 1 / 32, 1 / 64]) {
      if (Math.abs(d - v) < 1e-9) return { v, dots: 0 };
      if (Math.abs(d - v * 1.5) < 1e-9) return { v, dots: 1 };
      if (Math.abs(d - v * 1.75) < 1e-9) return { v, dots: 2 };
      if (Math.abs(d - v * 2 / 3) < 1e-9) return { v, dots: 0, tri: true };
    }
    let v = 1; while (v > d && v > 1 / 64) v /= 2;      /* nadir süreler: en yakın küçük değer */
    return { v, dots: 0 };
  }
  const flagsOf = v => v <= 1 / 8 ? Math.round(Math.log2(1 / (v * 4))) : 0;

  /* ---------- eser verisini olaylara çevir ---------- */
  function build(e) {
    const ev = []; let grace = [], meter = null, section = "";
    const keyLetters = (e.key || "").split("/").map(parseAE).filter(Boolean);
    /* donanımdaki işaretin AEU türünü notalardan belirle */
    const cnt = {};
    e.n.forEach(r => { if (typeof r[0] === "number") { const p = parseAE(r[1]); if (p) { (cnt[p.L] = cnt[p.L] || {})[p.acc] = (cnt[p.L][p.acc] || 0) + 1; } } });
    const key = {};
    keyLetters.forEach(p => { const c = cnt[p.L] || {}; let best = p.acc, bn = -1; for (const [a, n] of Object.entries(c)) if (n > bn) { bn = n; best = a; } if (best) key[p.L] = { acc: best, step: stepOf(p) }; });
    let t = 0;
    for (const r of e.n) {
      if (r[0] === "U") { meter = { z: r[1], b: r[2], name: r[3] }; ev.push({ type: "meter", ...meter }); continue; }
      if (r[0] === "G") { const p = parseAE(r[2]); if (p) grace.push({ k: r[1] - 243, p }); continue; }
      const rest = r[0] === "R";
      const [pay, payda, ms, off, soz] = rest ? [r[1], r[2], r[3], r[4], r[5]] : [r[2], r[3], r[4], r[5], r[6]];
      let lyr = (soz || "").replace(/\s+$/, m => m ? " " : ""), lab = "";
      const tr = lyr.trim();
      if (tr && tr.length >= 3 && tr === tr.toLocaleUpperCase("tr") && /[A-ZÇĞİÖŞÜÂÎÛ]/.test(tr)) { lab = tr; lyr = ""; }
      const o = { type: rest ? "rest" : "note", pay, payda, d: pay / payda, sec: ms / 1000, t, off, lab, lyr: lyr.trim() ? lyr : "", wordEnd: /\s$/.test(soz || "") };
      if (!rest) { o.k = r[0] - 243; o.p = parseAE(r[1]); o.orn = r[7]; o.grace = grace; grace = []; if (!o.p) continue; }
      t += o.sec;
      ev.push(o);
      if (Math.abs(off - Math.round(off)) < 1e-6 && off > 0) ev.push({ type: "bar" });
    }
    return { ev, key, total: t };
  }

  /* ---------- yerleşim ve çizim ---------- */
  function layout(sc, W) {
    const { ev, key } = sc;
    const keyArr = Object.entries(key);
    const headW = 34 + keyArr.length * 10;
    /* genişlikler ve görünür değiştirme işaretleri (ölçü içi hafıza) */
    let mem = {};
    ev.forEach(o => {
      if (o.type === "bar") { mem = {}; o.w = 10; return; }
      if (o.type === "meter") { o.w = 24; return; }
      const base = 13 + 16 * Math.log2(1 + o.d * 16);
      if (o.type === "rest") { o.w = Math.max(base, 18); return; }
      const st = stepOf(o.p), cur = o.p.acc, keyAcc = (key[o.p.L] || {}).acc || "", id = o.p.L + o.p.o;
      const prev = id in mem ? mem[id] : keyAcc;
      o.showAcc = cur === prev ? "" : (cur || "n"); mem[id] = cur; o.step = st;
      const lw = o.lyr ? o.lyr.trim().length * 6.2 + 8 : 0;
      o.w = Math.max(base + (o.showAcc ? 10 : 0) + o.grace.length * 10, lw);
    });
    /* ölçülere böl, satırlara yerleştir */
    const measures = []; let m = [];
    ev.forEach(o => { m.push(o); if (o.type === "bar") { measures.push(m); m = []; } });
    if (m.length) measures.push(m);
    const lines = []; let line = [], lw = 0; const avail = W - headW - 8;
    const push = () => { if (line.length) lines.push(line); line = []; lw = 0; };
    for (const ms of measures) {
      const w = ms.reduce((s, o) => s + o.w, 0);
      if (lw + w <= avail) { line.push(...ms); lw += w; continue; }
      if (w <= avail) { push(); line.push(...ms); lw = w; continue; }
      for (const o of ms) { if (lw + o.w > avail) push(); line.push(o); lw += o.w; }   /* çok uzun ölçü: içinden böl */
    }
    push();
    return { lines, headW };
  }

  function render(sc, W) {
    const { lines, headW } = layout(sc, W);
    const SH = MK ? 170 : 150, TOP = MK ? 66 : 46, LB = MK ? 20 : 0;   /* sistem yüksekliği, porte üst çizgisi, etiket kayması */
    let svg = "", meter = sc.ev.find(o => o.type === "meter");
    const pos = [];
    lines.forEach((ln, li) => {
      const y0 = li * SH + TOP, yb = y0 + 4 * G, yOf = s => yb - (s - 30) * G / 2;
      const used = ln.reduce((s, o) => s + o.w, 0), avail = W - headW - 8;
      const last = li === lines.length - 1, stretch = last && used < avail * 0.7 ? 1 : avail / used;
      for (let i = 0; i < 5; i++) svg += `<line x1="4" x2="${W - 4}" y1="${y0 + i * G}" y2="${y0 + i * G}" stroke="${INK}" stroke-width="0.9"/>`;
      svg += `<text x="6" y="${yb + 7}" font-size="${G * 6.2}" fill="${INK}" font-family="'Segoe UI Symbol','Noto Music','Bravura',serif">𝄞</text>`;
      Object.values(sc.key).forEach((kk, j) => svg += accSVG(34 + j * 10, yOf(kk.step), kk.acc));
      let x = headW;
      /* kiriş grupları */
      const groups = []; let g = null, beatPos = 0;
      ln.forEach(o => {
        if (o.type === "bar") { beatPos = 0; g = null; return; }
        if (o.type !== "note") { if (o.d) beatPos += o.d; g = null; return; }
        o.sh = shape(o.pay, o.payda); o.grp = null;
        const beat = Math.floor(beatPos / 0.25 + 1e-9);
        if (o.sh.v <= 1 / 8) { if (g && g.beat === beat) g.n.push(o); else { g = { beat, n: [o] }; groups.push(g); } }
        else g = null;
        beatPos += o.d;
      });
      groups.forEach(gr => { if (gr.n.length < 2) return; const avg = gr.n.reduce((s, o) => s + o.step, 0) / gr.n.length; gr.n.forEach(o => { o.grp = gr; o.up = avg < 34; }); });
      ln.forEach(o => {
        const w = o.w * stretch;
        if (o.type === "bar") { svg += `<line x1="${x + w / 2}" x2="${x + w / 2}" y1="${y0}" y2="${yb}" stroke="${INK}" stroke-width="1"/>`; x += w; return; }
        if (o.type === "meter") {
          svg += `<text x="${x + w / 2}" y="${y0 + 2 * G - 1}" text-anchor="middle" font-size="17" font-weight="700" fill="${INK}" font-family="Georgia,serif">${o.z}</text><text x="${x + w / 2}" y="${yb - 1}" text-anchor="middle" font-size="17" font-weight="700" fill="${INK}" font-family="Georgia,serif">${o.b}</text>`;
          svg += `<text x="${x}" y="${y0 - 28 - LB}" font-size="11" fill="${MUT}" font-style="italic">${esc(o.name)}</text>`;
          x += w; return;
        }
        if (o.lab) svg += `<text x="${x}" y="${y0 - 14 - LB}" font-size="10.5" font-weight="700" fill="${MUT}" letter-spacing=".04em">${esc(o.lab)}</text>`;
        if (o.type === "rest") {
          const sh = shape(o.pay, o.payda), gl = { 1: "𝄻", 0.5: "𝄼", 0.25: "𝄽", 0.125: "𝄾", 0.0625: "𝄿", 0.03125: "𝅀" }[sh.v] || "𝄽";
          svg += `<text x="${x + 8}" y="${y0 + 2 * G + 6}" font-size="${G * 3.4}" fill="${INK}" font-family="'Segoe UI Symbol','Noto Music',serif">${gl}</text>`;
          if (sh.dots) svg += `<circle cx="${x + 20}" cy="${y0 + 1.5 * G}" r="1.6" fill="${INK}"/>`;
          o.x = x + 10; o.y = y0 + 2 * G; o.li = li; x += w; return;
        }
        /* nota */
        let hx = x + 6 + o.grace.length * 10 + (o.showAcc ? 10 : 0);
        o.grace.forEach((gq, j) => {
          const gs = stepOf(gq.p), gy = yOf(gs), gx = x + 6 + j * 10;
          svg += `<ellipse cx="${gx}" cy="${gy}" rx="3.2" ry="2.4" transform="rotate(-20 ${gx} ${gy})" fill="${INK}"/><path d="M${gx + 3},${gy} V${gy - 17} M${gx - 1},${gy - 6} L${gx + 7},${gy - 13}" stroke="${INK}" stroke-width="0.9"/>`;
        });
        const sh = o.sh, y = yOf(o.step), open = sh.v >= 0.5;
        if (o.showAcc) svg += accSVG(hx - 11, y, o.showAcc);
        /* ek çizgiler */
        for (let s = 28; s >= o.step; s -= 2) svg += `<line x1="${hx - 8}" x2="${hx + 8}" y1="${yOf(s)}" y2="${yOf(s)}" stroke="${INK}" stroke-width="0.9"/>`;
        for (let s = 40; s <= o.step; s += 2) svg += `<line x1="${hx - 8}" x2="${hx + 8}" y1="${yOf(s)}" y2="${yOf(s)}" stroke="${INK}" stroke-width="0.9"/>`;
        svg += `<g class="nh" data-i="${o.idx}"><ellipse cx="${hx}" cy="${y}" rx="${G * 0.6}" ry="${G * 0.43}" transform="rotate(-20 ${hx} ${y})" fill="${open ? PAPER : INK}" stroke="${INK}" stroke-width="${open ? 1.6 : 0}"/><rect x="${hx - 9}" y="${y - 9}" width="18" height="18" fill="transparent"/><title>${esc(trName(o.p))}</title></g>`;
        for (let dI = 0; dI < sh.dots; dI++) svg += `<circle cx="${hx + 9 + dI * 5}" cy="${o.step % 2 === 0 ? y - G / 2 : y}" r="1.7" fill="${INK}"/>`;
        if (sh.v < 1) {
          const up = o.grp ? o.up : o.step < 34, sx = up ? hx + G * 0.55 : hx - G * 0.55;
          o.stem = { x: sx, y, up };
          if (!o.grp) {
            const ey = up ? y - 3.6 * G : y + 3.6 * G;
            svg += `<line x1="${sx}" x2="${sx}" y1="${y}" y2="${ey}" stroke="${INK}" stroke-width="1.2"/>`;
            for (let f = 0; f < flagsOf(sh.v); f++) {
              const fy = ey + (up ? f * 6 : -f * 6);
              svg += up ? `<path d="M${sx},${fy} c1,5 9,7 6,15" stroke="${INK}" stroke-width="1.6" fill="none"/>` : `<path d="M${sx},${fy} c1,-5 9,-7 6,-15" stroke="${INK}" stroke-width="1.6" fill="none"/>`;
            }
          }
        }
        if (o.lyr) { const t = o.lyr.trim(), ula = t.endsWith("_"); svg += `<text x="${hx}" y="${yb + 36}" text-anchor="middle" font-size="11.5" fill="${INK}">${esc(ula ? t.slice(0, -1) + "‿" : t + (o.wordEnd ? "" : "-"))}</text>`; }
        if (MK && o.ud) {
          const my = Math.min(y0 - 12, y - 16), fc = o.ud.f === 0 ? "#2bb3a3" : "#7a4a24";
          // V = aşağı mızrap (yukarıdan aşağı), ^ = yukarı mızrap (aşağıdan yukarı)
          svg += o.mz === "U" ? `<path d="M${hx - 3.6},${my} L${hx},${my - 7} L${hx + 3.6},${my}" stroke="${INK}" stroke-width="1.5" fill="none"/>`
            : `<path d="M${hx - 3.6},${my - 7} L${hx},${my} L${hx + 3.6},${my - 7}" stroke="${INK}" stroke-width="1.5" fill="none"/>`;
          svg += `<circle cx="${hx}" cy="${my - 17}" r="6" fill="none" stroke="${fc}" stroke-width="1.2"/><text x="${hx}" y="${my - 13.4}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${fc}">${o.ud.f}</text>`;
        }
        if (SUS && o.or) {
          const sy = yb + 19, parts = [];
          if (o.or.ca) parts.push(["t", "ç"]);
          if (o.or.tr) parts.push(["t", "tr"]);
          if (o.or.vib) parts.push(["v"]);
          if (o.or.ris) parts.push(["r"]);
          let px = hx - (parts.length - 1) * 9;
          parts.forEach(p => {
            if (p[0] === "t") svg += `<text x="${px}" y="${sy + 4}" text-anchor="middle" font-size="12" font-style="italic" font-weight="700" fill="${ORN}">${p[1]}</text>`;
            else if (p[0] === "v") svg += `<path d="M${px - 8},${sy} q2,-4 4,0 t4,0 t4,0 t4,0" stroke="${ORN}" stroke-width="1.6" fill="none"/>`;
            else svg += [0, 1, 2].map(j => `<line x1="${px - 5}" y1="${sy + 3 - j * 3.2 + 2}" x2="${px + 5}" y2="${sy - 1 - j * 3.2 + 2}" stroke="${ORN}" stroke-width="1.6"/>`).join("");
            px += 18;
          });
          const pv = notes[o.idx - 1];
          if (o.or.gl && pv && pv.li === li && pv.x != null) svg += `<line x1="${pv.x + 7}" y1="${pv.y}" x2="${hx - 8}" y2="${y}" stroke="${ORN}" stroke-width="1.8"/>`;
        }
        o.x = hx; o.y = y; o.li = li;
        x += w;
      });
      /* kirişleri çiz */
      groups.forEach(gr => {
        const n = gr.n; if (n.length < 2 || !n[0].stem) return;
        const up = n[0].up, a = n[0].stem, b = n[n.length - 1].stem;
        const s = Math.max(-0.15, Math.min(0.15, (b.y - a.y) / Math.max(1, b.x - a.x))) * 0.5;
        const L = 3.3 * G;
        const c = up ? Math.min(...n.map(o => o.stem.y - L - s * (o.stem.x - a.x))) : Math.max(...n.map(o => o.stem.y + L - s * (o.stem.x - a.x)));
        const by = sx => c + s * (sx - a.x);
        n.forEach(o => svg += `<line x1="${o.stem.x}" x2="${o.stem.x}" y1="${o.stem.y}" y2="${by(o.stem.x)}" stroke="${INK}" stroke-width="1.2"/>`);
        const beam = (x1, x2, off) => { const d = up ? off : -off; svg += `<path d="M${x1},${by(x1) + d} L${x2},${by(x2) + d} L${x2},${by(x2) + d + (up ? 4 : -4)} L${x1},${by(x1) + d + (up ? 4 : -4)}Z" fill="${INK}"/>`; };
        beam(a.x, b.x, 0);
        for (let L = 2; L <= 4; L++) n.forEach((o, i) => {
          if (flagsOf(o.sh.v) < L) return;
          const nx = n[i + 1], pv = n[i - 1];
          if (nx && flagsOf(nx.sh.v) >= L) beam(o.stem.x, nx.stem.x, (L - 1) * 6);
          else if (!(pv && flagsOf(pv.sh.v) >= L)) beam(nx ? o.stem.x : o.stem.x - 7, nx ? o.stem.x + 7 : o.stem.x, (L - 1) * 6);
        });
        if (n.some(o => o.sh.tri)) svg += `<text x="${(a.x + b.x) / 2}" y="${by((a.x + b.x) / 2) + (up ? -5 : 13)}" text-anchor="middle" font-size="10" font-style="italic" fill="${INK}">3</text>`;
      });
    });
    const H = lines.length * SH + 10;
    return `<svg id="ntSvg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${svg}<ellipse id="ntCur" rx="12" ry="10" fill="none" stroke="${GOLD}" stroke-width="2.6" style="display:none"/></svg>`;
  }

  /* ---------- çalar ---------- */
  const pl = { on: false, i: 0, timer: 0, gen: 0, f: 1 };
  let cur = null, sc = null, notes = [];
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  function mark(o, quiet) {
    const c = document.getElementById("ntCur"); if (!c || o.x == null) return;
    c.style.display = ""; c.setAttribute("cx", o.x); c.setAttribute("cy", o.y);
    const box = document.getElementById("ntScroll");
    if (box) { const sv = document.getElementById("ntSvg"), k = sv ? sv.getBoundingClientRect().width / +sv.getAttribute("width") || 1 : 1, oy = o.y * k;
      const top = oy - 60 * k, bot = oy + 90 * k; if (top < box.scrollTop || bot > box.scrollTop + box.clientHeight) box.scrollTo({ top: Math.max(0, oy - box.clientHeight * 0.35), behavior: "smooth" }); }
    udMark(o, quiet);
    const t = document.getElementById("ntTime"); if (t) t.textContent = `${mmss(o.t / pl.f)} / ${mmss(sc.total / pl.f)} · ${bpm()} ${cur.tempo.b === 4 ? "♩" : "♪"}/dk`;
  }
  const bpm = () => Math.round(cur.tempo.bpm * pl.f);

  /* ---------- ud sapı: tel ve parmak önerisi ---------- */
  const UDKEY = "ud-nota-sap";
  let udOn = localStorage.getItem(UDKEY) !== "0", cs = [], FMAX = 0.4;
  let MK = localStorage.getItem("ud-nota-isaret") !== "0";
  let udMode = localStorage.getItem("ud-nota-mod") === "3d" && window.UD3D ? "3d" : "2d";
  const TELC = i => (window.UD_TELRENK || ["#b45cff", "#3d7bff", "#1fd3e0", "#2ee06b", "#ff8a1c", "#ff3b5c"])[i];
  const frOf = d => 1 - Math.pow(2, -Math.max(0, d) / 53);
  /* parmak: açık tel 0; ~1 tam sese kadar 1 (işaret), ~üçlüye 2, büyük üçlüye 3, dörtlüye 4 */
  const fingerOf = d => d < 0.5 ? 0 : d <= 10.5 ? 1 : d <= 15.5 ? 2 : d <= 19.5 ? 3 : 4;
  function fingering(k) {
    let best = null;
    for (const c of cs) { const d = k - c.k; if (d < -0.3) continue; if (!best || d < best.d) best = { c, d: Math.max(0, d) }; }
    if (!best) { const c = cs[0]; return { c, d: 0, f: 0, low: true }; }   /* udun en pes telinden de pes */
    const f = fingerOf(best.d), shift = best.d > 23.5;
    return { c: best.c, d: best.d, f, shift };
  }
  const fLabel = u => u.low ? "udda yok" : u.f === 0 ? "açık tel" : `${u.f}. parmak${u.shift ? " (pozisyon kaydır)" : ""}`;
  function prep() {
    cs = C.courses ? C.courses() : [];
    let mx = 0;
    notes.forEach(o => { if (o.type === "note") { o.ud = fingering(o.k); mx = Math.max(mx, frOf(o.ud.d)); } });
    FMAX = Math.max(0.38, mx + 0.04);
    let z = 4, end = 0, prev = null;
    sc.ev.forEach(o => {
      if (o.type === "meter") { z = o.z || 4; return; }
      if (o.type !== "note" && o.type !== "rest") return;
      const on = end; end = o.off;
      if (o.type === "rest") { prev = null; return; }
      const q = (on - Math.floor(on + 1e-6)) * z, onBeat = Math.abs(q - Math.round(q)) < 0.03;
      o.mz = onBeat || !prev ? "D" : prev.mz === "D" ? "U" : "D";
      prev = o;
    });
  }
  /* ---------- süslemeli çalım ----------
     Notalar çoğunlukla süslemesiz iskelet olarak yazılmıştır; süslemeler makamın kendi perdeleri ve nota süresine göre kurallarla eklenir.
     ca: çarpma (üst komşudan çekerek), tr: tril/mordan, gl: kaydırma (önceki sesten kayarak), vib: titreşim, ris: riş (tremolo) */
  const SUSKEY = "ud-nota-sus", SUSN = ["Kapalı", "Hafif", "Orta", "Bol"];
  let SUS = Math.max(0, Math.min(3, +localStorage.getItem(SUSKEY) || 0));
  function rnd(i) { const x = Math.sin((i + 1) * 12.9898 + (cur.ad || "").length * 78.233) * 43758.5453; return x - Math.floor(x); }
  function planOrn() {
    const ks = [...new Set(notes.filter(o => o.type === "note").map(o => Math.round(o.k)))].sort((a, b) => a - b);
    const upper = k => ks.find(q => q - k >= 3 && q - k <= 10);       /* eserin kullandığı perdelerden bir üstteki (makamın dizisi) */
    const L = SUS; let prev = null;
    notes.forEach((o, i) => {
      o.or = null;
      if (o.type !== "note") { prev = null; return; }
      if (!L) { prev = o; return; }
      const sec = o.sec, coded = o.orn > 0, rr = rnd(i), or = {}, up = upper(Math.round(o.k)), onBeat = o.mz === "D", free = !o.grace.length;
      if (sec >= [9, 1.6, 1.2, 1.0][L]) or.ris = true;
      else if (sec >= [9, 0.9, 0.6, 0.45][L] || (coded && sec >= 0.4)) or.vib = true;
      const legato = prev && prev.ud && o.ud && prev.ud.c === o.ud.c && Math.abs(o.k - prev.k) >= 3 && Math.abs(o.k - prev.k) <= 9.5 && prev.sec >= 0.2 && free;
      const pG = [0, 0.12, 0.25, 0.4][L], pC = [0, 0.25, 0.45, 0.65][L], pT = [0, 0.05, 0.12, 0.25][L];
      if (legato && rr < pG) or.gl = true;
      else if (up != null && free && sec >= 0.3 && onBeat && (!prev || prev.k <= o.k + 0.5) && (rr < pC || coded)) or.ca = up - o.k;
      else if (up != null && free && sec >= 0.2 && sec < 0.7 && onBeat && ((rr >= pC && rr < pC + pT) || coded)) or.tr = up - o.k;
      if (coded && !Object.keys(or).length && up != null && free) or.tr = up - o.k;
      if (Object.keys(or).length) o.or = or;
      prev = o;
    });
  }
  function neckSVG(W) {
    const H = 158, nut = 58, end = W - 16, top = 26, sp = 19, X = fr => nut + fr / FMAX * (end - nut);
    let h = `<svg id="udNeck" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block">`;
    h += `<defs><linearGradient id="udEb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a12"/><stop offset=".5" stop-color="#150d09"/><stop offset="1" stop-color="#0c0705"/></linearGradient>
      <linearGradient id="udSp" x1="0" x2="1"><stop offset="0" stop-color="#b9864a"/><stop offset="1" stop-color="#e0bd84"/></linearGradient></defs>`;
    const jx = X(1 / 3);
    if (end - jx > 70) h += `<path d="M${jx + 40},0 C${jx - 10},30 ${jx - 10},${H - 30} ${jx + 40},${H} L${W},${H} L${W},0Z" fill="url(#udSp)"/>`;
    h += `<path d="M${nut},${top - 14} L${end + 16},${top - 20} L${end + 16},${top + 5 * sp + 20} L${nut},${top + 5 * sp + 14}Z" fill="url(#udEb)"/>`;
    h += `<path d="M${nut},${top - 18} L${nut - 30},${top - 8} L${nut - 30},${top + 5 * sp + 8} L${nut},${top + 5 * sp + 18}Z" fill="#3b2216"/><rect x="${nut - 6}" y="${top - 16}" width="8" height="${5 * sp + 32}" rx="3" fill="#efe3c8"/>`;
    if (end - jx > 70) h += `<text x="${jx + 6}" y="${H - 6}" font-size="11" fill="#3b2216">gövde</text>`;
    cs.forEach(c => {
      const y = top + c.i * sp, col = c.no >= 4 ? "#c8c3bb" : "#efe6d4";
      h += `<g class="udS" data-s="${c.i}">` + (c.no < 6 ? `<line x1="${nut - 30}" y1="${y - 2}" x2="${W}" y2="${y - 2}" stroke="${col}" stroke-width="1.3"/><line x1="${nut - 30}" y1="${y + 2}" x2="${W}" y2="${y + 2}" stroke="${col}" stroke-width="1.3"/>`
        : `<line x1="${nut - 30}" y1="${y}" x2="${W}" y2="${y}" stroke="${col}" stroke-width="2.2"/>`) + `</g>`;
      h += `<text x="${nut - 36}" y="${y + 4}" text-anchor="end" font-size="11" fill="${TELC(c.i)}" font-weight="700">${c.no}</text>`;
    });
    /* sık kullanılan perdelerin yeri: tanini (9), üçlü (13), dörtlü (22) */
    [[9, "1"], [13, "2"], [18, "3"], [22, "4"]].forEach(([d, t]) => { const x = X(frOf(d)); h += `<line x1="${x}" y1="${top - 12}" x2="${x}" y2="${top + 5 * sp + 12}" stroke="#f4efe4" stroke-opacity=".12" stroke-dasharray="3 4"/>`; });
    h += `<g id="udNext" style="display:none"><circle r="10" fill="none" stroke="#2bb3a3" stroke-width="2" stroke-dasharray="3 3"/></g>`;
    h += `<g id="udCur" style="display:none"><circle r="12.5" fill="#c08a1e" stroke="#fff3d6" stroke-width="2"/><text id="udCurF" y="4.5" text-anchor="middle" font-size="13" font-weight="700" fill="#1b0f08"></text>
      <g id="udTag"><rect x="-44" y="-44" width="88" height="22" rx="6" fill="#0f0a07" stroke="#c08a1e"/><text id="udTagT" y="-28" text-anchor="middle" font-size="12" font-weight="700" fill="#fff3d6"></text></g></g>`;
    h += `</svg>`;
    neckSVG.X = X; neckSVG.y = i => top + i * sp; neckSVG.nut = nut;
    return h;
  }
  const ptOf = u => [u.f === 0 ? neckSVG.nut - 16 : neckSVG.X(frOf(u.d)) - 6, neckSVG.y(u.c.i)];
  const nextNotes = (i, n) => { const r = []; for (let j = i; j < notes.length && r.length < n; j++) if (notes[j].type === "note") r.push(notes[j]); return r; };
  function perdeTxt(o) { const r = C.nearest ? C.nearest(o.k) : null; return r ? r.n.n + (r.m < 0 ? " (pes)" : r.m > 0 ? " (tiz)" : "") : trName(o.p); }
  function card(o, now) {
    const w = C.westOf ? C.westOf(C.fk(o.k)) : null, u = o.ud;
    return `<button class="udc${now ? " now" : ""}" data-i="${o.idx}" style="--tc:${TELC(u.c.i)}"><span class="udf">${u.f}</span><b>${esc(perdeTxt(o))}</b>
      <span>${w ? w.sol + " · " + w.name : ""}</span><span><i class="tdot"></i>${u.c.no}. tel · ${fLabel(u)}</span></button>`;
  }
  function udMark(o, quiet) {
    if (!udOn || !document.getElementById("udBig")) return;
    const list = nextNotes(o.idx, 6), n0 = o.type === "note" ? o : list[0];
    if (!n0) return;
    const u = n0.ud, nn = list.find(q => q !== n0);
    if (udMode === "3d") {
      const dur = pl.on ? n0.sec / pl.f : 0, P = !quiet && o.type === "note" ? ornPlan(n0, dur) : null, NP = nn && pl.on ? ornPlan(nn, nn.sec / pl.f) : null;
      window.UD3D.set(u, `${perdeTxt(n0)} · ${u.f}`, nn && nn.ud, { pluck: !quiet && o.type === "note" && !(P && P.gl), mz: n0.mz, nmz: nn && nn.mz, dur, orn: P, ngl: !!(NP && NP.gl), nca: NP && NP.ca ? NP.ca.c : 0 });
    }
    else if (document.getElementById("udNeck")) {
    const g = document.getElementById("udCur"), nx = document.getElementById("udNext");
    const [x, y] = ptOf(u);
    g.style.display = ""; g.setAttribute("transform", `translate(${x},${y})`); g.style.opacity = o.type === "note" ? 1 : 0.45;
    document.getElementById("udCurF").textContent = u.f;
    document.getElementById("udTagT").textContent = `${perdeTxt(n0)} · ${u.f}`;
    document.querySelectorAll("#udNeck .udS").forEach(s => { const on = +s.dataset.s === u.c.i; s.classList.toggle("on", on); s.style.setProperty("--tc", TELC(+s.dataset.s)); });
    if (nn && (nn.ud.c !== u.c || Math.abs(nn.ud.d - u.d) > 0.3)) { const [a, b] = ptOf(nn.ud); nx.style.display = ""; nx.setAttribute("transform", `translate(${a},${b})`); } else nx.style.display = "none";
    }
    const w = C.westOf ? C.westOf(C.fk(n0.k)) : null, fmt = C.fmt || (v => v.toFixed(1));
    document.getElementById("udBig").textContent = perdeTxt(n0);
    document.getElementById("udSub").textContent = `${w ? w.sol + " · " + w.name + " · " : ""}${fmt(C.fk(n0.k))} Hz`;
    document.getElementById("udPos").innerHTML = `<i class="tdot" style="--tc:${TELC(u.c.i)}"></i>${esc(u.c.no + ". tel (" + u.c.name + ") · " + fLabel(u))}`;
    document.getElementById("udCards").innerHTML = list.slice(0, 6).map((q, j) => card(q, j === 0 && o.type === "note")).join("");
  }
  function stop() {
    if (pl.on && C && C.A.damp) C.A.damp(0);
    clearInterval(pl.timer); pl.on = false; pl.gen++;
    const b = document.getElementById("ntPlay"); if (b) { b.innerHTML = "▶"; b.setAttribute("aria-label", "Çal"); }
  }
  /* bir notayı (varsa süslemesiyle) çal */
  const legTxt = () => SUS ? `Süslemeler (otomatik, yeşil): <b>ç</b> çarpma · <b>tr</b> tril · <b>∿</b> titreşim · <b>⫽</b> riş · <b>╱</b> kaydırma`
    : `Süsleme kapalı. Açmak için üstteki «Süsleme» düğmesine dokunun.`;
  const ORNHELP = `<div class="nt-ohb">
    <p>Türk müziğinde notalar çoğu zaman yazıldığı gibi düz çalınmaz; icracı sesleri süsler. «Süsleme» açıkken uygulama bu süslemeleri kurala göre kendisi ekler, notanın altında yeşil işaretle gösterir, sesle çalar ve 3B udda ellerle canlandırır.</p>
    <dl>
      <dt><b>ç</b> Çarpma</dt><dd>Asıl sesten hemen önce bir üst perdeye çok kısa dokunup asıl sese inmek. Udda asıl perde basılıyken üst parmak tele vurup hemen kalkar; mızrap teli bir kez çalar. Vuruşa denk gelen, en az sekizlik süren notalara eklenir.</dd>
      <dt><b>tr</b> Tril (mordan)</dt><dd>Asıl ses ile üst perde arasında birkaç kez hızlıca gidip gelmek. Udda üst parmak iki kez vurup kalkar, mızrap yeniden vurmaz. Kısa ve orta uzunluktaki notalara eklenir.</dd>
      <dt><b>∿</b> Titreşim (vibrato)</dt><dd>Uzun bir sesi hafifçe dalgalandırmak. Udda basan parmak tel boyunca azıcık ileri geri sallanır; perdesiz sapta ses çok az inip çıkar. Ses biraz oturduktan sonra başlar, uzun notalara eklenir.</dd>
      <dt><b>⫽</b> Riş (tremolo)</dt><dd>Uzun bir sesi, mızrabı hızla aşağı-yukarı vurarak sürdürmek. Uygulamada saniyede yaklaşık 10 vuruş yapılır. Çok uzun notalara eklenir.</dd>
      <dt><b>╱</b> Kaydırma (glissando)</dt><dd>Aynı teldeki yakın iki perde arasında parmağı teli bırakmadan kaydırarak geçmek; ikinci ses mızrapla yeniden vurulmaz. Notada önceki notadan gelen eğik çizgiyle gösterilir.</dd>
    </dl>
    <p><b>Yoğunluk:</b> Kapalı → Hafif → Orta → Bol. Hafif en belirgin yerlere az süsleme koyar, Bol neredeyse her uygun notayı süsler. SymbTr arşivinde süsleme işareti olan notalar her seviyede süslenir. Eser hızlandırılınca sığmayacak kadar kısalan notalarda süsleme atlanır.</p>
    <p class="nt-ohn">Süslemeler otomatik bir yaklaşımdır; hangi notanın nasıl süsleneceği icracıya, ekole ve hocaya göre değişir.</p></div>`;
  /* süslemenin zamanlaması (sn, nota başından); ses de 3B el de bunu kullanır */
  function ornPlan(o, dur, noGl) {
    const or = SUS && o ? o.or : null; if (!or || !dur) return null;
    const p = {};
    if (or.gl && !noGl && dur > 0.12) { p.gl = Math.min(0.09, dur * 0.4); if (or.vib && dur >= 0.4) p.vib = { at: Math.min(0.2, dur * 0.3), until: dur }; return p; }
    if (or.ca && dur >= 0.18) p.ca = { c: or.ca, t: Math.min(0.075, dur * 0.3) };
    else if (or.tr && dur >= 0.2) p.tr = { c: or.tr, st: Math.min(0.055, dur / 6) };
    if (or.vib && dur >= 0.4) p.vib = { at: Math.min(0.2, dur * 0.3), until: dur };
    if (or.ris && dur >= 0.6) p.ris = { step: 0.105, until: dur - 0.08 };
    return Object.keys(p).length ? p : null;
  }
  function playNote(o, at) {
    const f = C.fk(o.k), crs = o.ud ? o.ud.c.i : undefined, dur = o.sec / pl.f;
    let p = ornPlan(o, dur);
    if (p && p.gl) {
      if (C.A.slide && crs != null && C.A.slide(crs, f, at, p.gl)) { if (p.vib) C.A.vib(crs, at + p.vib.at, at + p.vib.until); return; }
      p = ornPlan(o, dur, true);
    }
    const fx = {}, kc = 1200 / 53;
    if (p && p.ca) fx.steps = [[0, p.ca.c * kc], [p.ca.t, 0]];
    else if (p && p.tr) { const c = p.tr.c * kc, st = p.tr.st; fx.steps = [[0, 0], [st, c], [2 * st, 0], [3 * st, c], [4 * st, 0]]; }
    if (p && p.vib) fx.vib = { at: p.vib.at, until: p.vib.until, depth: 16, rate: 5.6 };
    C.A.pluck(f, at, 0.3, crs, fx);
    if (p && p.ris) { const step = p.ris.step; let n = 1; for (let t = at + step; t < at + p.ris.until; t += step, n++) C.A.pluck(f, t, n % 2 ? 0.17 : 0.21, crs); }
  }
  function play() {
    stop();
    const a = C.A.ctx(), gen = pl.gen; let i = pl.i;
    if (i >= notes.length) i = pl.i = 0;
    const t0 = a.currentTime + 0.15 - notes[i].t / pl.f;
    pl.on = true; const b = document.getElementById("ntPlay"); if (b) { b.innerHTML = "❚❚"; b.setAttribute("aria-label", "Duraklat"); }
    const tick = () => {
      if (!document.getElementById("ntSvg")) return stop();
      while (i < notes.length && t0 + notes[i].t / pl.f < a.currentTime + 0.25) {
        const o = notes[i], at = t0 + o.t / pl.f;
        if (o.type === "note") {
          o.grace.forEach((gq, j) => { const gt = at - 0.06 * (o.grace.length - j); if (gt > a.currentTime) C.A.pluck(C.fk(gq.k), gt, 0.18); });
          playNote(o, at);
        } else if (o.type === "rest" && C.A.damp) C.A.damp(at);
        const idx = i;
        setTimeout(() => { if (pl.on && pl.gen === gen) { pl.i = idx; mark(o); } }, Math.max(0, (at - a.currentTime) * 1000));
        i++;
      }
      if (i >= notes.length && a.currentTime > t0 + sc.total / pl.f + 0.3) { stop(); pl.i = 0; }
    };
    tick(); pl.timer = setInterval(tick, 40);
  }

  function open(e, ctx) {
    C = ctx; cur = e; sc = build(e); pl.i = 0; pl.f = 1;
    notes = sc.ev.filter(o => o.type === "note" || o.type === "rest");
    notes.forEach((o, i) => o.idx = i);
    close();
    const ov = document.createElement("div"); ov.id = "ntOv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", e.ad);
    ov.innerHTML = `<div class="nt">
      <header class="nt-h"><button class="nt-x" id="ntX" aria-label="Kapat">✕</button>
        <div><h2>${esc(e.ad)}</h2><p>${esc(e.besteci)} · ${esc(e.makamAdi)} · ${esc(e.form)}/${esc(e.usul)}</p></div>
        <button class="nt-udt" id="ntMk" aria-pressed="${MK}" title="Notanın üstünde mızrap yönü (V aşağı, ^ yukarı) ve parmak numarası">Mızrap · Parmak</button>
        <button class="nt-udt" id="ntUdT" aria-pressed="${udOn}">Ud sapı</button>
        <button class="nt-udt" id="ntSus" aria-pressed="${SUS > 0}" title="Süslemeli çalım: çarpma, kaydırma, titreşim, tril ve riş otomatik eklenir. Tıkladıkça yoğunluk değişir.">Süsleme: ${SUSN[SUS]}</button>
        <button class="nt-fs" id="ntFs" aria-pressed="false" title="Tam ekran (F11)" aria-label="Tam ekran">${innerWidth < 720 ? "⛶" : "⛶ Tam ekran"}</button></header>
      <div class="nt-leg" id="ntLeg"><span id="ntLegT">${legTxt()}</span>
        <details class="nt-oh" id="ntOh"><summary>Süslemeler nedir?</summary>${ORNHELP}</details></div>
      <div class="nt-s" id="ntScroll"></div>
      <section class="nt-ud" id="ntUd" ${udOn ? "" : "hidden"}>
        <div class="ud-top"><div class="ud-now"><b id="udBig">—</b><span id="udSub"></span><span id="udPos"></span>
          ${window.UD3D ? `<div class="ud-mode" role="group" aria-label="Görünüm"><button data-m="2d" aria-pressed="${udMode === "2d"}">2B sap</button><button data-m="3d" aria-pressed="${udMode === "3d"}">3B ud</button></div>` : ""}</div><div class="ud-neck" id="udNeckBox"></div></div>
        <div class="ud-cards" id="udCards"></div>
        <p class="ud-note">Tel ve parmak birinci pozisyona göre öneridir; hocanızın parmaklaması farklı olabilir.${window.UD3D ? " 3B el yaklaşık bir canlandırmadır." : ""}</p>
      </section>
      <footer class="nt-f">
        <div class="nt-tempo"><button id="ntSlow" aria-label="Yavaşlat">−</button><div><b id="ntBpm"></b><span>${cur.tempo.b === 4 ? "♩" : "♪"}/dk</span></div><button id="ntFast" aria-label="Hızlandır">+</button></div>
        <button class="nt-rw" id="ntRw" aria-label="Başa dön">⏮</button>
        <button class="nt-play" id="ntPlay" aria-label="Çal">▶</button>
        <div class="nt-info"><span id="ntTime"></span><span class="nt-src">Kaynak: SymbTr · CC BY-NC-SA 4.0</span></div>
      </footer></div>`;
    document.body.appendChild(ov);
    if (!document.fullscreenEnabled) ov.classList.add("no-fs");   /* iPhone Safari: tam ekran yok */
    prep(); planOrn();
    const draw = () => { const box = document.getElementById("ntScroll"); if (!box) return; box.innerHTML = render(sc, innerWidth < 720 ? Math.max(560, Math.round((box.clientWidth - 8) * 1.45)) : Math.max(560, box.clientWidth - 24))   /* telefonda geniş çizip küçültür: satıra daha çok ölçü sığar */;
      const nb = document.getElementById("udNeckBox");
      if (nb && udOn && udMode === "3d") { nb.classList.add("three"); window.UD3D.mount(nb, () => udMark(notes[pl.i], true)); }
      else { if (window.UD3D) window.UD3D.unmount(); if (nb) { nb.classList.remove("three"); if (udOn) nb.innerHTML = neckSVG(innerWidth < 720 ? Math.round(nb.clientWidth * 1.5) : Math.max(420, nb.clientWidth)); } }
      if (pl.i) mark(notes[pl.i], true); else udMark(notes[0], true); };
    draw();
    const upd = () => { document.getElementById("ntBpm").textContent = bpm(); document.getElementById("ntTime").textContent = `${mmss(notes[pl.i].t / pl.f)} / ${mmss(sc.total / pl.f)}`; };
    upd();
    const setF = f => { const was = pl.on; pl.f = Math.max(0.3, Math.min(2, f)); upd(); if (was) play(); };
    document.getElementById("ntSlow").onclick = () => setF((bpm() - 6) / cur.tempo.bpm);
    document.getElementById("ntFast").onclick = () => setF((bpm() + 6) / cur.tempo.bpm);
    document.getElementById("ntPlay").onclick = () => pl.on ? stop() : play();
    document.getElementById("ntRw").onclick = () => { const was = pl.on; stop(); pl.i = 0; mark(notes[0]); document.getElementById("ntScroll").scrollTo({ top: 0 }); if (was) play(); };
    document.getElementById("ntX").onclick = close;
    const fsBtn = document.getElementById("ntFs");
    const fsSync = () => { const on = document.fullscreenElement === ov; fsBtn.setAttribute("aria-pressed", on); fsBtn.textContent = innerWidth < 720 ? "⛶" : on ? "⛶ Tam ekrandan çık" : "⛶ Tam ekran"; };
    fsBtn.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    document.addEventListener("fullscreenchange", NOTA._fs = fsSync);
    document.getElementById("ntMk").onclick = ev => { MK = !MK; localStorage.setItem("ud-nota-isaret", MK ? "1" : "0"); ev.currentTarget.setAttribute("aria-pressed", MK); draw(); };
    document.getElementById("ntSus").onclick = ev => { SUS = (SUS + 1) % 4; localStorage.setItem(SUSKEY, SUS); const b = ev.currentTarget; b.setAttribute("aria-pressed", SUS > 0); b.textContent = "Süsleme: " + SUSN[SUS];
      document.getElementById("ntLegT").innerHTML = legTxt(); const was = pl.on; stop(); planOrn(); draw(); if (was) play(); };
    document.getElementById("ntUdT").onclick = ev => { udOn = !udOn; localStorage.setItem(UDKEY, udOn ? "1" : "0"); ev.currentTarget.setAttribute("aria-pressed", udOn); document.getElementById("ntUd").hidden = !udOn; draw(); };
    document.querySelectorAll(".ud-mode button").forEach(b => b.onclick = () => { udMode = b.dataset.m; localStorage.setItem("ud-nota-mod", udMode);
      document.querySelectorAll(".ud-mode button").forEach(x => x.setAttribute("aria-pressed", x.dataset.m === udMode)); draw(); });
    document.getElementById("udCards").onclick = ev => { const b = ev.target.closest(".udc"); if (!b) return; const was = pl.on; stop(); pl.i = +b.dataset.i; mark(notes[pl.i]); if (was) play(); else C.A.pluck(C.fk(notes[pl.i].k), 0, 0.3); };
    document.getElementById("ntScroll").onclick = ev => {
      const g = ev.target.closest(".nh"); if (!g) return;
      const was = pl.on; stop(); pl.i = +g.dataset.i; const o = notes[pl.i]; mark(o);
      if (was) play(); else C.A.pluck(C.fk(o.k), 0, 0.3);
    };
    ov.onkeydown = ev => { if (ev.key === "F11") { ev.preventDefault(); fsBtn.click(); return; } if (ev.key === "Escape") { if (document.fullscreenElement) return; close(); } if (ev.key === " ") { ev.preventDefault(); pl.on ? stop() : play(); } };
    ov.tabIndex = -1; ov.focus();
    let rt = 0; window.addEventListener("resize", NOTA._rs = () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
  }
  function close() {
    stop(); if (window.UD3D) window.UD3D.unmount();
    const ov = document.getElementById("ntOv"); if (ov) ov.remove();
    if (NOTA._rs) window.removeEventListener("resize", NOTA._rs);
    if (NOTA._fs) { document.removeEventListener("fullscreenchange", NOTA._fs); NOTA._fs = null; }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  return { open, close, build };
})();
