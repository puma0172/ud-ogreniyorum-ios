/* Ud Öğreniyorum: arayüz */
{
const U = window.UD, A = window.AU, D = A.Detector;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const view = $("#view");

/* ---------- durum ---------- */
const st = { view: "akort", ahenk: "bol", rast: 146.83, profile: "tr-4", tmode: "tel", makam: "Rast", sel: "Segâh", pmode: "makam",
  usul: "Düyek", bpm: 120, pat: {}, mesk: "bul", meskMakam: "Uşşak", tol: 1, oct: true, stats: { bul: [0, 0], kulak: [0, 0], dizi: 0 } };
try { Object.assign(st, JSON.parse(localStorage.getItem("ud-ogreniyorum") || "{}")); } catch (e) {}
if (!st.v2) { st.profile = "tr-4"; st.v2 = true; }
if (!st.v4) { st.ahenk = "bol"; st.rast = 146.83; st.v3 = st.v4 = true; }
const save = () => { try { localStorage.setItem("ud-ogreniyorum", JSON.stringify(st)); } catch (e) {} };
if (!U.MAKAM.find(m => m.n === st.makam)) st.makam = "Rast";
if (!U.MAKAM.find(m => m.n === st.meskMakam)) st.meskMakam = "Uşşak";
if (!U.byName[st.sel]) st.sel = "Segâh";

/* ---------- ortak hesaplar ---------- */
const fk = k => st.rast / 2 * Math.pow(2, k / 53);
const kf = f => 53 * Math.log2(f / (st.rast / 2));
const KOMA = 1200 / 53;
const fmt = (x, d = 1) => x.toFixed(d).replace(".", ",");
const SOLF = ["DO", "DO#", "RE", "Mİ♭", "Mİ", "FA", "FA#", "SOL", "SOL#", "LA", "Sİ♭", "Sİ"];
const W12 = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/* Batı adı: en yakın eşit bölünmüş nota + oktav (A4 = 440 Hz), sapma sent olarak */
function westOf(f) { const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m), c = Math.round((m - r) * 100);
  const i = ((r % 12) + 12) % 12;
  // Türk notası (bolahenk yazımı): Rast = SOL olarak yazılır, ahenk ne olursa olsun; harf adı ise duyulan sesi gösterir
  const wr = Math.round(67 + 12 * (kf(f) - 53) / 53), j = ((wr % 12) + 12) % 12;
  return { name: W12[i] + (Math.floor(r / 12) - 1), sol: SOLF[j], c }; }
const westTxt = f => { const w = westOf(f); return Math.abs(w.c) < 5 ? w.name : `${w.name} ${w.c > 0 ? "+" : "−"}${Math.abs(w.c)}¢`; };
const sign = x => (x >= 0 ? "+" : "−") ;
const mk = () => U.MAKAM.find(m => m.n === st.makam);
const prof = () => U.PROFILES.find(p => p.id === st.profile) || U.PROFILES[0];
function courses() {
  const p = prof();
  return [0, 1, 2, 3, 4, 5].map(i => {
    if (p.k) { const n = U.byK[p.k[i]]; return { i, no: 6 - i, k: p.k[i], hz: fk(p.k[i]), name: n.n, short: U.trShort(n), perde: n }; }
    const hz = p.hz[i] * (p.rel ? st.rast / 146.83 : 1), k = kf(hz), on = U.byK[Math.round(k)];
    return { i, no: 6 - i, k, hz, name: p.names[i], short: (p.short || p.names)[i], perde: on && Math.abs(k - on.k) < 0.4 ? on : null };
  });
}
function nearest(kv) {
  let best = null;
  for (let m = -1; m <= 1; m++) for (const n of U.notes) {
    const d = kv - (n.k + 53 * m);
    if (!best || Math.abs(d) + 0.01 * Math.abs(m) < Math.abs(best.d) + 0.01 * Math.abs(best.m)) best = { n, m, d };
  }
  return best;
}
const role = (n, m = mk()) => n.n === m.durak ? "durak" : n.n === m.guclu ? "guclu" : m.d.includes(n.n) ? "in" : "out";
/* notanın çalınacağı tel: perdeye en yakın (en az basılan) tel */
function courseOf(k) { let b = null; for (const c of courses()) { const d = k - c.k; if (d > -0.3 && (!b || d < b.d)) b = { i: c.i, d }; } return b ? b.i : 0; }
const playNote = (n, when) => A.pluck(fk(n.k), when, 0.32, courseOf(n.k));
function playSeq(names, down, onStep) {
  const a = A.ctx(), list = names.map(x => U.byName[x]); if (down) list.reverse();
  list.forEach((n, i) => { playNote(n, a.currentTime + i * 0.42); if (onStep) setTimeout(() => onStep(n), i * 420); });
}
const profileSelect = () => `<select id="prof" aria-label="Akort">${U.PROFILES.map(p => `<option value="${p.id}" ${p.id === st.profile ? "selected" : ""}>${p.n}</option>`).join("")}</select>`;
function bindProfile(re) { const s = $("#prof"); if (s) s.onchange = e => { st.profile = e.target.value; save(); re(); }; }

/* ---------- ahenk (yan panel) ---------- */
function initAhenk() {
  const s = $("#ahenk"), h = $("#rastHz"), note = $("#ahenkNote");
  s.innerHTML = U.AHENK.map(a => `<option value="${a.id}">${a.n}</option>`).join("");
  const sync = () => { s.value = st.ahenk; h.value = st.rast; note.textContent = U.AHENK.find(a => a.id === st.ahenk).d; };
  s.onchange = () => { st.ahenk = s.value; const a = U.AHENK.find(x => x.id === s.value); if (a.hz) st.rast = a.hz; save(); sync(); go(st.view); };
  h.onchange = () => { const v = parseFloat(h.value); if (v >= 60 && v <= 400) { st.rast = v; st.ahenk = "ozel"; save(); sync(); go(st.view); } else sync(); };
  sync();
}

/* ---------- gezinme ---------- */
let leave = () => {};
function go(v) {
  leave(); leave = () => {};
  st.view = v; save();
  $$("#nav button").forEach(b => b.setAttribute("aria-current", b.dataset.v === v));
  ({ akort: renderAkort, perde: renderPerde, makam: renderMakam, usul: renderUsul, mesk: renderMesk })[v]();
  view.scrollTop = 0;
}
$$("#nav button").forEach(b => b.onclick = () => go(b.dataset.v));

