// ---------- Daireler: sitedeki daire tipleri ve tura açık daireler ----------
// Yeni daire eklemek için DAIRELER listesine bir kayıt girin; panel, binanın üzerindeki etiket, aydınlatma ve içeri uçuş bu kayıttan çalışır.
//   kutu   : dairenin dış hacmi, metre [x0, y0, z0, x1, y1, z1] (fareyle seçilen ve aydınlanan kısım); on: cephe düzlemi (z)
//   etiket : etiketin bağlandığı nokta;  bakis: daire seçilince site kamerasının açısı { a, e, r }
//   giris  : kameranın bahçeden içeri izlediği yol;  kapi: önce baktığı yer;  bak: içeride sonunda baktığı yer
//   ic     : dairenin iç verileri (odalar, tur yolu, duraklar)
// Birden çok daire açılınca Başlat düğmesi içeri uçmaz, seçim için site görünümünde kalır.
const GRUPLAR = [
  { id: 'garden', ad: 'Villa Garden', tipler: ['2+1', '3+1', '4+1', '5+1'] },
  { id: 'terrace', ad: 'Villa Terrace', tipler: ['3+1', '4+1', '5+1', '6+1'] },
  { id: 'rezidans', ad: 'Rezidans', tipler: ['1+1', '2+1', '2.5+1', '3+1', '3.5+1'] },
];
const DAIRELER = [
  {
    id: 'e-garden-51', grup: 'garden', tip: '5+1', ad: 'Villa Garden 5+1', bilgi: 'E Blok, bahçe katı, 172 m²',
    kutu: [-.1, 0, 2, 13.46, 5.95, 14.2], on: 8.03, etiket: [6.7, 6.5, 8.2], bakis: { a: .25, e: .2, r: 44 },
    giris: [[12.5, 13, 42], [9.6, 5.2, 24], [8.75, 2.45, 15.2], [8.56, 1.64, 10.9], [8.48, 1.6, 8.0], [8.6, 1.6, 6.15]], kapi: [8.45, 1.55, 4.6], bak: [11.4, .95, 3.3],
    bahceGiris: [[14, 12, 40], [12.2, 5, 25], [11.2, 2.4, 16.4], [10.9, 1.6, 13.0]], bahceBak: [7.0, 1.7, 7.6],
    ic: () => ({ odalar: ROOMS, rota: ROTA, duraklar: DURAKLAR }),
  },
];
const daireBul = (grup, tip) => DAIRELER.find(d => d.grup === grup && d.tip === tip);
