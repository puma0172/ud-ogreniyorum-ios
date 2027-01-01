/* ../app klasöründeki uygulamayı www/ içine kopyalar (yedekler ve ekran görüntüleri hariç).
   Uygulamada bir şey değişince: npm run sync */
const fs = require("fs"), path = require("path");
const SRC = path.resolve(__dirname, "../../app"), DST = path.resolve(__dirname, "../www");
const SKIP = new Set(["heard.png", "metro.png", "ud1.png", "sw.js", "manifest.webmanifest"]);
fs.rmSync(DST, { recursive: true, force: true });
let n = 0;
(function copy(s, d) {
  fs.mkdirSync(d, { recursive: true });
  for (const e of fs.readdirSync(s, { withFileTypes: true })) {
    if (/\.bak\d*$/.test(e.name) || SKIP.has(e.name)) continue;
    const a = path.join(s, e.name), b = path.join(d, e.name);
    if (e.isDirectory()) copy(a, b); else { fs.copyFileSync(a, b); n++; }
  }
})(SRC, DST);
/* uygulama içinde manifest bağlantısı gereksiz */
const ix = path.join(DST, "index.html");
fs.writeFileSync(ix, fs.readFileSync(ix, "utf8").replace(/\s*<link rel="manifest"[^>]*>/, ""));
console.log(`www: ${n} dosya kopyalandı (${SRC})`);