/* ---------- gösterge (akort ibresi) ---------- */
function gaugeSVG(range, unit, ok) {
  const cx = 200, cy = 220, r = 178, ang = v => v / range * 70 * Math.PI / 180;
  const pt = (v, rr) => [cx + rr * Math.sin(ang(v)), cy - rr * Math.cos(ang(v))];
  let h = `<svg class="gauge" viewBox="0 0 400 250" role="img" aria-label="Akort göstergesi">`;
  const [ax, ay] = pt(-range, r), [bx, by] = pt(range, r);
  h += `<path d="M${ax},${ay} A${r},${r} 0 0 1 ${bx},${by}" fill="none" stroke="#43251a" stroke-width="22" stroke-linecap="round"/>`;
  const [ox, oy] = pt(-ok, r), [px, py] = pt(ok, r);
  h += `<path d="M${ox},${oy} A${r},${r} 0 0 1 ${px},${py}" fill="none" stroke="#7fd16b" stroke-width="22"/>`;
  for (let i = -10; i <= 10; i++) {
    const v = i / 10 * range, [x1, y1] = pt(v, r - 18), [x2, y2] = pt(v, r - (i % 5 === 0 ? 34 : 26));
    h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#cfb99b" stroke-width="${i % 5 === 0 ? 2.5 : 1.2}"/>`;
    if (i % 5 === 0) { const [tx, ty] = pt(v, r - 52); h += `<text x="${tx}" y="${ty + 5}" text-anchor="middle" font-size="15" fill="#cfb99b">${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v), range < 10 ? 1 : 0).replace(",0", "")}</text>`; }
  }
  h += `<text x="${cx}" y="${cy - 70}" text-anchor="middle" font-size="15" fill="#cfb99b">${unit}</text>`;
  h += `<text x="28" y="245" font-size="15" fill="#cfb99b">pes</text><text x="372" y="245" text-anchor="end" font-size="15" fill="#cfb99b">tiz</text>`;
  h += `<g id="needle" transform="rotate(0 ${cx} ${cy})" opacity=".35"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r + 8}" stroke="#f06a4a" stroke-width="5" stroke-linecap="round"/></g>`;
  h += `<circle cx="${cx}" cy="${cy}" r="13" fill="#f4efe4"/></svg>`;
  return h;
}
let needleA = 0;
function setNeedle(v, range, live) {
  const g = $("#needle"); if (!g) return;
  const target = Math.max(-1, Math.min(1, v / range)) * 70;
  needleA += (target - needleA) * 0.45;
  g.setAttribute("transform", `rotate(${needleA} 200 220)`);
  g.setAttribute("opacity", live ? 1 : .35);
}

/* ---------- AKORT ---------- */
let lock = -1;
/* duyulan ses: perde + Batı adı + Hz, ve son çalınanlar listesi */
const hist = []; let hCand = null, hLast = null;
const histChip = (h, i) => `<button class="hchip" data-hi="${i}" title="${fmt(h.f)} Hz · tekrar çal"><b>${h.p}</b><span>${h.sol} · ${h.w}</span></button>`;
function showHeard(f) {
  const P = $("#hPerde"); if (!P) return;
  const els = ["hPerde", "hPerde2", "hWest", "hWest2", "hHz", "hHz2"].map(id => $("#" + id));
  if (!f) { els.forEach(e => e.classList.add("dim")); hCand = null; hLast = null; return; }
  els.forEach(e => e.classList.remove("dim"));
  const r = nearest(kf(f)), w = westOf(f), oct = r.m < 0 ? " (pes)" : r.m > 0 ? " (tiz)" : "";
  els[0].textContent = r.n.n + oct;
  els[1].textContent = `yazılışı ${U.trLong(r.n)} · ${sign(r.d)}${fmt(Math.abs(r.d), 1)} koma`;
  els[2].textContent = `${w.sol} · ${w.name}`;
  els[3].textContent = Math.abs(w.c) < 3 ? "tam eşit düzen notası" : `${w.c > 0 ? "+" : "−"}${Math.abs(w.c)} sent ${w.c > 0 ? "tiz" : "pes"}`;
  els[4].textContent = fmt(f) + " Hz";
  els[5].textContent = `perdenin yeri: ${fmt(fk(r.n.k + 53 * r.m))} Hz`;
  /* aynı ses ~0,15 sn sürerse listeye ekle; ses kesilmeden aynı nota tekrar eklenmez */
  const key = r.n.n + r.m, now = performance.now();
  if (!hCand || hCand.key !== key) { hCand = { key, t: now }; return; }
  if (now - hCand.t < 150 || hLast === key) return;
  hLast = key;
  hist.unshift({ p: r.n.n + oct, sol: w.sol, w: w.name, f: fk(r.n.k + 53 * r.m) }); if (hist.length > 14) hist.pop();
  const L = $("#hList"); if (L) { L.innerHTML = hist.map(histChip).join(""); bindHist(); }
}
function bindHist() { $$(".hchip").forEach(b => b.onclick = () => A.pluck(hist[+b.dataset.hi].f)); }
function renderAkort() {
  const cs = courses(), tel = st.tmode === "tel";
  view.innerHTML = `
    <h1>Akort</h1>
    <p class="lead">Mikrofonu açın ve bir tel çalın. Tel modunda en yakın teli bulur, perde modunda sapın neresine bastığınızı koma hassasiyetinde gösterir. Çaldığınız her sesin perde adı, Batı adı ve frekansı aşağıda görünür.</p>
    <div class="row">${profileSelect()}
      <div class="seg" role="group" aria-label="Mod"><button id="tmTel" aria-pressed="${tel}">Tel akordu</button><button id="tmPerde" aria-pressed="${!tel}">Perde modu</button></div>
      <button class="btn ${D.on ? "on" : ""}" id="mic">${D.on ? "■ Mikrofonu kapat" : "● Mikrofonu aç"}</button>
    </div>
    <div class="tuner">
      <div>${tel ? gaugeSVG(50, "sent", 3) : gaugeSVG(2, "koma", 0.25)}</div>
      <div><p class="huge" id="tName">—</p><p class="dev" id="tDev">${D.on ? "Bir tel çalın" : "Mikrofon kapalı"}</p><p class="hint" id="tHint"></p><p class="small" id="tHz"></p></div>
    </div>
    ${tel ? `<div class="strings" role="group" aria-label="Teller"><button class="str" data-i="-1" aria-pressed="${lock < 0}"><b>Otomatik</b><span>en yakın tel</span></button>
      ${cs.map(c => `<button class="str" data-i="${c.i}" aria-pressed="${lock === c.i}"><b>${c.no}. ${c.name}</b><span>${fmt(c.hz)} Hz</span></button>`).join("")}</div>
      <p class="small">Bir tele tıklarsanız o telin sesini çalar ve göstergeyi o tele kilitler.</p>` : ""}
    <div class="heard" aria-live="polite">
      <h2>Duyulan ses</h2>
      <div class="hbox"><span>Türk müziği perdesi</span><b id="hPerde">—</b><i id="hPerde2"></i></div>
      <div class="hbox"><span>Batı müziği</span><b id="hWest">—</b><i id="hWest2"></i></div>
      <div class="hbox"><span>Frekans</span><b id="hHz">—</b><i id="hHz2"></i></div>
      <div class="hhist"><span class="small">Son çalınanlar</span><div id="hList">${hist.map(histChip).join("") || '<em class="small">Henüz ses yok</em>'}</div></div>
    </div>
    <div class="micbar"><span class="small">Giriş seviyesi</span><div class="level"><i id="lvl"></i></div><span class="small err" id="merr"></span></div>`;
  bindProfile(renderAkort); bindHist();
  $("#tmTel").onclick = () => { st.tmode = "tel"; save(); renderAkort(); };
  $("#tmPerde").onclick = () => { st.tmode = "perde"; save(); renderAkort(); };
  $$(".str").forEach(b => b.onclick = () => {
    const i = +b.dataset.i; lock = (i === lock) ? -1 : i;
    if (i >= 0) A.pluck(cs[i].hz);
    $$(".str").forEach(x => x.setAttribute("aria-pressed", +x.dataset.i === lock || (lock < 0 && x.dataset.i === "-1")));
  });
  $("#mic").onclick = async () => {
    if (D.on) { D.stop(); renderAkort(); return; }
    const ok = await D.start(onTune);
    if (!ok) { $("#merr").textContent = "Mikrofon açılamadı. Windows ayarlarında mikrofon iznini kontrol edin."; return; }
    renderAkort();
  };
  if (D.on) D.cb = onTune;
  leave = () => { D.stop(); };
}
function onTune(f, rms) {
  const lvl = $("#lvl"); if (lvl) lvl.style.width = Math.min(100, rms * 500) + "%";
  const nm = $("#tName"), dv = $("#tDev"), hn = $("#tHint"), hz = $("#tHz");
  if (!nm) return;
  const tel = st.tmode === "tel";
  showHeard(f);
  if (!f) { setNeedle(0, 1, false); hn.textContent = ""; hn.className = "hint"; return; }
  if (tel) {
    const cs = courses();
    let t = lock >= 0 ? cs[lock] : cs.reduce((b, c) => Math.abs(Math.log2(f / c.hz)) < Math.abs(Math.log2(f / b.hz)) ? c : b);
    const c = 1200 * Math.log2(f / t.hz);
    nm.textContent = `${t.no}. ${t.name}`;
    dv.textContent = `${sign(c)}${fmt(Math.abs(c))} sent · ${sign(c)}${fmt(Math.abs(c) / KOMA, 2)} koma`;
    const ok = Math.abs(c) <= 3;
    hn.textContent = ok ? "Tam akortta ✓" : Math.abs(c) > 150 ? "Bu tele uzak: doğru teli çaldığınızdan emin olun" : c < 0 ? "Pes: burguyu sıkın" : "Tiz: burguyu gevşetin";
    hn.className = "hint" + (ok ? " ok" : "");
    hz.textContent = `Duyulan ${fmt(f)} Hz · hedef ${fmt(t.hz)} Hz`;
    setNeedle(c, 50, true);
    $$(".str").forEach(b => b.classList.toggle("hit", ok && +b.dataset.i === t.i));
  } else {
    const r = nearest(kf(f));
    nm.textContent = r.n.n + (r.m < 0 ? " (pes oktav)" : r.m > 0 ? " (tiz oktav)" : "");
    dv.textContent = `${U.trLong(r.n)} · ${sign(r.d)}${fmt(Math.abs(r.d), 2)} koma`;
    const ok = Math.abs(r.d) <= 0.25;
    hn.textContent = ok ? "Perde yerinde ✓" : r.d < 0 ? "Biraz pes: parmağı gövdeye doğru kaydırın" : "Biraz tiz: parmağı eşiğe doğru kaydırın";
    hn.className = "hint" + (ok ? " ok" : "");
    hz.textContent = `Duyulan ${fmt(f)} Hz · ${r.n.n} ${fmt(fk(r.n.k + 53 * r.m))} Hz`;
    setNeedle(r.d, 2, true);
  }
}

