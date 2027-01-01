/* Ud Öğreniyorum: web uygulaması (telefon) desteği */
(() => {
  /* çevrimdışı çalışma: yalnızca web adresinden açıldığında (bilgisayardaki dosya sürümünde gerekmez) */
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  /* iPhone/Android: ses ancak ilk dokunuştan sonra açılabilir; ilk dokunuşta sesi uyandır */
  const unlock = () => {
    try {
      const a = window.AU && AU.ctx(); if (!a) return;
      const b = a.createBuffer(1, 1, a.sampleRate), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0);
    } catch (e) {}
    removeEventListener("pointerdown", unlock, true); removeEventListener("touchend", unlock, true);
  };
  addEventListener("pointerdown", unlock, true); addEventListener("touchend", unlock, true);

  /* iPhone Safari'de ilk açılışta "Ana ekrana ekle" ipucu (bir kez) */
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone || matchMedia("(display-mode: standalone)").matches || !!window.Capacitor;   /* iPhone uygulaması içinde ipucu gerekmez */
  if (ios && !standalone && !localStorage.getItem("ud-ios-ipucu")) {
    const show = () => {
      const main = document.getElementById("view"); if (!main || document.querySelector(".ios-note")) return;
      const p = document.createElement("p"); p.className = "ios-note";
      p.innerHTML = `Uygulama gibi kullanmak için: Safari'de alttaki <b>Paylaş</b> düğmesine dokunun, ardından <b>Ana Ekrana Ekle</b>'yi seçin. Ses gelmezse telefonun sessiz düğmesini kapatıp sesi açın. <button class="btn alt" style="min-height:32px;margin-top:6px">Tamam</button>`;
      p.querySelector("button").onclick = () => { localStorage.setItem("ud-ios-ipucu", "1"); p.remove(); };
      main.prepend(p);
    };
    addEventListener("load", () => setTimeout(show, 300));
  }
})();
