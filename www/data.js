/* Ud Öğreniyorum: veri */
window.UD = (() => {
  /* Kaba Rast = 0 koma. Bir oktav 53 koma. */
  const P = [0,4,5,8,9,13,14,17,18,22,26,27,30,31,35,36,39,40,44,45,48,49];
  const NAMES = [
    ["Kaba Rast","Kaba Nim Zirgüle","Kaba Zirgüle","Kaba Dik Zirgüle","Kaba Dügâh","Kaba Kürdî","Kaba Dik Kürdî","Kaba Segâh","Kaba Bûselik","Kaba Çargâh","Kaba Nim Hicaz","Kaba Hicaz","Kaba Dik Hicaz","Yegâh","Kaba Nim Hisar","Kaba Hisar","Kaba Dik Hisar","Hüseynî Aşiran","Acem Aşiran","Dik Acem Aşiran","Irak","Gevest"],
    ["Rast","Nim Zirgüle","Zirgüle","Dik Zirgüle","Dügâh","Kürdî","Dik Kürdî","Segâh","Bûselik","Çargâh","Nim Hicaz","Hicaz","Dik Hicaz","Nevâ","Nim Hisar","Hisar","Dik Hisar","Hüseynî","Acem","Dik Acem","Eviç","Mahur"],
    ["Gerdaniye","Nim Şehnaz","Şehnaz","Dik Şehnaz","Muhayyer","Sünbüle","Dik Sünbüle","Tiz Segâh","Tiz Bûselik","Tiz Çargâh","Tiz Nim Hicaz","Tiz Hicaz","Tiz Dik Hicaz","Tiz Nevâ","Tiz Nim Hisar","Tiz Hisar","Tiz Dik Hisar","Tiz Hüseynî"]
  ];
  /* Arel–Ezgi yazımı: [ses, koma, işaret] */
  const TR = {0:["Sol"],4:["Sol",4,"#"],5:["Sol",5,"#"],8:["La",1,"b"],9:["La"],13:["Si",5,"b"],14:["Si",4,"b"],17:["Si",1,"b"],18:["Si"],22:["Do"],26:["Do",4,"#"],27:["Do",5,"#"],30:["Re",1,"b"],31:["Re"],35:["Mi",5,"b"],36:["Mi",4,"b"],39:["Mi",1,"b"],40:["Mi"],44:["Fa"],45:["Fa",1,"#"],48:["Fa#",1,"b"],49:["Fa#"]};
  const TRN = {"1#":"koma diyezi","4#":"bakiye diyezi","5#":"küçük mücennep diyezi","1b":"koma bemolü","4b":"bakiye bemolü","5b":"küçük mücennep bemolü"};
  const notes = [];
  NAMES.forEach((arr, o) => arr.forEach((n, i) => notes.push({ n, k: o * 53 + P[i], o, nat: TR[P[i]].length === 1 })));
  const byName = Object.fromEntries(notes.map(x => [x.n, x]));
  const byK = Object.fromEntries(notes.map(x => [x.k, x]));
  const t = n => TR[((n.k % 53) + 53) % 53];
  const trLong = n => { const a = t(n); return a.length === 1 ? a[0] : `${a[0]} ${a[1]} koma ${a[2] === "#" ? "diyez" : "bemol"}`; };
  const trShort = n => { const a = t(n); return a.length === 1 ? a[0] : `${a[0]} ${a[2]}${a[1]}`; };
  const trTerm = n => { const a = t(n); return a.length === 1 ? "doğal perde" : TRN[a[1] + a[2]]; };

  const AHENK = [
    { id: "bol", n: "Bolahenk", d: "Rast = Re (146,8 Hz). Udun standart akordu.", hz: 146.83 },
    { id: "kiz", n: "Kız ahenk", d: "Rast = La (110 Hz). Bolahenkten bir dörtlü pes.", hz: 110.0 },
    { id: "man", n: "Mansur ahenk", d: "Rast = Sol (98 Hz). Kız ahenkten bir tam ses pes.", hz: 98.0 },
    { id: "ozel", n: "Özel", d: "Rast frekansını kendiniz girin.", hz: null }
  ];
  /* Teller kalından inceye (6. tel → 1. tel) */
  const PROFILES = [
    /* Hz değerleri Bolahenk içindir; başka ahenkte orantılı kayar (rel) */
    { id: "tr-4", n: "Türk akordu · Fa# Si Mi La Re Sol", hz: [68.8, 92.5, 123.5, 165.0, 220.0, 293.0], rel: true,
      names: ["Kaba Gevest", "Kaba Bûselik", "Hüseynî Aşiran", "Dügâh", "Nevâ", "Gerdaniye"], short: ["Fa#", "Si", "Mi", "La", "Re", "Sol"] },
    { id: "tr-kd", n: "Türk akordu · 6. tel Kaba Dügâh", k: [9, 31, 40, 62, 84, 106] },
    { id: "tr-kc", n: "Türk akordu · 6. tel Kaba Çargâh", k: [22, 31, 40, 62, 84, 106] },
    { id: "tr-kr", n: "Türk akordu · 6. tel Kaba Rast", k: [0, 31, 40, 62, 84, 106] },
    { id: "ar", n: "Arap akordu · Do Fa La Re Sol Do", hz: [65.41, 87.31, 110.0, 146.83, 196.0, 261.63], names: ["Do", "Fa", "La", "Re", "Sol", "Do"] }
  ];

  const MAKAM = [
    { n: "Rast", d: ["Rast","Dügâh","Segâh","Çargâh","Nevâ","Hüseynî","Eviç","Gerdaniye"], durak: "Rast", guclu: "Nevâ", yapi: "Rast beşlisi + Nevâ'da Rast dörtlüsü", seyir: "Çıkıcı", not: "Türk müziğinin temel makamı. İnerken Eviç yerine çoğunlukla Acem kullanılır." },
    { n: "Mahur", d: ["Rast","Dügâh","Bûselik","Çargâh","Nevâ","Hüseynî","Mahur","Gerdaniye"], durak: "Rast", guclu: "Gerdaniye", yapi: "Rast'ta Çargâh dizisi", seyir: "İnici", not: "Batıdaki majör diziye en yakın makam. Seyre tiz bölgeden, Gerdaniye civarından başlar." },
    { n: "Suzinak", d: ["Rast","Dügâh","Segâh","Çargâh","Nevâ","Hisar","Eviç","Gerdaniye"], durak: "Rast", guclu: "Nevâ", yapi: "Rast beşlisi + Nevâ'da Hicaz dörtlüsü", not: "Alt bölgesi Rast, üst bölgesi Hicaz rengindedir." },
    { n: "Nihavend", d: ["Rast","Dügâh","Kürdî","Çargâh","Nevâ","Nim Hisar","Acem","Gerdaniye"], durak: "Rast", guclu: "Nevâ", yapi: "Rast'ta Bûselik beşlisi + Nevâ'da Kürdî dörtlüsü", not: "Sol minöre benzer. Üst bölgede Hicaz dörtlüsü de kullanılır." },
    { n: "Kürdîli Hicazkâr", d: ["Rast","Nim Zirgüle","Kürdî","Çargâh","Nevâ","Nim Hisar","Acem","Gerdaniye"], durak: "Rast", guclu: "Çargâh", yapi: "Rast'ta Kürdî dörtlüsü + Çargâh'ta Bûselik beşlisi", not: "Kürdî makamının Rast perdesine göçürülmüş hâli gibi duyulur." },
    { n: "Hicazkâr", d: ["Rast","Zirgüle","Segâh","Çargâh","Nevâ","Hisar","Eviç","Gerdaniye"], durak: "Rast", guclu: "Nevâ", yapi: "Rast'ta Hicaz beşlisi + Nevâ'da Hicaz dörtlüsü", not: "Zirgüleli Hicaz dizisinin Rast perdesine göçürülmüş hâlidir; iki artık ikili taşır." },
    { n: "Uşşak", d: ["Dügâh","Segâh","Çargâh","Nevâ","Hüseynî","Acem","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Nevâ", yapi: "Uşşak dörtlüsü + Nevâ'da Bûselik beşlisi", seyir: "Çıkıcı", not: "Segâh perdesindeki koma bemolü makamın rengini verir." },
    { n: "Beyâtî", d: ["Dügâh","Segâh","Çargâh","Nevâ","Hüseynî","Acem","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Nevâ", yapi: "Uşşak dörtlüsü + Nevâ'da Bûselik beşlisi", seyir: "İnici-çıkıcı", not: "Dizisi Uşşak ile aynıdır; seyre güçlü Nevâ civarından başlamasıyla ayrılır." },
    { n: "Hüseynî", d: ["Dügâh","Segâh","Çargâh","Nevâ","Hüseynî","Eviç","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Hüseynî", yapi: "Hüseynî beşlisi + Hüseynî'de Uşşak dörtlüsü", seyir: "İnici-çıkıcı", not: "İnerken Eviç yerine Acem kullanılır." },
    { n: "Karcığar", d: ["Dügâh","Segâh","Çargâh","Nevâ","Hisar","Eviç","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Nevâ", yapi: "Uşşak dörtlüsü + Nevâ'da Hicaz beşlisi", not: "Alt kısmı Uşşak, üst kısmı Hicaz gibi duyulur." },
    { n: "Hicaz", d: ["Dügâh","Dik Kürdî","Nim Hicaz","Nevâ","Hüseynî","Eviç","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Nevâ", yapi: "Hicaz dörtlüsü + Nevâ'da Rast beşlisi", not: "Dik Kürdî ile Nim Hicaz arasındaki artık ikili (12 koma) Hicaz'ın tanınan sesidir. İnerken Eviç yerine Acem kullanılır." },
    { n: "Hümayun", d: ["Dügâh","Dik Kürdî","Nim Hicaz","Nevâ","Hüseynî","Acem","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Nevâ", yapi: "Hicaz dörtlüsü + Nevâ'da Bûselik beşlisi", not: "Alt dörtlüsü Hicaz'la aynıdır; üstte Acem perdesiyle kararır." },
    { n: "Uzzal", d: ["Dügâh","Dik Kürdî","Nim Hicaz","Nevâ","Hüseynî","Eviç","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Hüseynî", yapi: "Hicaz beşlisi + Hüseynî'de Uşşak dörtlüsü", not: "Dizisi Hicaz'a çok yakındır; güçlüsü Hüseynî perdesidir." },
    { n: "Kürdî", d: ["Dügâh","Kürdî","Çargâh","Nevâ","Hüseynî","Acem","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Nevâ", yapi: "Kürdî dörtlüsü + Nevâ'da Bûselik beşlisi", not: "Dügâh'tan sonraki ilk aralık bakiyedir (4 koma)." },
    { n: "Bûselik", d: ["Dügâh","Bûselik","Çargâh","Nevâ","Hüseynî","Acem","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Hüseynî", yapi: "Bûselik beşlisi + Hüseynî'de Kürdî dörtlüsü", not: "La doğal minör dizisine en yakın makamdır." },
    { n: "Saba", d: ["Dügâh","Segâh","Çargâh","Hicaz","Hüseynî","Acem","Gerdaniye","Muhayyer"], durak: "Dügâh", guclu: "Çargâh", yapi: "Saba dörtlüsü + Çargâh'ta Hicaz beşlisi", not: "Dördüncü perde Nevâ değil Hicaz'dır; bu daralmış dörtlü Saba'nın rengini verir." },
    { n: "Segâh", d: ["Segâh","Çargâh","Nevâ","Hüseynî","Eviç","Gerdaniye","Muhayyer","Tiz Segâh"], durak: "Segâh", guclu: "Nevâ", yapi: "Segâh perdesi üzerinde Segâh beşlisi ile başlar", not: "Durağı koma bemollü bir perdedir; batı sisteminde tam karşılığı yoktur." },
    { n: "Hüzzam", d: ["Segâh","Çargâh","Nevâ","Hisar","Eviç","Gerdaniye","Muhayyer","Tiz Segâh"], durak: "Segâh", guclu: "Nevâ", yapi: "Segâh üçlüsü + Nevâ'da Hicaz dörtlüsü", not: "Segâh'a benzer başlar; Nevâ'dan sonra Hisar perdesiyle Hicaz rengine geçer." },
    { n: "Çargâh", d: ["Çargâh","Nevâ","Hüseynî","Acem","Gerdaniye","Muhayyer","Tiz Bûselik","Tiz Çargâh"], durak: "Çargâh", guclu: "Gerdaniye", yapi: "Çargâh beşlisi + Gerdaniye'de Çargâh dörtlüsü", not: "Do majör dizisiyle aynı aralıklara sahiptir." },
    { n: "Acemaşiran", d: ["Acem Aşiran","Rast","Dügâh","Kürdî","Çargâh","Nevâ","Hüseynî","Acem"], durak: "Acem Aşiran", guclu: "Çargâh", yapi: "Acem Aşiran'da Çargâh dizisi", not: "Fa majöre benzer; Kürdî perdesi Si bemol yerine geçer." }
  ];

  /* D = düm, T = tek, K = ke, . = boş */
  const USUL = [
    { n: "Nim Sofyan", z: 2, b: 4, p: "DT" },
    { n: "Sofyan", z: 4, b: 4, p: "D.TK" },
    { n: "Semai", z: 3, b: 4, p: "DTT" },
    { n: "Türk Aksağı", z: 5, b: 8, p: "D.TT." },
    { n: "Yürük Semai", z: 6, b: 8, p: "D.TDT." },
    { n: "Düyek", z: 8, b: 8, p: "DT.TD.T." },
    { n: "Aksak", z: 9, b: 8, p: "D.T.TD.T." },
    { n: "Curcuna", z: 10, b: 8, p: "D.TD.TT.T." }
  ];

  return { notes, byName, byK, trLong, trShort, trTerm, AHENK, PROFILES, MAKAM, USUL, SCALE_CM: 58.5 };
})();