/* ---------- PERDELER (sap) ---------- */
const F = 0.36;
function drawNeck(svg) {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
  const L = 168, nut = L, end = W - 22, x = f => nut + f / F * (end - nut);
  const top = 58, bot = H - 64, sp = (bot - top) / 5, cs = courses(), m = mk();
  const jx = x(1 / 3), C = { tq: "#2bb3a3", coral: "#f06a4a", pearl: "#f4efe4", mute: "#7a5a43", ink: "#f7ecd9", dark: "#06231f" };
  let h = `<defs><linearGradient id="spr" x1="0" x2="1"><stop offset="0" stop-color="#c99f5f"/><stop offset=".4" stop-color="#e3c38a"/><stop offset="1" stop-color="#d8b273"/></linearGradient>
   <linearGradient id="eb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a12"/><stop offset=".5" stop-color="#150d09"/><stop offset="1" stop-color="#0c0705"/></linearGradient>
   <linearGradient id="bone" x1="0" x2="1"><stop offset="0" stop-color="#fff8ea"/><stop offset="1" stop-color="#cdbd9e"/></linearGradient></defs>`;
  const bx = jx - 6, R = H * 1.25;
  h += `<path d="M${bx + R * .18},-10 C${bx - 20},${H * .2} ${bx - 20},${H * .8} ${bx + R * .18},${H + 10} L${W + 10},${H + 10} L${W + 10},-10Z" fill="url(#spr)"/>`;
  h += `<path d="M${bx + R * .18},-10 C${bx - 20},${H * .2} ${bx - 20},${H * .8} ${bx + R * .18},${H + 10}" fill="none" stroke="#5b331c" stroke-width="5"/>`;
  const t0 = top - 26, b0 = bot + 26, t1 = top - 40, b1 = bot + 40;
  h += `<path d="M${nut},${t0} L${end + 16},${t1} L${end + 16},${b1} L${nut},${b0}Z" fill="url(#eb)"/>`;
  h += `<path d="M${nut},${b0} L${end + 16},${b1}" stroke="#000" stroke-opacity=".5" stroke-width="3"/><path d="M${nut},${t0} L${end + 16},${t1}" stroke="#4a2e1f" stroke-width="2"/>`;
  h += `<path d="M${nut},${t0 - 6} L${nut - 26},${t0 + 6} L${nut - 26},${b0 - 6} L${nut},${b0 + 6}Z" fill="#3b2216"/><rect x="${nut - 7}" y="${t0 - 4}" width="9" height="${b0 - t0 + 8}" rx="3" fill="url(#bone)"/>`;
  for (let cm = 0; cm <= Math.floor(F * U.SCALE_CM); cm++) {
    const xx = x(cm / U.SCALE_CM), big = cm % 2 === 0;
    h += `<line x1="${xx}" y1="${H - 30}" x2="${xx}" y2="${H - (big ? 20 : 25)}" stroke="${C.ink}" stroke-opacity=".55"/>`;
    if (big && cm > 0 && cm % 4 === 0) h += `<text x="${xx}" y="${H - 5}" text-anchor="middle" font-size="13" fill="${C.ink}" fill-opacity=".8">${cm} cm</text>`;
  }
  h += `<text x="${jx}" y="${t1 - 10}" text-anchor="middle" font-size="13" fill="#3b2216" font-weight="700">sap–gövde birleşimi</text>`;
  h += `<text x="${nut}" y="22" font-size="14" fill="${C.ink}" fill-opacity=".85">Eşik → tize doğru</text>`;
  cs.forEach(c => {
    const y = top + c.i * sp, dbl = c.no < 6, col = c.no >= 4 ? "#c8c3bb" : "#efe6d4", sw = c.no >= 4 ? 1.8 : 1.3;
    h += `<g class="strg" data-s="${c.i}">` + (dbl ? `<line x1="${nut - 26}" y1="${y - 2.6}" x2="${W}" y2="${y - 2.6}" stroke="${col}" stroke-width="${sw}"/><line x1="${nut - 26}" y1="${y + 2.6}" x2="${W}" y2="${y + 2.6}" stroke="${col}" stroke-width="${sw}"/>`
      : `<line x1="${nut - 26}" y1="${y}" x2="${W}" y2="${y}" stroke="${col}" stroke-width="2.4"/>`) + `</g>`;
    const on = c.perde, r = on ? role(on, m) : "out", fill = r === "durak" ? C.coral : r === "guclu" ? C.pearl : r === "in" ? C.tq : "#4a2c1d", tc = r === "out" ? C.ink : C.dark;
    h += `<g class="pill" ${on ? `data-k="${on.k}"` : `data-hz="${c.hz}"`} data-s="${c.i}" tabindex="0" role="button" aria-label="${c.no}. tel açık">
      <rect x="8" y="${y - 27}" width="${L - 44}" height="54" rx="10" fill="${fill}" ${on && st.sel === on.n ? `stroke="${C.pearl}" stroke-width="3"` : ""}/>
      <text x="18" y="${y - 9}" font-size="14" font-weight="700" fill="${tc}">${c.no}. ${c.name}</text>
      <text x="18" y="${y + 6}" font-size="13" fill="${tc}" fill-opacity=".85">açık tel · ${c.short}</text>
      <text x="18" y="${y + 21}" font-size="12.5" font-weight="700" fill="${tc}" fill-opacity=".9">${fmt(c.hz)} Hz · ${westTxt(c.hz)}</text></g>`;
    U.notes.forEach(n => {
      const dk = n.k - c.k; if (dk <= 0.05) return;
      const fr = 1 - Math.pow(2, -dk / 53); if (fr > F) return;
      const r = role(n, m), xx = x(fr), sel = st.sel === n.n;
      if (st.pmode === "makam" && r === "out") return;
      if (r === "out" && !n.nat) { h += `<g class="pill" data-k="${n.k}" data-s="${c.i}"><title>${n.n} · ${U.trLong(n)} · ${fmt(fk(n.k))} Hz · ${westTxt(fk(n.k))}</title><circle cx="${xx}" cy="${y}" r="${sel ? 8 : 5.5}" fill="#8a6a50" stroke="${sel ? C.pearl : "#1a0f0a"}" stroke-width="${sel ? 3 : 1.5}"/></g>`; return; }
      const fill = r === "durak" ? C.coral : r === "guclu" ? C.pearl : r === "in" ? C.tq : C.mute, tc = r === "out" ? C.ink : C.dark, w = 76;
      h += `<g class="pill" data-k="${n.k}" data-s="${c.i}" tabindex="0" role="button" aria-label="${n.n}, ${U.trLong(n)}, ${fmt(fk(n.k))} Hz, ${westTxt(fk(n.k))}, ${c.no}. tel">
        <rect x="${xx - w / 2}" y="${y - 32}" width="${w}" height="64" rx="12" fill="${fill}" stroke="${sel ? C.pearl : "#120a06"}" stroke-width="${sel ? 3.5 : 1.5}"/>
        <text x="${xx}" y="${y - 15}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${tc}">${n.n.replace(/^Tiz /, "T. ")}</text>
        <text x="${xx}" y="${y - 1}" text-anchor="middle" font-size="12.5" fill="${tc}" fill-opacity=".85">${U.trShort(n)}</text>
        <text x="${xx}" y="${y + 13}" text-anchor="middle" font-size="12" font-weight="700" fill="${tc}" fill-opacity=".9">${fmt(fk(n.k))} Hz</text>
        <text x="${xx}" y="${y + 27}" text-anchor="middle" font-size="12" fill="${tc}" fill-opacity=".9">${westTxt(fk(n.k))}</text></g>`;
    });
  });
  svg.innerHTML = h;
}
function noteCard(n) {
  const pos = courses().map(c => {
    const dk = n.k - c.k; if (dk < -0.05) return null; const fr = 1 - Math.pow(2, -Math.max(0, dk) / 53); if (fr > F) return null;
    return `<li>${c.no}. tel (${c.name}): ${Math.abs(dk) < 0.05 ? "açık tel" : `<span class="nw">${fmt(fr * U.SCALE_CM)} cm</span>`}</li>`;
  }).filter(Boolean);
  const used = U.MAKAM.filter(m => m.d.includes(n.n));
  return `<p class="big">${n.n}</p><p class="sub"><b>${U.trLong(n)}</b></p>
    <dl><dt>İşaret</dt><dd>${U.trTerm(n)}</dd>
      <dt>Rast'tan uzaklık</dt><dd>${n.k - 53 >= 0 ? n.k - 53 : "−" + (53 - n.k)} koma</dd>
      <dt>Frekans</dt><dd class="nw">${fmt(fk(n.k))} Hz (${U.AHENK.find(a => a.id === st.ahenk).n})</dd>
      <dt>Batı adı</dt><dd class="nw">${westTxt(fk(n.k))}${Math.abs(westOf(fk(n.k)).c) >= 5 ? " (en yakın nota ve sapması)" : ""}</dd>
      <dt>Udda yeri</dt><dd>${pos.length ? `<ul style="margin:0;padding-left:18px">${pos.join("")}</ul>` : "Bu akortta sapın gösterilen kısmında yok."}</dd>
      <dt>Makamlar</dt><dd><div class="mk">${used.length ? used.map(m => `<button data-m="${m.n}">${m.n}</button>`).join("") : "Listedeki makamlarda kullanılmıyor."}</div></dd></dl>
    <div class="btns"><button class="btn alt" id="hear">▶ Sesini dinle</button></div>`;
}
function renderPerde() {
  const m = mk();
  view.innerHTML = `
    <h1>Perdeler</h1>
    <p class="lead">Udun sapında perdelerin gerçek yerleri. Bir perdeye tıklayın: adını, nota karşılığını ve sesini öğrenin. Her perdenin altında seçili ahenkteki frekansı (Hz) ve batı müziğindeki adı (ör. B3, C#4) yazar; arada kalan perdelerde en yakın nota ile sent sapması (¢) gösterilir.</p>
    <div class="row">${profileSelect()}
      <div class="seg" role="group" aria-label="Gösterim"><button id="pmM" aria-pressed="${st.pmode === "makam"}">Makam perdeleri</button><button id="pmA" aria-pressed="${st.pmode === "all"}">Tüm perdeler</button></div></div>
    <div class="mlist" style="margin-top:14px">${U.MAKAM.map(x => `<button class="chip" aria-pressed="${x.n === st.makam}" data-m="${x.n}">${x.n}</button>`).join("")}</div>
    <div class="neckwrap"><div class="fig"><svg id="neck" role="img" aria-label="Ud sapı"></svg></div></div>
    <div class="legend"><span><i style="background:var(--coral)"></i>Durak</span><span><i style="background:var(--pearl)"></i>Güçlü</span><span><i style="background:var(--tq)"></i>Makamın diğer perdeleri</span><span><i style="background:#7a5a43"></i>Makam dışı</span><span>Kısa yazım: Si b1 = Si 1 koma bemol · ölçüler 58,5 cm tel boyu içindir</span></div>
    <div class="grid2"><div class="card" id="nc"></div>
      <div class="card"><h2>${m.n}</h2><div class="meta"><span>Durak: <b>${m.durak}</b></span><span>Güçlü: <b>${m.guclu}</b></span></div>
        <p class="note" style="margin-top:0">${m.d.map(x => x).join(" · ")}</p>
        <div class="btns"><button class="btn" id="pUp">▶ Diziyi çal</button><button class="btn alt" id="toM">Makam ayrıntıları</button></div></div></div>
    <h2 style="margin-top:28px">Perde cetveli</h2>
    <p class="lead">Bir tam ses 9 komadır (1 koma ≈ 22,6 sent). Açık renkli adlar doğal perdeler, yeşil zeminliler seçili makamın perdeleridir. Sağdaki frekanslar seçili ahenge göredir.</p>
    <div class="table" id="tbl"></div>`;
  const svg = $("#neck");
  const redraw = () => {
    drawNeck(svg);
    $("#nc").innerHTML = noteCard(U.byName[st.sel]);
    $("#hear").onclick = () => playNote(U.byName[st.sel]);
    $$("#nc [data-m]").forEach(b => b.onclick = () => { st.makam = b.dataset.m; save(); renderPerde(); });
    const T = [["Kaba bölge", 0], ["Orta bölge", 1], ["Tiz bölge", 2]];
    $("#tbl").innerHTML = T.map(([t, o]) => `<div><h3>${t}</h3>${U.notes.filter(n => n.o === o).map(n =>
      `<button class="prow ${n.nat ? "nat" : ""} ${m.d.includes(n.n) ? "in" : ""} ${st.sel === n.n ? "on" : ""}" data-n="${n.n}"><b>${n.n}</b><span>${U.trLong(n)}</span><span class="hz">${fmt(fk(n.k))} Hz · ${westOf(fk(n.k)).name}</span></button>`).join("")}</div>`).join("");
    $$("#tbl .prow").forEach(b => b.onclick = () => sel(b.dataset.n));
  };
  const sel = name => { st.sel = name; save(); redraw(); playNote(U.byName[name]); };
  const act = el => {
    if (!el) return;
    if (el.dataset.hz) A.pluck(+el.dataset.hz); else sel(U.byK[el.dataset.k].n);
    const s = svg.querySelector(`.strg[data-s="${el.dataset.s}"]`); if (s) { s.classList.remove("vib"); void s.getBBox(); s.classList.add("vib"); }
  };
  svg.onclick = e => act(e.target.closest("[data-k],[data-hz]"));
  svg.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e.target.closest("[data-k],[data-hz]")); } };
  const ro = new ResizeObserver(() => drawNeck(svg)); ro.observe(svg);
  leave = () => ro.disconnect();
  bindProfile(renderPerde);
  $("#pmM").onclick = () => { st.pmode = "makam"; save(); renderPerde(); };
  $("#pmA").onclick = () => { st.pmode = "all"; save(); renderPerde(); };
  $$(".mlist .chip").forEach(b => b.onclick = () => { st.makam = b.dataset.m; if (!mk().d.includes(st.sel)) st.sel = mk().durak; save(); renderPerde(); });
  $("#pUp").onclick = () => playSeq(m.d, false, n => { st.sel = n.n; redraw(); });
  $("#toM").onclick = () => go("makam");
  redraw();
}

