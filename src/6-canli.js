// ---------- Hareket: trafik ve su ----------
// Site açıkken her karede: trafik, su ve ateş. Zayıf ekran kartında sahne durgun kalır.
function canlandir(dt) { if (A.mode !== 'site' && !A.ucus || A.durgun || document.hidden) return; A.zam = (A.zam ?? 20) + Math.min(dt, .05); EV.zaman = A.zamanU.value = A.zam; for (const f of A.hareket) f(A.zam); A.dirty = Math.max(A.dirty, 2); }
