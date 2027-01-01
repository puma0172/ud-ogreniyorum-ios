/* iPhone simgesi (1024x1024, saydamlıksız) ve açılış ekranı (2732x2732): web uygulamasındaki simgenin aynısı, vektörden çizilir.
   Kullanım: npm run icons   (Playwright gerekir; yoksa NODE_PATH ile gösterin) */
const path = require("path");
let pw; try { pw = require("playwright"); } catch (e) { pw = require("C:/Users/ibrah/playwright-qa-framework/node_modules/playwright"); }
const OUT = path.resolve(__dirname, "../ios/App/App/Assets.xcassets");
/* 512'lik tasarım koordinatları; bg: arka plan dolu mu */
const art = (bg) => `
  ${bg ? '<rect width="512" height="512" fill="#2a160d"/>' : ""}
  <g transform="translate(236 318) rotate(-45)">
    <rect x="70" y="-22" width="175" height="44" fill="#170b06"/>
    <rect x="236" y="-24" width="72" height="48" rx="24" fill="#784628"/>
  </g>
  <circle cx="218" cy="300" r="110" fill="#5b331c"/>
  <circle cx="218" cy="300" r="98" fill="#e3c38a"/>
  <circle cx="210" cy="293" r="27" fill="#2bb3a3"/>
  <g transform="translate(236 318) rotate(-45)" stroke="#f4efe4" stroke-width="3.2" stroke-linecap="round" opacity="0.85">
    <line x1="-72" y1="-12.7" x2="238" y2="-12.7"/><line x1="-72" y1="12.7" x2="238" y2="12.7"/>
  </g>`;
(async () => {
  const b = await pw.chromium.launch(), p = await b.newPage();
  const shot = async (file, size, svgBody, vb) => {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:#2a160d"><svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vb}">${svgBody}</svg></body></html>`);
    await p.screenshot({ path: file, omitBackground: false });
    console.log("yazıldı:", file);
  };
  await shot(path.join(OUT, "AppIcon.appiconset/AppIcon-512@2x.png"), 1024, art(true), "0 0 512 512");
  /* açılış: koyu zemin ortasında küçük simge */
  for (const f of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"])
    await shot(path.join(OUT, "Splash.imageset", f), 2732, `<rect x="-2000" y="-2000" width="5000" height="5000" fill="#2a160d"/>${art(false)}`, "-1110 -1110 2732 2732");
  await b.close();
})();