/* ---------- MAKAMLAR ---------- */
function stairHTML(m, opts = {}) {
  const list = m.d.map(x => U.byName[x]), base = list[0].k, span = list[list.length - 1].k - base;
  return `<div class="stairwrap"><div class="stair">${list.map((n, i) => {
    const hgt = 62 + (n.k - base) / span * 150, iv = i ? n.k - list[i - 1].k : null;
    const cls = [n.n === m.durak ? "durak" : n.n === m.guclu ? "guclu" : "", opts.on === n.n ? "on" : "", opts.done && i < opts.done ? "done" : ""].join(" ");
    return `<button class="step ${cls}" style="height:${hgt}px" data-n="${n.n}">${iv ? `<em>+${iv}</em>` : ""}<b>${n.n}</b><span>${U.trLong(n)}</span></button>`;
  }).join("")}</div></div>`;
}
/* ---------- seyir taksimi ---------- */
const tk = { timer: 0, on: false, gen: 0 };
function parseTaksim(s) {
  const out = [];
  s.split("|").forEach((ph, pi) => ph.split(",").forEach((t, j, a) => {
    const [n, d] = t.split(":"); out.push({ i: out.length, n: U.byName[n], d: +(d || 1), ph: pi, end: j === a.length - 1 });
  }));
  return out;
}
function stopTaksim() {
  clearInterval(tk.timer); tk.on = false; tk.gen++;
  const b = $("#tkPlay"); if (b) b.textContent = "▶ Taksimi dinle";
  $$("#tks .tn.on").forEach(x => x.classList.remove("on"));
}
function playTaksim(seq, onNote) {
  stopTaksim();
  const a = A.ctx(), UNIT = 0.34, gen = tk.gen; let t = a.currentTime + 0.12, i = 0;
  tk.on = true; const b = $("#tkPlay"); if (b) b.textContent = "■ Durdur";
  const tick = () => {
    if (!$("#tks")) return stopTaksim();
    while (i < seq.length && t < a.currentTime + 0.2) {
      const x = seq[i], first = i === 0 || seq[i - 1].end;
      A.pluck(fk(x.n.k), t, (first || x.d >= 2 ? 0.36 : 0.27) * (0.92 + Math.random() * 0.12), courseOf(x.n.k));
      setTimeout(() => { if (tk.on && tk.gen === gen) onNote(x); }, Math.max(0, (t - a.currentTime) * 1000));
      /* serbest (usulsüz) çalış: süreler hafifçe esnetilir, cümle sonlarında nefes payı */
      t += x.d * UNIT * (0.94 + Math.random() * 0.12) + (x.end ? 0.5 : 0);
      i++;
    }
    if (i >= seq.length && a.currentTime > t) stopTaksim();
  };
  tick(); tk.timer = setInterval(tick, 40);
}
function renderMakam() {
  stopTaksim();
  const m = mk(), z = (window.UD_NAZ || {})[m.n], seq = z ? parseTaksim(z.t) : [];
  const eserler = (window.UD_ESER || {})[m.n] || [];
  const phrases = []; seq.forEach(x => (phrases[x.ph] = phrases[x.ph] || []).push(x));
  const tnCls = x => [x.n.n === m.durak ? "durak" : x.n.n === m.guclu ? "guclu" : "", x.d >= 2 ? "long" : ""].join(" ");
  view.innerHTML = `
    <h1>Makamlar</h1>
    <p class="lead">${U.MAKAM.length} makamın dizisi, durağı, güçlüsü ve yapısı. Basamaklara tıklayarak perdeleri tek tek dinleyin.</p>
    <div class="mlist">${U.MAKAM.map(x => `<button class="chip" aria-pressed="${x.n === st.makam}" data-m="${x.n}">${x.n}</button>`).join("")}</div>
    <div class="card">
      <h2>${m.n} makamı</h2>
      <div class="meta"><span>Durak: <b>${m.durak}</b> (${U.trLong(U.byName[m.durak])})</span><span>Güçlü: <b>${m.guclu}</b> (${U.trLong(U.byName[m.guclu])})</span>${m.seyir ? `<span>Seyir: <b>${m.seyir}</b></span>` : ""}</div>
      <div class="meta"><span>Yapı: <b>${m.yapi}</b></span></div>
      <div id="stair">${stairHTML(m)}</div>
      <p class="note">Basamakların üstündeki sayılar aralıkların koma değeridir: 9 tam ses (tanini), 8 küçük tanini, 5 küçük mücennep, 4 bakiye, 12–13 artık ikili. ${m.not}</p>
      <div class="btns"><button class="btn" id="up">▶ Çıkıcı çal</button><button class="btn alt" id="down">▶ İnici çal</button><button class="btn alt" id="dur">▶ Durağı dinle</button><button class="btn alt" id="neck">Sapta göster</button><button class="btn alt" id="mesk">Bu makamla meşk et</button></div>
    </div>
    ${z ? `<div class="grid2" style="margin-top:20px">
      <div class="card naz"><h3>Nazariyat</h3>${z.p.map(p => `<p>${p}</p>`).join("")}</div>
      <div class="card"><h3>Seyir taksimi</h3>
        <p class="small" style="margin:0 0 6px">Makamın seyrini gösteren kısa bir örnek (yaklaşık ${Math.round(seq.reduce((s, x) => s + x.d * 0.34 + (x.end ? 0.5 : 0), 0))} sn). Her satır bir cümledir; cümleler asma kararla, sonuncusu durakta kararla biter. Perdelere tek tek tıklayarak da dinleyebilirsiniz.</p>
        <div id="tks">${phrases.map((ph, pi) => `<div class="tph"><span class="tpn">${pi + 1}.</span>${ph.map(x => `<button class="tn ${tnCls(x)}" data-i="${x.i}" title="${U.trLong(x.n)} · ${fmt(fk(x.n.k))} Hz">${x.n.n}</button>`).join("")}</div>`).join("")}</div>
        <div class="btns"><button class="btn" id="tkPlay">▶ Taksimi dinle</button></div>
        <p class="small" style="margin:10px 0 0">Kalın yazılanlar uzun tutulan seslerdir. Kırmızı: durak, beyaz: güçlü.</p></div></div>` : ""}
    ${eserler.length ? `<div class="card eserler" style="margin-top:20px"><h3>Eserler</h3>
      ${eserler.map((e, i) => `<div class="eser"><div><b>${e.ad}</b><span>${e.besteci} · ${e.form} · ${e.usul}</span></div><button class="btn alt" data-e="${i}">♪ Nota</button></div>`).join("")}
      <p class="small" style="margin:12px 0 0">Notaya tıklayın: nota açılır, ▶ ile çalınır ve çalınan nota yuvarlak içinde takip edilir. Notalar SymbTr arşivinden alınmıştır (Karaosmanoğlu, 2012; MTG – Universitat Pompeu Fabra), CC BY-NC-SA 4.0 lisanslıdır: kaynak gösterilerek, ticari olmayan amaçla paylaşılabilir.</p></div>` : ""}
    <p class="small" style="margin-top:14px">Dizi ve yapı bilgileri Arel–Ezgi–Uzdilek sistemine göre özetlenmiştir; bazı makamların seyri ve inişte değişen perdeleri için bir hocaya ya da kaynak kitaba danışın.</p>`;
  const bindSteps = () => $$("#stair .step").forEach(b => b.onclick = () => { playNote(U.byName[b.dataset.n]); light(b.dataset.n); });
  const light = name => { $("#stair").innerHTML = stairHTML(m, { on: name }); bindSteps(); };
  bindSteps();
  $$(".mlist .chip").forEach(b => b.onclick = () => { st.makam = b.dataset.m; save(); renderMakam(); });
  $("#up").onclick = () => playSeq(m.d, false, n => light(n.n));
  $("#down").onclick = () => playSeq(m.d, true, n => light(n.n));
  $("#dur").onclick = () => { playNote(U.byName[m.durak]); light(m.durak); };
  $("#neck").onclick = () => { if (!m.d.includes(st.sel)) st.sel = m.durak; st.pmode = "makam"; go("perde"); };
  $("#mesk").onclick = () => { st.meskMakam = m.n; go("mesk"); };
  if (z) {
    const mark = x => { $$("#tks .tn.on").forEach(e => e.classList.remove("on")); const e = $(`#tks .tn[data-i="${x.i}"]`); if (e) e.classList.add("on"); light(x.n.n); };
    $("#tkPlay").onclick = () => tk.on ? stopTaksim() : playTaksim(seq, mark);
    $$("#tks .tn").forEach(e => e.onclick = () => { const x = seq[+e.dataset.i]; stopTaksim(); playNote(x.n); mark(x); });
  }
  $$(".eserler [data-e]").forEach(b => b.onclick = () => { stopTaksim(); window.NOTA.open(eserler[+b.dataset.e], { fk, A, courses, nearest: k => nearest(k), westOf, fmt }); });
}

