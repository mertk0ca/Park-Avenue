// ---------- Fon müziği: ses dosyası yok, bütün notalar tarayıcıda üretilir ----------
// Yavaş akor zemini (4 akor, 8 sn) üzerine seyrek, yumuşak piyano tınıları ve kodla üretilmiş salon yankısı.
const AKOR = [[38, 50, 57, 61, 66], [35, 47, 54, 57, 62], [31, 43, 50, 59, 66], [33, 45, 52, 59, 64]], AKOR_SN = 8, GAM = [74, 76, 78, 81, 83, 86];
// Salon yankısı yükleme sırasında hazırlanır; tur başlarken görüntü takılmaz
function yankiHazirla(sr = 48000) {
  const r = rng(2024), n = Math.floor(sr * 3.6), o = { sr, n, k: [new Float32Array(n), new Float32Array(n)] };
  for (const d of o.k) { let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((r() * 2 - 1) - lp) * lerp(.55, .08, t); d[i] = lp * Math.pow(1 - t, 2.6) * Math.min(1, i / (sr * .012)); } }
  return YANKI.o = o;
}
const YANKI = { o: null };
function muzikKur(ctx, hedef) {
  const hz = n => 440 * Math.pow(2, (n - 69) / 12), r = rng(77), sr = ctx.sampleRate, q = YANKI.o?.sr === sr ? YANKI.o : yankiHazirla(sr), ir = ctx.createBuffer(2, q.n, sr); q.k.forEach((d, c) => ir.copyToChannel(d, c));
  const yanki = ctx.createConvolver(), kuru = ctx.createGain(), islak = ctx.createGain(), giris = ctx.createGain(), al = ctx.createBiquadFilter(); yanki.buffer = ir; kuru.gain.value = .75; islak.gain.value = .6; al.type = 'highpass'; al.frequency.value = 45;
  giris.connect(kuru).connect(al); giris.connect(yanki).connect(islak).connect(al); al.connect(hedef);
  const zemin = ctx.createBiquadFilter(); zemin.type = 'lowpass'; zemin.frequency.value = 900; zemin.Q.value = .4; zemin.connect(giris);
  let son = 2;
  return (t, bar) => {
    AKOR[bar % 4].forEach((m, k) => { for (const [tip, det, v] of [['sine', -4, 1], ['triangle', 5, .45]]) { const o = ctx.createOscillator(), g = ctx.createGain(), top = v * (k ? .030 : .042); o.type = tip; o.frequency.value = hz(m); o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + 2.6 + k * .2); g.gain.setValueAtTime(top, t + AKOR_SN - 1); g.gain.linearRampToValueAtTime(0, t + AKOR_SN + 3); o.connect(g).connect(zemin); o.start(t); o.stop(t + AKOR_SN + 3.1); } });
    for (let k = 0; k < 8; k++) { // piyano: adım adım gezinen kısa ezgi
      if (r() > (k % 4 === 0 ? .85 : .42)) continue; son = clamp(son + Math.round((r() - .5) * 4), 0, GAM.length - 1); const f = hz(GAM[son] - (r() < .25 ? 12 : 0)), s = t + k + r() * .05, v = .05 + r() * .03;
      [[1, 1, 3.4], [2, .28, 1.8], [3, .09, .9], [4.02, .04, .5]].forEach(([q, a, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * q; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v * a, s + .014); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(giris); o.start(s); o.stop(s + d + .05); });
    }
  };
}
const SES = {
  acik: true, calan: false,
  hazirla() { // ses motorunun açılışı 100 ms sürer: Başlat'tan sonraki karanlık anda yapılır, tur başında takılma olmaz
    if (this.ctx) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this.ctx = new C({ sampleRate: 48000 }); } catch { this.ctx = new C(); } this.ana = this.ctx.createGain(); this.ana.gain.value = 0; this.ana.connect(this.ctx.destination); this.cal = muzikKur(this.ctx, this.ana); this.bar = 0; this.sonra = this.ctx.currentTime + .1;
  },
  baslat() { // yalnızca kullanıcı tıklayınca çağrılır (tarayıcı kuralı)
    this.hazirla(); if (!this.ctx) return;
    this.calan = true; clearTimeout(this.dur); this.ctx.resume(); if (this.sonra < this.ctx.currentTime) this.sonra = this.ctx.currentTime + .1; clearInterval(this.z); const p = () => { while (this.sonra < this.ctx.currentTime + 2.5) { this.cal(this.sonra, this.bar++); this.sonra += AKOR_SN; } }; p(); this.z = setInterval(p, 700); this.seviye();
  },
  bitir(sn = 3) { if (!this.calan) return; this.calan = false; this.seviye(sn / 3); clearInterval(this.z); this.dur = setTimeout(() => this.ctx.suspend(), sn * 1000 + 400); },
  seviye(k = .6) { if (this.ctx) { const g = this.ana.gain; g.cancelScheduledValues(this.ctx.currentTime); g.setTargetAtTime(this.calan && this.acik ? .8 : 0, this.ctx.currentTime, k); } document.querySelectorAll('[data-ses]').forEach(b => { b.setAttribute('aria-pressed', this.acik); b.title = this.acik ? 'Müziği kapat (M)' : 'Müziği aç (M)'; (b.querySelector('.uzun') ?? b.querySelector('span')).textContent = this.acik ? 'Müzik açık' : 'Müzik kapalı'; }); },
  degistir() { this.acik = !this.acik; if (this.acik && A.tour) this.baslat(); this.seviye(.15); },
};
document.addEventListener('visibilitychange', () => { if (SES.ctx && SES.calan) document.hidden ? SES.ctx.suspend() : SES.ctx.resume(); });
