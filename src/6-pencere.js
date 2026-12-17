// ---------- Pencereler: camın arkasındaki oda, piksel başına ışın izlenerek çizilir; bakış açısı değiştikçe gerçek oda gibi kayar ----------
// iw: [oda numarası, tür (0 balkon kapısı, 1 pencere, 2 kulüp vitrini), yanma eşiği, ışık rengi]
function odaEsya() { // sekiz oda takımı; her karo 3,4 x 2,6 m, zemin alt kenarda, boş yerler saydam
  return canvasTex(2048, 256, g => {
    g.clearRect(0, 0, 2048, 256); const r = rng(44), kt = (i, x, y, w, h, c, rr = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(i * 256 + x, 256 - y - h, w, h, rr); g.fill(); };
    const abajur = (i, x, y, w) => { const X = i * 256 + x, Y = 256 - y, q = g.createRadialGradient(X, Y, 2, X, Y, w * 1.6); q.addColorStop(0, 'rgba(255,226,176,.55)'); q.addColorStop(1, 'rgba(255,226,176,0)'); g.fillStyle = q; g.fillRect(X - w * 1.6, Y - w * 1.6, w * 3.2, w * 3.2); g.fillStyle = '#fbe6bf'; g.beginPath(); g.moveTo(X - w * .32, Y - w * .4); g.lineTo(X + w * .32, Y - w * .4); g.lineTo(X + w * .5, Y + w * .35); g.lineTo(X - w * .5, Y + w * .35); g.fill(); };
    const yaprak = (i, x, y, R, n = 34) => { for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; g.fillStyle = ['#4f6238', '#637845', '#3f5130'][k % 3]; g.beginPath(); g.ellipse(i * 256 + x + Math.cos(a) * d, 256 - y - Math.sin(a) * d * 1.1, R * .26, R * .1, r() * 3, 0, 7); g.fill(); } };
    // 0 kanepe ve lambader
    kt(0, 34, 8, 150, 34, '#cfc3b1', 6); kt(0, 34, 34, 150, 34, '#dccfbd', 9); for (const x of [40, 88, 136]) kt(0, x, 30, 44, 24, '#e8ddcd', 7); kt(0, 50, 36, 24, 24, '#a8805c', 5); kt(0, 208, 0, 3, 126, '#3a322b'); abajur(0, 209, 136, 42);
    // 1 yatak, başlık, iki komodin
    kt(1, 34, 20, 188, 84, '#a5927d', 5); for (let k = 0; k < 7; k++) kt(1, 38 + k * 26, 24, 2, 76, 'rgba(60,44,32,.25)'); kt(1, 50, 4, 156, 40, '#e9e0d2', 8); kt(1, 60, 40, 62, 20, '#f6f0e6', 8); kt(1, 134, 40, 62, 20, '#f6f0e6', 8); kt(1, 50, 4, 156, 16, '#b9a790', 4); for (const x of [12, 214]) { kt(1, x, 0, 30, 34, '#6b4f39', 2); abajur(1, x + 15, 52, 28); }
    // 2 yemek masası ve sarkıtlar
    kt(2, 36, 54, 184, 7, '#8d6a4a', 2); for (const x of [48, 200]) kt(2, x, 0, 8, 54, '#4a382a'); for (const x of [56, 92, 140, 176]) { kt(2, x, 36, 26, 46, '#cbb9a2', 7); kt(2, x + 3, 0, 3, 38, '#3a322b'); kt(2, x + 20, 0, 3, 38, '#3a322b'); } for (const x of [84, 128, 172]) { kt(2, x, 170, 1.5, 86, '#2c2622'); abajur(2, x + 1, 164, 24); }
    // 3 duvar boyu kitaplık
    kt(3, 22, 0, 212, 214, '#6f5540'); for (let j = 0; j < 5; j++) for (let k = 0; k < 4; k++) { kt(3, 28 + k * 51, 8 + j * 41, 47, 35, '#4c3a2c'); let x = 30 + k * 51; if (r() < .25) { kt(3, x + 12, 8 + j * 41, 18, 22, '#d6c3a3', 8); continue; } while (x < 70 + k * 51) { const w = 3 + r() * 4; if (r() < .85) kt(3, x, 8 + j * 41, w, 20 + r() * 12, ['#9a4d39', '#d4c6ad', '#4a6070', '#b59a5a', '#e6ddcc', '#59664a'][Math.floor(r() * 6)]); x += w + .6; } }
    // 4 berjer ve büyük bitki
    kt(4, 40, 10, 74, 34, '#b5886a', 10); kt(4, 46, 30, 62, 60, '#c39a7b', 14); for (const x of [46, 102]) kt(4, x, 0, 5, 12, '#3a2c22'); kt(4, 170, 0, 40, 38, '#d8cfc2', 7); kt(4, 187, 36, 5, 50, '#5e4a38'); yaprak(4, 190, 118, 46, 60);
    // 5 televizyon ünitesi
    kt(5, 16, 50, 224, 130, '#5d4636', 3); for (let k = 0; k < 22; k++) kt(5, 16 + k * 10.2, 50, 2, 130, 'rgba(0,0,0,.22)'); kt(5, 62, 84, 132, 76, '#121314', 2); kt(5, 24, 14, 208, 24, '#d9cfc0', 3); kt(5, 34, 38, 10, 26, '#b7a58e', 4); yaprak(5, 214, 60, 16, 18);
    // 6 mutfak
    kt(6, 10, 0, 236, 68, '#d9d0c2', 2); for (let k = 0; k < 5; k++) kt(6, 12 + k * 47, 2, 44, 60, '#e6ddd0', 1); kt(6, 6, 68, 244, 5, '#efe9df'); kt(6, 10, 74, 236, 48, '#c8b9a4'); kt(6, 10, 122, 92, 70, '#b69f85', 1); kt(6, 154, 122, 92, 70, '#b69f85', 1); kt(6, 106, 130, 44, 20, '#3c3631'); kt(6, 118, 150, 20, 90, '#4a433d'); kt(6, 60, 73, 26, 22, '#2b2a29', 2); yaprak(6, 206, 84, 14, 18); g.fillStyle = 'rgba(255,220,165,.5)'; g.fillRect(6 * 256 + 10, 256 - 124, 236, 5);
    // 7 çalışma masası ve tablo
    kt(7, 40, 56, 172, 6, '#8d6a4a', 1); for (const x of [46, 202]) kt(7, x, 0, 4, 56, '#2f2924'); kt(7, 104, 30, 44, 56, '#3f3a36', 9); kt(7, 124, 0, 4, 34, '#262220'); kt(7, 66, 66, 46, 30, '#141516', 2); abajur(7, 186, 84, 24); kt(7, 78, 130, 100, 66, '#efe7da', 1); kt(7, 86, 138, 84, 50, '#a7b1a3'); kt(7, 86, 138, 84, 22, '#c9a886');
  });
}
function pencereMalzeme() {
  const m = dis({ roughness: .22 }); m.defines.EV_GOK = '.075'; const doku = odaEsya();
  m.onBeforeCompile = s => {
    s.uniforms.esya = { value: doku }; s.uniforms.pk = A.penK ??= { value: 1 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iw; varying vec4 vW; varying vec3 vDr; varying vec2 vPs; flat varying vec3 vBy;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 cx = instanceMatrix[0].xyz, cy = instanceMatrix[1].xyz; vBy = vec3( length( cx ), length( cy ), dot( instanceMatrix[3].xz, vec2( 1., .37 ) ) ); cx /= vBy.x; cy /= vBy.y; vec3 nz = normalize( cross( cx, cy ) ), dv = ( instanceMatrix * vec4( position, 1. ) ).xyz - cameraPosition; vDr = vec3( dot( dv, cx ), dot( dv, cy ), dot( dv, nz ) ); vPs = position.xy * vBy.xy; vW = iw; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vW; varying vec3 vDr; varying vec2 vPs; flat varying vec3 vBy; uniform sampler2D esya; uniform float pk; vec3 odaR = vec3( 0. ), odaG = vec3( 0. ), perR = vec3( 0. ); float camK = 1.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 d = normalize( vDr ); d.z = min( d.z, -.02 ); vec3 iv = 1. / ( d + vec3( 1e-5 ) );
        float h1 = fract( vW.x * .373 + vW.w * 7.13 ), h2 = fract( h1 * 17.7 + vW.z * 3.1 ), h3 = fract( h2 * 31.3 + vW.w ); bool kul = vW.y > 1.5, kap = vW.y < .5;
        float W = vBy.x, H = vBy.y, ay = max( length( dFdx( vPs ) ), length( dFdy( vPs ) ) );
        float y0 = -H * .5 - ( kap || kul ? .03 : .60 ), y1 = H * .5 + .2, X = kul ? 400. : W * .5 + mix( .4, 1.2, h1 ), D = kul ? 8. : mix( 3.5, 5.2, h2 ), ox = kul ? 0. : ( h3 - .5 ) * .5;
        float tx = ( ( d.x > 0. ? X : -X ) + ox - vPs.x ) * iv.x, ty = ( ( d.y > 0. ? y1 : y0 ) - vPs.y ) * iv.y, tz = -D * iv.z, t = min( tx, min( ty, tz ) ); vec3 q = vec3( vPs, 0. ) + d * t;
        vec3 duv = mix( vec3( .60, .54, .46 ), vec3( .47, .42, .37 ), h1 ); duv = h3 > .72 ? vec3( .40, .44, .41 ) : duv; vec3 c;
        if ( t == ty ) c = d.y > 0. ? vec3( .74, .72, .68 ) : mix( vec3( .42, .30, .20 ), vec3( .55, .50, .43 ), step( .5, h2 ) ) * ( .86 + .28 * fract( sin( floor( q.x / .17 ) * 91.7 ) * 437.5 ) );
        else if ( t == tz ) {
          c = duv * .95;
          if ( kul ) c = mix( c, vec3( .34, .24, .17 ), step( .5, fract( ( q.x + vBy.z ) / 5.2 ) ) ) * ( .8 + .2 * step( .12, fract( ( q.x + vBy.z ) / .24 ) ) );
          else { vec2 ts = abs( vec2( q.x - ox - ( h2 - .5 ) * .8, q.y - y0 - 1.75 ) ) - vec2( .42, .30 ); if ( max( ts.x, ts.y ) < 0. ) c = max( ts.x, ts.y ) > -.035 ? vec3( .12 ) : mix( vec3( .72, .60, .46 ), vec3( .35, .42, .44 ), smoothstep( -.1, .12, q.y - y0 - 1.75 + .1 * sin( q.x * 9. + h1 * 20. ) ) ); }
          c *= q.y < y0 + .1 ? 1.5 : 1.;
        } else { c = duv; float kz = abs( -q.z - D * .55 ); if ( !kul && h2 > .5 && kz < .45 && q.y < y0 + 2.1 ) c = vec3( .50, .40, .31 ) * ( kz > .38 ? .6 : 1. ); } // yan duvarda iç kapı
        // eşya düzlemi: arka duvarın önünde kayar, derinlik verir
        float t2 = -D * ( kul ? .55 : .72 ) * iv.z;
        if ( t2 < t ) {
          vec3 p2 = vec3( vPs, 0. ) + d * t2; float ux = ( p2.x - ox + ( kul ? vBy.z : 0. ) ) / 3.4 + .5, ki = kul ? mod( floor( ux ) * 3., 8. ) : vW.x, fx = kul ? fract( ux ) : ux, fy = ( p2.y - y0 ) / 2.6;
          if ( fx > 0. && fx < 1. && fy > 0. && fy < 1. ) { vec4 e = textureLod( esya, vec2( ( floor( ki + .5 ) + clamp( fx, .01, .99 ) ) * .125, fy ), max( 0., log2( ay * 90. ) ) ); c = mix( c, e.rgb, e.a ); q = mix( q, p2, e.a ); }
        }
        float kos = smoothstep( 0., .5, min( min( q.y - y0, y1 - q.y ), min( q.z + D, kul ? 1. : X - abs( q.x - ox ) ) ) ) * .45 + .55; c *= kos;
        odaR = c * ( .20 + .95 / ( 1. + q.z * q.z * .16 ) );
        vec3 lm = vec3( kul ? ( fract( ( q.x + vBy.z ) / 2.6 ) - .5 ) * 2.6 : q.x - ox, q.y - y1 + .45, kul ? ( fract( q.z / 2.6 ) - .5 ) * 2.6 : q.z + D * .5 ); odaG = c * ( .30 + 1.15 / ( .7 + dot( lm, lm ) * .55 ) );
        // perde: camın 12 cm arkasında
        vec2 pp = vPs + d.xy * ( -.12 * iv.z ); float pk = 0., kv = .80 + .20 * sin( pp.x * 46. + h1 * 9. ) * ( 1. - smoothstep( .02, .07, ay ) ) + .06 * sin( pp.x * 17. + h2 * 9. );
        if ( !kul ) {
          float sl = ( h3 < .85 ? mix( .10, .30, h3 ) : 0. ) * W, sg = ( h2 < .8 ? mix( .10, .26, h2 ) : 0. ) * W; pk = max( 1. - smoothstep( sl - ay, sl + ay, pp.x + W * .5 ), 1. - smoothstep( sg - ay, sg + ay, W * .5 - pp.x ) ); pk = max( pk, h1 < .34 ? .58 : 0. );
          if ( h1 > .88 ) { float st = fract( pp.y / .075 ); pk = max( pk, step( H * ( .5 - h2 * .55 ), pp.y ) * mix( .75, smoothstep( .06, .2, st ), 1. - smoothstep( .015, .05, ay ) ) ); kv = .95; }
        }
        vec3 per = ( h2 > .6 ? vec3( .80, .74, .65 ) : vec3( .86, .84, .79 ) ) * kv;
        // doğrama: dış kasa, orta kayıt, pencerede yatay bölme
        vec2 ke = vec2( W, H ) * .5 - abs( vPs ); float cr = min( ke.x, ke.y ) - .055; if ( W > 1.3 ) cr = min( cr, abs( vPs.x ) - .035 ); if ( vW.y > .5 && !kul ) cr = min( cr, abs( vPs.y + H * .16 ) - .025 ); float cf = 1. - smoothstep( -ay * .6, ay * .6, cr ); camK = 1. - cf;
        odaR *= ( 1. - pk ) * camK; odaG *= ( 1. - pk ) * camK; perR = per * pk * camK; diffuseColor.rgb = mix( per * pk * .62, vec3( .030, .026, .023 ), cf ); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( .6, roughnessFactor, camK );')
      .replace('#include <emissivemap_fragment>', `{ float yan = smoothstep( vW.z, vW.z + .07, ev.lamp ); totalEmissiveRadiance += ( odaR * ev.outC * .21 * pk + ( odaG * 1.25 + perR * .62 ) * mix( vec3( 1., .62, .30 ), vec3( 1., .78, .54 ), vW.w ) * ( .95 + 1.25 * vW.w ) * yan ) * ev.dis; }`);
  }; return m;
}
// Gerçek doğrama: kasa, kayıt ve denizlikler tek kutunun kopyalarıdır; uzakta çizilmez, yerini camdaki çizgi alır
function dograma(kon, L, x, y, z, w, h, n, tur) { // [x, y, z]: cam merkezi, n: dış yön, tur 1: pencere
  const b = (dx, dy, en, boy, der = .075, ile = .03) => L.push(kon(x + n[2] * dx + n[0] * ile, y + dy, z - n[0] * dx + n[2] * ile, n, en, boy, der)); for (const s of [-1, 1]) { b(s * (w / 2 - .028), 0, .056, h); b(0, s * (h / 2 - .028), w, .056); }
  if (w > 1.3) b(0, 0, .07, h - .1, .06); if (tur === 1) { b(0, -h * .16, w - .1, .05, .06); b(0, -h / 2 - .05, w + .14, .05, .3, .12); } else if (w > 1.3) b(.1, -.12, .03, .42, .05, .08);
}