/* ---------- USUL ---------- */
const us = { on: false, i: 0, next: 0, timer: 0 };
function renderUsul() {
  const u = U.USUL.find(x => x.n === st.usul) || U.USUL[0];
  const pat = () => st.pat[u.n] || u.p;
  const W = { D: "Düm", T: "Tek", K: "Ke", ".": "·" };
  view.innerHTML = `
    <h1>Usul</h1>
    <p class="lead">Usulü seçin, hızı ayarlayın ve çalın. Kutulara tıklayarak düm, tek ve ke vuruşlarını değiştirebilirsiniz.</p>
    <div class="mlist">${U.USUL.map(x => `<button class="chip" aria-pressed="${x.n === u.n}" data-u="${x.n}">${x.n} <span class="small">${x.z}/${x.b}</span></button>`).join("")}</div>
    <div class="card">
      <h2>${u.n} · ${u.z}/${u.b}</h2>
      <div class="beats" id="beats" style="grid-template-columns:repeat(${u.z},minmax(0,1fr))"></div>
      <div class="tempo"><button class="btn ${us.on ? "on" : ""}" id="play">${us.on ? "■ Durdur" : "▶ Başlat"}</button>
        <span class="bpm" id="bpmv">${st.bpm}</span><span class="small">zaman / dakika</span>
        <input type="range" id="bpm" min="30" max="260" value="${st.bpm}" aria-label="Hız">
        <button class="btn alt" id="reset">Kalıbı sıfırla</button></div>
      <p class="note">Kalın ses düm, ince ses tek, hafif ince ses ke'dir; ilk zaman vurgulanır. Usullerin burada temel kalıpları vardır; hocanızın kullandığı kalıp farklıysa kutulara tıklayıp değiştirin, değişiklik saklanır.</p>
    </div>`;
  const beats = () => { $("#beats").innerHTML = [...pat()].map((c, i) => `<button class="beat ${c === "." ? "" : c}" data-i="${i}"><b>${W[c]}</b><span class="small">${i + 1}</span></button>`).join("");
    $$("#beats .beat").forEach(b => b.onclick = () => { const p = [...pat()], ord = ["D", "T", "K", "."]; p[+b.dataset.i] = ord[(ord.indexOf(p[+b.dataset.i]) + 1) % 4]; st.pat[u.n] = p.join(""); save(); beats(); }); };
  beats();
  const hl = i => $$("#beats .beat").forEach((b, j) => b.classList.toggle("now", i === j));
  const sched = () => {
    const a = A.ctx();
    while (us.next < a.currentTime + 0.12) {
      const p = pat(), i = us.i % p.length, c = p[i], when = us.next;
      if (c !== ".") A.drum(c, when, i === 0);
      setTimeout(() => hl(i), Math.max(0, (when - a.currentTime) * 1000));
      us.next += 60 / st.bpm; us.i = i + 1;
    }
  };
  const stop = () => { us.on = false; clearInterval(us.timer); hl(-1); };
  $("#play").onclick = () => {
    if (us.on) { stop(); } else { const a = A.ctx(); us.on = true; us.i = 0; us.next = a.currentTime + 0.08; us.timer = setInterval(sched, 25); }
    const b = $("#play"); b.textContent = us.on ? "■ Durdur" : "▶ Başlat"; b.classList.toggle("on", us.on);
  };
  $("#bpm").oninput = e => { st.bpm = +e.target.value; $("#bpmv").textContent = st.bpm; save(); };
  $("#reset").onclick = () => { delete st.pat[u.n]; save(); beats(); };
  $$(".mlist .chip").forEach(b => b.onclick = () => { stop(); st.usul = b.dataset.u; save(); renderUsul(); });
  leave = stop;
}

