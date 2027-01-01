/* Ud Öğreniyorum: metronom (sol panelde, her sayfada çalışır) */
(() => {
  const KEY = "ud-metro";
  const m = Object.assign({ bpm: 80, olcu: 4 }, JSON.parse(localStorage.getItem(KEY) || "{}"));
  const save = () => localStorage.setItem(KEY, JSON.stringify({ bpm: m.bpm, olcu: m.olcu }));
  let on = false, timer = 0, next = 0, i = 0, gen = 0, taps = [];
  const box = document.createElement("div");
  box.className = "metro";
  box.innerHTML = `
    <div class="mhead"><b>Metronom</b><span class="small" id="mtName"></span></div>
    <div class="mrow"><button class="mbtn" id="mtMinus" aria-label="Yavaşlat">−</button>
      <span class="mbpm"><b id="mtBpm"></b><span class="small">vuruş/dk</span></span>
      <button class="mbtn" id="mtPlus" aria-label="Hızlandır">+</button></div>
    <input type="range" id="mtRange" min="30" max="240" aria-label="Metronom hızı">
    <div class="mrow"><select id="mtOlcu" aria-label="Ölçü">${[1,2,3,4,5,6,7,8,9].map(n => `<option value="${n}">${n === 1 ? "Vurgusuz" : n + " zaman"}</option>`).join("")}</select>
      <button class="mbtn wide" id="mtTap" title="Birkaç kez tıklayın, hızı sizin vuruşunuzdan alır">Tıkla</button></div>
    <div class="mrow"><button class="btn mplay" id="mtPlay">▶ Başlat</button><div class="mdots" id="mtDots"></div></div>`;
  const side = document.querySelector(".side"), ah = side.querySelector(".ahenk");
  side.insertBefore(box, ah);
  /* telefonda metronom bir düğmenin arkasında açılır */
  const tog = document.createElement("button"); tog.className = "mtog"; tog.type = "button"; tog.textContent = "♩"; tog.title = "Metronom"; tog.setAttribute("aria-label", "Metronom"); tog.setAttribute("aria-expanded", "false");
  side.insertBefore(tog, ah);
  const setOpen = o => { side.classList.toggle("mopen", o); tog.setAttribute("aria-expanded", o); };
  tog.onclick = e => { e.stopPropagation(); setOpen(!side.classList.contains("mopen")); };
  document.addEventListener("pointerdown", e => { if (side.classList.contains("mopen") && !box.contains(e.target) && e.target !== tog) setOpen(false); });
  const $ = s => box.querySelector(s);
  const NAMES = [[0, "Largo"], [60, "Larghetto"], [66, "Adagio"], [76, "Andante"], [108, "Moderato"], [120, "Allegro"], [168, "Presto"], [200, "Prestissimo"]];
  const dots = () => { $("#mtDots").innerHTML = Array.from({ length: m.olcu }, (_, j) => `<i class="${j === 0 && m.olcu > 1 ? "acc" : ""}"></i>`).join(""); };
  const sync = () => {
    $("#mtBpm").textContent = m.bpm; $("#mtRange").value = m.bpm; $("#mtOlcu").value = m.olcu;
    $("#mtName").textContent = NAMES.filter(([b]) => m.bpm >= b).pop()[1];
  };
  const setBpm = v => { m.bpm = Math.max(30, Math.min(240, Math.round(v))); save(); sync(); };
  function click(when, acc) {
    const a = AU.ctx(), o = a.createOscillator(), g = a.createGain();
    o.type = "square"; o.frequency.value = acc ? 1760 : 1100;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(acc ? 0.32 : 0.2, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
    const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = acc ? 2200 : 1500; f.Q.value = 2;
    o.connect(f); f.connect(g); g.connect(a.destination); o.start(when); o.stop(when + 0.06);
  }
  function lit(j, myGen) {
    if (myGen !== gen) return;
    box.querySelectorAll(".mdots i").forEach((d, k) => d.classList.toggle("now", k === j));
  }
  function sched() {
    const a = AU.ctx();
    while (next < a.currentTime + 0.12) {
      const j = i % m.olcu, g0 = gen;
      click(next, j === 0 && m.olcu > 1);
      setTimeout(() => lit(j, g0), Math.max(0, (next - a.currentTime) * 1000));
      next += 60 / m.bpm; i = j + 1;
    }
  }
  function start() { const a = AU.ctx(); on = true; gen++; i = 0; next = a.currentTime + 0.06; timer = setInterval(sched, 25); ui(); }
  function stop() { on = false; gen++; clearInterval(timer); lit(-1, gen); ui(); }
  function ui() { const b = $("#mtPlay"); b.textContent = on ? "■ Durdur" : "▶ Başlat"; b.classList.toggle("on", on); }
  $("#mtPlay").onclick = () => on ? stop() : start();
  $("#mtMinus").onclick = () => setBpm(m.bpm - 1);
  $("#mtPlus").onclick = () => setBpm(m.bpm + 1);
  $("#mtRange").oninput = e => setBpm(+e.target.value);
  $("#mtOlcu").onchange = e => { m.olcu = +e.target.value; i = 0; save(); dots(); };
  $("#mtTap").onclick = () => {
    const t = performance.now(); taps = taps.filter(x => t - x < 2500); taps.push(t);
    if (taps.length >= 2) { const d = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); setBpm(60000 / d); }
  };
  sync(); dots();
  window.METRO = { start, stop, get on() { return on; }, m };
})();
