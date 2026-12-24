// El escenario: un cuadro vivo en WebGL. El viento mueve la hierba, el agua brilla
// y el papel se rasga por donde pasa el dedo. Si el móvil no puede, hay una versión sencilla al final.
const Escenario = (() => {
  const caja = document.getElementById('escenario'), c = document.getElementById('cuadro'), AN = 1080, AL = 2160, HZ = 1190;
  const gl = /[?&]simple/.test(location.search) ? null : c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  const alPintar = new Set(), corte = new Float32Array(256).fill(.5), rasc = document.createElement('canvas'); rasc.width = 128; rasc.height = 256;
  const S = { a: null, b: null, punta: 0, abre: 0, hielo: 0, hieloB: 0, viento: 0, vega: 0, desp: 0, w: 1, h: 1, cub: [1, 1, 0, 0], cam: [0, 0], mira: [0, 0], t: 0 };
  let ajuste = 1;

  function mide() {
    const w = S.w = caja.clientWidth, h = S.h = caja.clientHeight, e = Math.max(w / AN, h / AL) * 1.035;
    S.e = e; S.cub = [w / e / AN, h / e / AL, 0, 0]; S.cub[2] = (1 - S.cub[0]) / 2; S.cub[3] = (1 - S.cub[1]) * .6;
    caja.style.setProperty('--u', w / 100 + 'px'); caja.style.setProperty('--v', h / 100 + 'px');
    if (gl) { const d = Math.min(devicePixelRatio || 1, 2) * ajuste; c.width = Math.round(w * d); c.height = Math.round(h * d); }
  }
  // Del cuadro (1080 × 2160) a píxeles de pantalla
  const aPantalla = (x, y) => [(x / AN - S.cub[2]) / S.cub[0] * S.w, (y / AL - S.cub[3]) / S.cub[1] * S.h];
  const imagen = async (src, n = 3) => { for (;;) try { const i = new Image(); await new Promise((ok, ko) => { i.onload = ok; i.onerror = () => ko(new Error('No carga ' + src)); i.src = src; }); await i.decode?.().catch(() => {}); return i; } catch (e) { if (!--n) throw e; await new Promise(r => setTimeout(r, 700)); } };
  const traza = (y0, x0, y1, x1) => { const a = Math.max(0, Math.floor(y0 * 255)), b = Math.min(255, Math.ceil(y1 * 255)); for (let i = a; i <= b; i++) corte[i] = x0 + (x1 - x0) * Math.min(1, Math.max(0, (i / 255 - y0) / Math.max(1e-4, y1 - y0))); for (let i = b + 1; i < 256; i++) corte[i] = x1; S.corteNuevo = true; };
  const rx = rasc.getContext('2d', { willReadFrequently: true });
  const limpiaRasca = () => { rx.globalCompositeOperation = 'source-over'; rx.fillStyle = '#000'; rx.fillRect(0, 0, 128, 256); S.rascNuevo = true; };
  const frota = (x0, y0, x1, y1, r) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .012) + 1; rx.globalCompositeOperation = 'lighter'; for (let i = 1; i <= n; i++) { const x = (x0 + (x1 - x0) * i / n) * 128, y = (y0 + (y1 - y0) * i / n) * 256, a = r * 128, b = a * S.w / S.h * 2; rx.save(); rx.translate(x, y); rx.scale(1, b / a); const g = rx.createRadialGradient(0, 0, 0, 0, 0, a); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); rx.fillStyle = g; rx.fillRect(-a, -a, a * 2, a * 2); rx.restore(); } S.rascNuevo = true; };
  const rascado = () => { const d = rx.getImageData(0, 0, 128, 256).data; let n = 0; for (let i = 0; i < d.length; i += 64) n += d[i] > 110; return n / (d.length / 64); };
  addEventListener('deviceorientation', e => { if (e.gamma !== null) S.mira = [Math.max(-1, Math.min(1, e.gamma / 28)), Math.max(-1, Math.min(1, (e.beta - 48) / 40))]; });
  const base = { S, alPintar, corte, traza, frota, rascado, limpiaRasca, aPantalla, imagen, mide };

  // Si va a tirones se baja la resolución; si ni así llega a 14 imágenes por segundo, versión sencilla y se sigue por la misma capa.
  // Si al bajarla no mejora, el límite lo pone el móvil (modo ahorro, 30 por segundo): se devuelve la nitidez y no se toca más.
  const sencilla = () => location.replace('?simple');
  let antes = 0, ritmo = [], malas = 0, salta = true, inicio = null, fijo = false; document.addEventListener('visibilitychange', () => { salta = true; ritmo = []; });
  function vigila(ms) {
    ritmo.push(ms); if (ritmo.length < 40 && (ritmo.length < 5 || ritmo.reduce((a, b) => a + b) < 1600)) return;
    const medio = ritmo.sort((a, b) => a - b)[ritmo.length >> 1]; ritmo = [];
    if (medio > 25 && ajuste > .4 && !fijo) { inicio ??= { medio, ajuste, pasos: -1 }; if (++inicio.pasos === 2 && medio > inicio.medio * .85) { ajuste = inicio.ajuste; fijo = true; return mide(); } ajuste = Math.max(.4, ajuste * Math.max(.45, Math.min(.78, Math.sqrt(22 / medio)))); mide(); }
    else if (medio > 70) { if (++malas > 1) sencilla(); } else malas = 0;
  }
  function bucle(ms) {
    const dt = Math.min(.05, (ms - antes) / 1000 || .016), real = ms - antes; antes = ms; S.t = ms / 1000;
    S.viento *= Math.exp(-dt * .9);
    const m = Math.min((1 - S.cub[0]) / 2, .014), k = Math.min(1, dt * 2.2), tx = Math.sin(S.t * .23) * .45 + S.mira[0] * .55, ty = Math.cos(S.t * .19) * .4 + S.mira[1] * .4;
    S.cam[0] += (tx * m - S.cam[0]) * k; S.cam[1] += (ty * .006 - S.cam[1]) * k;
    const seg = Math.min(.3, real / 1000 || .016); for (const f of alPintar) f(dt, S.t, seg); // seg: tiempo real, para que lo que dura unos segundos los dure también en un móvil lento
    pinta();
    if (gl && !salta && document.visibilityState === 'visible') vigila(real); salta = false;
    requestAnimationFrame(bucle);
  }
  const arranca = () => { mide(); addEventListener('resize', mide); limpiaRasca(); requestAnimationFrame(bucle); };
  let pinta = () => {};
  if (!gl) return { ...base, ...sencillo(), arranca };

  // ───── WebGL
  const vs = `#version 300 es
  in vec2 p; out vec2 v; uniform float uVuelta; void main() { v = p; gl_Position = vec4(p.x * 2. - 1., (1. - p.y * 2.) * uVuelta, 0., 1.); }`;
  const comun = `#version 300 es
  precision highp float; in vec2 v; out vec4 o;
  uniform vec2 uTam; uniform vec4 uCub; uniform float uT, uViento; uniform sampler2D uRuido;
  float n(vec2 p) { return textureLod(uRuido, p, 0.).r; }
  vec2 pintura(vec2 s) { return s * uCub.xy + uCub.zw; }`;
  const fsPapel = comun + `
  uniform sampler2D uA, uAm, uB, uBm, uCorte, uEsc, uRasc; uniform float uPunta, uAbre, uHielo, uHieloB, uLod;
  vec3 cuadro(sampler2D t, sampler2D m, vec2 s) {
    vec2 p = pintura(s); vec3 k = textureLod(m, p, 0.).rgb;
    float q = n(p * vec2(.9, .7) + vec2(-uT * .03, uT * .004)), r = n(p * vec2(3.1, 2.2) + vec2(-uT * .09, 0.));
    vec2 d = vec2(k.r * (sin(uT * 2.3 + p.x * 40. + p.y * 64.) * .3 + sin(uT * 1.1 + r * 14.) * .4 + (q - .5) * 3.) * .0021 * (1. + uViento * 3.), k.r * (r - .5) * .002);
    d += k.b * vec2(sin(uT * .05) * .010 + (n(p * .5 + vec2(uT * .003, 0.)) - .5) * .020, (n(p * .5 + vec2(3.3, uT * .003)) - .5) * .010);
    d.x += k.g * (sin(p.y * 640. + uT * 2.4) * .4 + n(p * vec2(1.3, 8.) + vec2(0., uT * .04)) - .5) * .0045;
    vec3 c = textureLod(t, p + d, uLod).rgb;
    c *= 1. + k.r * (smoothstep(.52, .8, q) * .27 - smoothstep(.48, .2, q) * .11) * (1. + uViento);
    return c + k.g * smoothstep(.62, .84, n(p * vec2(1.3, 21.) + vec2(uT * .011, uT * .04))) * smoothstep(.35, .75, n(p * vec2(2.7, 9.) + vec2(.4 - uT * .02, uT * .01))) * .24 * vec3(1., .92, .80);
  }
  vec3 helado(sampler2D t, sampler2D m, float hielo) {
    vec2 p = pintura(v), e = v * vec2(1., uTam.y / uTam.x * .5) / max(1., uTam.y / uTam.x * .5); float cr = textureLod(uEsc, e, 0.).r, ra = textureLod(uRasc, v, 0.).r + (1. - hielo) * 1.8;
    float q = smoothstep(.30, .56, ra + (cr - .4) * .24 * smoothstep(0., .1, ra)), filo = smoothstep(.02, .5, q) * (1. - smoothstep(.5, .98, q));
    vec2 z = vec2(.021, .012); float h = 4.4; vec2 g = (vec2(cr, n(e * 2.)) - .4) * .035;
    vec3 b = (textureLod(t, p + g + z, h).rgb + textureLod(t, p + g - z, h).rgb + textureLod(t, p + g + vec2(z.x, -z.y), h).rgb + textureLod(t, p + g + vec2(-z.x, z.y), h).rgb) * .25;
    vec3 hi = mix(b * vec3(.84, .9, 1.1), vec3(.93, .95, 1.), clamp(.26 + cr * .78, 0., .96)) + smoothstep(.55, .9, cr) * (.5 + .5 * sin(uT * 2. + n(e * 3.) * 60.)) * .12;
    vec3 c = q > .001 ? mix(hi, cuadro(t, m, v + (vec2(cr, .5) - .5) * filo * .02), q) : hi;
    return c + filo * vec3(.20, .21, .25);
  }
  float corta(float y) { return textureLod(uCorte, vec2(.5, y), 0.).r + (n(vec2(.37, y * 1.7)) - .5) * .06 + (n(vec2(.71, y * 6.)) - .5) * .03 + (n(vec2(.13, y * 31.)) - .5) * .011; }
  vec3 mitad(float l) {
    float ar = uTam.x / uTam.y, a = -l * uAbre * .55, s = sin(a), k = cos(a); vec2 piv = vec2(l < 0. ? -.3 : 1.3, 1.1), q = (v - piv) * vec2(ar, 1.);
    q = vec2(k * q.x - s * q.y, s * q.x + k * q.y) / vec2(ar, 1.) + piv; q.x -= l * uAbre * uAbre * 1.1;
    q.x -= l * .30 * pow(max(uPunta - q.y, 0.), 1.35);
    return vec3(q, l * (q.x - corta(q.y)) * uTam.x);
  }
  vec4 hoja(vec3 h, float l) {
    if (h.z < 0. || h.y < 0. || h.y > 1.) return vec4(0.);
    float d = max(uPunta - h.y, 0.) + uAbre, ab = clamp(d * 3., 0., 1.), e = h.z;
    float f = (l < 0. ? 2. + 26. * n(vec2(.2, h.y * 3.)) * n(vec2(.9, h.y * 1.3)) + 6. * n(vec2(.55, h.y * 19.)) : 1. + 4. * n(vec2(.8, h.y * 6.))) * smoothstep(0., .06, d);
    vec3 c = cuadro(uA, uAm, h.xy); float x = max(e - f, 0.);
    c *= 1. - .36 * ab * exp(-x / 22.); c += .15 * ab * exp(-pow((x - 40.) / 19., 2.));
    c = mix(vec3(1., .985, .95) * (.84 + .2 * n(h.xy * vec2(7., 12.))), c, smoothstep(f - 1.2, f + .5, e));
    return vec4(c, smoothstep(0., 1.3, e));
  }
  void main() {
    vec3 c;
    if (uHielo > 0.) c = helado(uA, uAm, uHielo);
    else if (uPunta <= 0. || (v.y > uPunta && uAbre <= 0.)) c = cuadro(uA, uAm, v);
    else {
      vec3 l = mitad(-1.), r = mitad(1.); vec4 i = hoja(l, -1.), d = hoja(r, 1.);
      float t = max(i.a, d.a); vec3 p = i.a > d.a ? i.rgb : d.rgb; c = p;
      if (t < .999) { vec3 b = uHieloB > 0. ? helado(uB, uBm, 1.) : cuadro(uB, uBm, v); b *= 1. - .55 * (1. - uAbre) * max(exp(min(l.z, 0.) / 24.), exp(min(r.z, 0.) / 24.)); c = mix(b, p, t); }
    }
    o = vec4(c, 1.);
  }`;
  const fsVega = comun + `
  uniform sampler2D uCielo, uLejos, uOrilla, uA; uniform float uDesp, uMezcla; const float H = ${(HZ / AL).toFixed(6)};
  vec3 paisaje(vec2 p) {
    vec3 c = textureLod(uCielo, vec2(p.x + (n(p * .5 + vec2(uT * .003, 0.)) - .5) * .012, min(p.y / H, .998)), 0.).rgb;
    vec2 l = vec2(p.x * .5 + uDesp, (p.y - H) * ${(AL / 560).toFixed(5)} + 1.); if (l.y > 0. && l.y < 1.) { vec4 a = textureLod(uLejos, l, 0.); c = c * (1. - a.a) + a.rgb; }
    l = vec2(p.x * .5 + uDesp * 3., (p.y - H) * ${(AL / 380).toFixed(5)} + .965); if (l.y > 0. && l.y < 1.) { vec4 a = textureLod(uOrilla, l, 0.); c = c * (1. - a.a) + a.rgb; }
    return c;
  }
  void main() {
    vec2 p = pintura(v); vec3 c;
    if (p.y < H) c = paisaje(p);
    else {
      float h = p.y - H, f = smoothstep(0., .42, h), on = n(vec2(p.x * .8 + uDesp * 1.4, h * 7. - uT * .02)) - .5;
      c = paisaje(vec2(p.x + (on * .030 + sin(h * 430. - uT * 1.9) * .0018) * smoothstep(0., .10, h), max(H - h * 1.05 - abs(on) * .006, .002)));
      c = mix(c * vec3(.92, .85, .96), vec3(.25, .21, .47), .14 + f * .30);
      c += smoothstep(.64, .84, n(vec2(p.x * 1.1 + uDesp * 6., h * 12. - uT * .03))) * .17 * vec3(1., .86, .74) * (1. - f * .5);
      c = mix(c, vec3(1., .9, .78), .55 * exp(-h * 700.));
    }
    o = vec4(uMezcla < 1. ? mix(textureLod(uA, p, 0.).rgb, c, uMezcla) : c, 1.);
  }`;
  const progr = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
  const papel = progr(fsPapel), vega = progr(fsVega), tex = new Map();
  const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  function sube(img, { rep = false, mip = false, pre = false } = {}) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); if (img) gl.texImage2D(gl.TEXTURE_2D, 0, pre ? gl.RGBA : gl.RGB, pre ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep && !pre ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; }
  const ruido = (() => { const N = 256, a = new Float32Array(N * N); let sem = 7; const al = () => (sem = sem * 16807 % 2147483647) / 2147483647; for (const [cel, amp] of [[8, .5], [16, .28], [32, .15], [64, .09]]) { const g = Array.from({ length: cel * cel }, al), q = N / cel; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / q, y = j / q, X = x | 0, Y = y | 0, u = (x - X) ** 2 * (3 - 2 * (x - X)), w = (y - Y) ** 2 * (3 - 2 * (y - Y)), v = (b, d) => g[(Y + d) % cel * cel + (X + b) % cel]; a[j * N + i] += amp * ((v(0, 0) * (1 - u) + v(1, 0) * u) * (1 - w) + (v(0, 1) * (1 - u) + v(1, 1) * u) * w); } } let mn = 9, mx = -9; for (const v of a) { mn = Math.min(mn, v); mx = Math.max(mx, v); } const d = new Uint8Array(N * N * 4); a.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255 * (v - mn) / (mx - mn); d[i * 4 + 3] = 255; }); return sube(new ImageData(new Uint8ClampedArray(d.buffer), N, N), { rep: true }); })();
  const negro = sube(null), tCorte = gl.createTexture(), tRasc = sube(rasc); let tEsc = negro;
  gl.bindTexture(gl.TEXTURE_2D, tCorte); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const ata = (pr, l) => l.forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u[k], i); });
  function comunes(pr, vuelta = 1, cub = null) { gl.useProgram(pr.p); gl.uniform1f(pr.u.uVuelta, vuelta); gl.uniform2f(pr.u.uTam, S.w, S.h); const q = cub || [S.cub[0], S.cub[1], S.cub[2] + S.cam[0], S.cub[3] + S.cam[1]]; gl.uniform4f(pr.u.uCub, ...q); gl.uniform1f(pr.u.uT, S.t % 4000); gl.uniform1f(pr.u.uViento, S.viento); }
  function pintaVega(v, vuelta, cub, mezcla) { comunes(vega, vuelta, cub); gl.uniform1f(vega.u.uDesp, S.desp); gl.uniform1f(vega.u.uMezcla, mezcla); ata(vega, [['uRuido', ruido], ['uCielo', v.cielo], ['uLejos', v.lejos], ['uOrilla', v.orilla], ['uA', mezcla < 1 ? v.t : negro]]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  const cargas = {};
  const carga = nombre => cargas[nombre] ??= (async () => {
    if (nombre === 'vega') {
      const [a, b, d] = await Promise.all(['cielo', 'lejos', 'orilla'].map(k => imagen(`img/vega-${k}.webp`))), v = { cielo: sube(a), lejos: sube(b, { rep: true, pre: true }), orilla: sube(d, { rep: true, pre: true }) };
      v.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, AN, AL, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
      const f = gl.createFramebuffer(), d0 = S.desp; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, v.t, 0); gl.viewport(0, 0, AN, AL); S.desp = 0; pintaVega(v, -1, [1, 1, 0, 0], 1); S.desp = d0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); v.m = negro; tex.set(nombre, v); return;
    }
    const [i, m, e] = await Promise.all([imagen(`img/${nombre}.webp`), nombre === 'papel' ? null : imagen(`img/${nombre}-m.webp`), nombre === 'vejer' ? imagen('img/escarcha.webp') : null]);
    if (e) tEsc = sube(e, { rep: true }); tex.set(nombre, { t: sube(i, { mip: true }), m: m ? sube(m) : negro });
  })().catch(e => { delete cargas[nombre]; throw e; });
  const olvida = nombre => { const v = tex.get(nombre); if (!v) return; for (const t of new Set(Object.values(v))) if (t !== negro) gl.deleteTexture(t); tex.delete(nombre); delete cargas[nombre]; };
  pinta = () => {
    if (S.corteNuevo) { S.corteNuevo = false; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tCorte); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 256, 0, gl.RED, gl.FLOAT, corte); }
    if (S.rascNuevo) { S.rascNuevo = false; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tRasc); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, rasc); }
    const a = tex.get(S.a), b = tex.get(S.b); if (!a) return; gl.viewport(0, 0, c.width, c.height);
    if (S.a === 'vega' && S.vega > 0) return pintaVega(a, 1, null, S.vega);
    comunes(papel); const u = papel.u; gl.uniform1f(u.uPunta, b ? S.punta : 0); gl.uniform1f(u.uAbre, S.abre); gl.uniform1f(u.uHielo, S.hielo); gl.uniform1f(u.uHieloB, S.hieloB); gl.uniform1f(u.uLod, Math.max(0, Math.log2(AN * S.cub[0] / c.width) - .3));
    ata(papel, [['uRuido', ruido], ['uA', a.t], ['uAm', a.m], ['uB', b?.t || a.t], ['uBm', b?.m || negro], ['uCorte', tCorte], ['uEsc', tEsc], ['uRasc', tRasc]]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  // Si el sistema nos quita la tarjeta gráfica, recargamos y seguimos en la misma capa
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); let n = 0; try { n = +sessionStorage.getItem('caidas') || 0; sessionStorage.setItem('caidas', n + 1); } catch { n = 9; } setTimeout(() => n > 1 ? sencilla() : location.reload(), 300); });
  return { ...base, carga, olvida, arranca, gl: true };

  // ───── Sin WebGL: las mismas escenas, sin viento, y el papel baja como un telón
  function sencillo() {
    c.remove(); const pila = document.createElement('div'); pila.className = 'plano'; pila.style.cssText = 'z-index:0;isolation:isolate'; caja.prepend(pila);
    const mk = z => { const d = document.createElement('div'); d.className = 'plano'; d.style.zIndex = z; pila.append(d); return d; }, A = mk(2), B = mk(0), hielo = document.createElement('canvas'); hielo.className = 'plano'; hielo.width = 540; hielo.height = 1080; pila.append(hielo);
    const hx = hielo.getContext('2d'), quita = document.createElement('canvas'), flor = new Image(); quita.width = 128; quita.height = 256; flor.onload = () => { S.rascNuevo = true; }; flor.src = 'img/escarcha.webp'; const color = hx.createLinearGradient(0, 0, 0, 1080); color.addColorStop(0, '#7f78cf'); color.addColorStop(.48, '#c3aee0'); color.addColorStop(1, '#93a5b8');
    const fondo = (d, k) => { if (d.k === k) return; d.k = k; d.style.background = k ? `url(img/${k}.webp) 50% 60%/cover` : 'none'; };
    pinta = () => { fondo(A, S.a); fondo(B, S.b); A.style.clipPath = S.b ? `inset(${Math.min(1, S.punta) * 100}% 0 0 0)` : 'none'; const h = Math.max(S.hielo, S.hieloB); hielo.style.display = h ? '' : 'none'; hielo.style.zIndex = S.hieloB ? 1 : 3; hielo.style.opacity = h; if (S.rascNuevo && h) { S.rascNuevo = false; const d = rx.getImageData(0, 0, 128, 256), q = d.data; for (let i = 0; i < q.length; i += 4) q[i + 3] = Math.min(255, q[i] * 1.6); quita.getContext('2d').putImageData(d, 0, 0); hx.globalCompositeOperation = 'source-over'; hx.fillStyle = color; hx.fillRect(0, 0, 540, 1080); if (flor.naturalWidth) { hx.globalCompositeOperation = 'screen'; hx.globalAlpha = .88; hx.drawImage(flor, 0, 0, 540, 1080); hx.globalAlpha = 1; } hx.globalCompositeOperation = 'destination-out'; hx.drawImage(quita, 0, 0, 540, 1080); } };
    return { carga: k => imagen(`img/${k}.webp`), olvida() {}, gl: false };
  }
})();