/* ---------- MEŞK ---------- */
const ms = { target: null, hold: 0, t0: 0, times: [], idx: 0, down: false, q: null, answered: false, done: false };
function renderMesk() {
  const m = U.MAKAM.find(x => x.n === st.meskMakam) || U.MAKAM[0];
  const S = st.stats, pct = a => a[1] ? Math.round(a[0] / a[1] * 100) + "%" : "—";
  const tabs = [["bul", "Perde bul"], ["dizi", "Diziyi çal"], ["kulak", "Kulak eğitimi"]];
  view.innerHTML = `
    <h1>Meşk</h1>
    <p class="lead">Perde bul ve Diziyi çal alıştırmaları mikrofonla sizi dinler; doğru perdeye bastığınızda ilerler. Kulak eğitimi yalnızca dinleyerek yapılır.</p>
    <div class="row">
      <div class="seg" role="group" aria-label="Alıştırma">${tabs.map(([id, t]) => `<button data-t="${id}" aria-pressed="${st.mesk === id}">${t}</button>`).join("")}</div>
      <select id="mm" aria-label="Makam">${U.MAKAM.map(x => `<option ${x.n === m.n ? "selected" : ""}>${x.n}</option>`).join("")}</select>
      ${st.mesk !== "kulak" ? `<select id="tol" aria-label="Hassasiyet"><option value="0.5" ${st.tol == 0.5 ? "selected" : ""}>Hassas (±0,5 koma)</option><option value="1" ${st.tol == 1 ? "selected" : ""}>Normal (±1 koma)</option><option value="1.5" ${st.tol == 1.5 ? "selected" : ""}>Rahat (±1,5 koma)</option></select>
      <label class="small"><input type="checkbox" id="oct" ${st.oct ? "checked" : ""}> Oktav fark etmez</label>` : ""}
    </div>
    <div class="score"><div><b>${S.bul[0]}</b>perde bulundu</div><div><b>${pct(S.kulak)}</b>kulak eğitimi başarısı (${S.kulak[1]} soru)</div><div><b>${S.dizi}</b>dizi tamamlandı</div></div>
    <div class="card" id="ex"></div>`;
  $$(".seg [data-t]").forEach(b => b.onclick = () => { D.stop(); st.mesk = b.dataset.t; save(); renderMesk(); });
  $("#mm").onchange = e => { D.stop(); st.meskMakam = e.target.value; save(); renderMesk(); };
  if ($("#tol")) { $("#tol").onchange = e => { st.tol = +e.target.value; save(); }; $("#oct").onchange = e => { st.oct = e.target.checked; save(); }; }
  leave = () => D.stop();
  ({ bul: exBul, dizi: exDizi, kulak: exKulak })[st.mesk](m);
}
const micBtn = () => `<button class="btn ${D.on ? "on" : ""}" id="mic">${D.on ? "■ Mikrofonu kapat" : "● Mikrofonu aç"}</button>`;
function bindMic(cb, re) {
  $("#mic").onclick = async () => {
    if (D.on) { D.stop(); re(); return; }
    if (!(await D.start(cb))) { $("#status").textContent = "Mikrofon açılamadı. Windows ayarlarında mikrofon iznini kontrol edin."; return; }
    re();
  };
  if (D.on) D.cb = cb;
}
function offset(kv, tk) { let d = kv - tk; if (st.oct) d -= 53 * Math.round(d / 53); return d; }
function meterHTML() { const band = st.tol / 3 * 50; return `<div class="meter"><s style="left:${50 - band}%;right:${50 - band}%"></s><i id="mi"></i></div><p class="small">Sol: pes · Orta: doğru · Sağ: tiz (±3 koma)</p>`; }
function setMeter(d) { const i = $("#mi"); if (i) i.style.left = (50 + Math.max(-1, Math.min(1, d / 3)) * 50) + "%"; }

function exBul(m) {
  const pick = () => { let n; do { n = U.byName[m.d[Math.floor(Math.random() * m.d.length)]]; } while (ms.target && n.n === ms.target.n && m.d.length > 1); ms.target = n; ms.hold = 0; ms.t0 = performance.now(); ms.done = false; };
  if (!ms.target || !m.d.includes(ms.target.n)) pick();
  const draw = () => {
    const avg = ms.times.length ? fmt(ms.times.reduce((a, b) => a + b, 0) / ms.times.length) + " sn" : "—";
    $("#ex").innerHTML = `<h2>Bu perdeyi çalın</h2>
      <p class="target">${ms.target.n}</p><p class="sub">${U.trLong(ms.target)}</p>
      ${meterHTML()}
      <p class="hint" id="status">${D.on ? "Dinliyorum…" : "Başlamak için mikrofonu açın."}</p>
      <div class="btns">${micBtn()}<button class="btn alt" id="lis">▶ Perdeyi dinle</button><button class="btn alt" id="nx">Başka perde</button></div>
      <p class="note">Ortalama bulma süresi: ${avg} (${ms.times.length} perde)</p>`;
    $("#lis").onclick = () => playNote(ms.target);
    $("#nx").onclick = () => { pick(); draw(); };
    bindMic(cb, draw);
  };
  const cb = f => {
    const s = $("#status"); if (!s || ms.done) return;
    if (!f) { ms.hold = 0; return; }
    const kv = kf(f), d = offset(kv, ms.target.k), r = nearest(kv);
    setMeter(d);
    if (Math.abs(d) <= st.tol) {
      ms.hold++; s.textContent = "Tuttun, biraz daha…"; s.className = "hint ok";
      if (ms.hold >= 6) {
        ms.done = true; st.stats.bul[0]++; st.stats.bul[1]++; ms.times.push((performance.now() - ms.t0) / 1000); save();
        s.textContent = "Doğru! ✓"; setTimeout(() => { if (st.view === "mesk" && st.mesk === "bul") { pick(); draw(); } }, 1200);
      }
    } else { ms.hold = 0; s.className = "hint"; s.textContent = `Duyulan: ${r.n.n} (${U.trShort(r.n)}) · hedeften ${sign(d)}${fmt(Math.abs(d))} koma`; }
  };
  draw();
}

function exDizi(m) {
  const seq = () => ms.down ? [...m.d].reverse() : m.d;
  const reset = () => { ms.idx = 0; ms.hold = 0; ms.t0 = 0; ms.done = false; };
  if (ms.dm !== m.n) { ms.dm = m.n; reset(); }
  const draw = () => {
    const s = seq(), cur = U.byName[s[Math.min(ms.idx, s.length - 1)]];
    const view = { ...m, d: ms.down ? [...m.d].reverse() : m.d };
    $("#ex").innerHTML = `<h2>${m.n} dizisini ${ms.down ? "inerek" : "çıkarak"} çalın</h2>
      <p class="sub">${ms.done ? "Dizi tamamlandı." : `Sıradaki: <b>${cur.n}</b> · ${U.trLong(cur)}`}</p>
      <div id="stair">${stairHTML(view, { done: ms.idx, on: ms.done ? null : cur.n })}</div>
      ${meterHTML()}
      <p class="hint" id="status">${ms.done ? `Tebrikler! ${fmt(ms.dt)} saniyede tamamladınız.` : D.on ? "Dinliyorum…" : "Başlamak için mikrofonu açın."}</p>
      <div class="btns">${micBtn()}<button class="btn alt" id="dir">${ms.down ? "Çıkarak çal" : "İnerek çal"}</button><button class="btn alt" id="rs">Baştan</button><button class="btn alt" id="lis">▶ Diziyi dinle</button></div>`;
    $("#dir").onclick = () => { ms.down = !ms.down; reset(); draw(); };
    $("#rs").onclick = () => { reset(); draw(); };
    $("#lis").onclick = () => playSeq(m.d, ms.down);
    $$("#stair .step").forEach(b => b.onclick = () => playNote(U.byName[b.dataset.n]));
    bindMic(cb, draw);
  };
  const cb = f => {
    const st_ = $("#status"); if (!st_ || ms.done) return;
    if (!f) { ms.hold = 0; return; }
    const s = seq(), t = U.byName[s[ms.idx]], kv = kf(f), d = offset(kv, t.k);
    setMeter(d);
    if (Math.abs(d) <= st.tol) {
      ms.hold++;
      if (ms.hold >= 5) {
        if (!ms.t0) ms.t0 = performance.now();
        ms.idx++; ms.hold = 0;
        if (ms.idx >= s.length) { ms.done = true; ms.dt = (performance.now() - ms.t0) / 1000; st.stats.dizi++; save(); }
        draw();
      }
    } else { ms.hold = 0; const r = nearest(kv); st_.className = "hint"; st_.textContent = `Duyulan: ${r.n.n} · ${t.n} için ${sign(d)}${fmt(Math.abs(d))} koma`; }
  };
  draw();
}

function exKulak(m) {
  const ask = () => {
    const n = U.byName[m.d[Math.floor(Math.random() * m.d.length)]];
    const others = m.d.filter(x => x !== n.n).sort(() => Math.random() - 0.5).slice(0, 3);
    ms.q = { n, ch: [n.n, ...others].sort(() => Math.random() - 0.5) }; ms.answered = false;
  };
  if (!ms.q || !m.d.includes(ms.q.n.n)) ask();
  const draw = () => {
    $("#ex").innerHTML = `<h2>Hangi perde çaldı?</h2>
      <p class="note" style="margin-top:0">Önce durağı (${m.durak}) dinleyin, sonra soruyu; aradaki mesafeyi düşünün.</p>
      <div class="btns"><button class="btn" id="q">▶ Soruyu dinle</button><button class="btn alt" id="dr">▶ Durak: ${m.durak}</button><button class="btn alt" id="nx">Sonraki soru</button></div>
      <div class="choices">${ms.q.ch.map(c => `<button data-c="${c}">${c}<br><span class="small">${U.trLong(U.byName[c])}</span></button>`).join("")}</div>
      <p class="hint" id="status"></p>`;
    $("#q").onclick = () => playNote(ms.q.n);
    $("#dr").onclick = () => playNote(U.byName[m.durak]);
    $("#nx").onclick = () => { ask(); draw(); setTimeout(() => playNote(ms.q.n), 150); };
    $$(".choices button").forEach(b => b.onclick = () => {
      if (ms.answered) return; ms.answered = true;
      const ok = b.dataset.c === ms.q.n.n;
      st.stats.kulak[1]++; if (ok) st.stats.kulak[0]++; save();
      b.classList.add(ok ? "right" : "wrong");
      if (!ok) $(`.choices [data-c="${ms.q.n.n}"]`).classList.add("right");
      $("#status").textContent = ok ? "Doğru! ✓" : `Doğrusu: ${ms.q.n.n}`;
      $("#status").className = "hint" + (ok ? " ok" : "");
    });
  };
  draw();
}

/* ---------- başlat ---------- */
initAhenk();
go(st.view);
}
