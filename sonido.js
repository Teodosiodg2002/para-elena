// El sonido, fabricado aquí mismo: papel, hielo, viento, vías y una caja de música.
// Todo vive por encima de 500 Hz, porque el altavoz de un móvil casi no da los graves.
// Cada acierto toca un trozo de la melodía y al final suena entera, como el pueblo escondido en los cuadros.
// Si el navegador no puede, el juego sigue igual en silencio.
const Sonido = (() => {
  const CA = window.AudioContext || window.webkitAudioContext, azar = Math.random, boton = document.getElementById('sonido');
  let a = null, sal, eco, medidor, soplo, roces = {}, mudo = false;
  try { mudo = sessionStorage.getItem('mudo') === '1'; } catch { /* modo privado */ }

  // El ruido se fabrica con la página en reposo, para que el primer toque no dé un tirón en un móvil lento
  const RITMO = 44100, HECHO = {}, ruido = (seg, f) => { const d = new Float32Array(RITMO * seg | 0); f(d); return d; };
  const cola = () => ruido(2.4, d => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; y += (azar() * 2 - 1 - y) * (.55 - .4 * t); d[i] = y * (1 - t) ** 3.2; } }); // sala: se apaga y se oscurece
  const FABRICA = { izq: cola, der: cola, soplo: () => ruido(2.5, d => { for (let i = 0; i < d.length; i++) d[i] = azar() * 2 - 1; }),
    // Fibra que se rompe: ruido a trompicones, con algún chasquido
    fibra: () => ruido(3, d => { let e = 0, o = 0, k = 0; for (let i = 0; i < d.length; i++) { if (--k <= 0) { k = RITMO * (.0015 + azar() ** 3 * .022); o = azar() ** 2.4; } e += (o - e) * .03; d[i] = (azar() * 2 - 1) * e + (azar() < .0007 ? azar() * 1.8 - .9 : 0); } }) };
  const dato = k => HECHO[k] ||= FABRICA[k](), reposo = window.requestIdleCallback || (f => setTimeout(f, 250)), adelanta = ([k, ...mas]) => k && reposo(() => { dato(k); adelanta(mas); });
  if (CA) adelanta(Object.keys(FABRICA));
  const bufer = (...ks) => { const b = a.createBuffer(ks.length, dato(ks[0]).length, a.sampleRate); ks.forEach((k, c) => b.getChannelData(c).set(dato(k))); return b; };
  const gana = (v, ...a_) => { const g = a.createGain(); g.gain.value = v; for (const d of a_) g.connect(d); return g; };
  const filtro = (tipo, f, q = .7) => { const x = a.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; return x; };
  const enfila = (...n) => { n.reduce((x, y) => (x.connect(y), y)); return n; };

  function monta() {
    const lim = a.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; medidor = a.createAnalyser(); sal = gana(mudo ? 0 : .9, lim); enfila(lim, medidor, a.destination);
    eco = a.createConvolver(); eco.buffer = bufer('izq', 'der'); enfila(eco, gana(.5), sal); soplo = bufer('soplo'); const fibra = bufer('fibra');
    const bucle = (b, vel, ...f) => { const s = a.createBufferSource(), g = gana(0, sal); s.buffer = b; s.loop = true; s.playbackRate.value = vel; enfila(s, ...f, g); s.start(); return g.gain; };
    roces = { papel: bucle(fibra, 1, filtro('highpass', 700), filtro('lowpass', 7500)), hielo: bucle(fibra, 1.9, filtro('highpass', 3600), filtro('lowpass', 11000)), via: bucle(soplo, .5, filtro('bandpass', 640, .6)), aire: bucle(soplo, .5, filtro('lowpass', 480, .3), filtro('highpass', 120)) };
    roces.aire.setTargetAtTime(.014, a.currentTime, 2.5);
  }
  // Los navegadores solo dejan sonar después de un toque
  function abre() { if (!CA) return; if (a) { if (a.state !== 'running') a.resume?.()?.catch?.(() => {}); return; } try { a = new CA(); monta(); a.resume?.()?.catch?.(() => {}); } catch { a = null; } }
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, abre, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (a) (document.hidden ? a.suspend() : a.resume())?.catch?.(() => {}); });

  // Lo que suena mientras se roza: sube con la velocidad del dedo y se calla solo al parar
  const roce = (k, v) => { const g = a && roces[k]; if (!g) return; const t = a.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v * .55, t, .018); g.setTargetAtTime(0, t + .07, .04); };
  // Lengüeta de caja de música: el tono, sus armónicos, que mueren antes, y un golpecito metálico
  function nota(m, cuando = 0, vol = .15, dura = 1.5) {
    if (!a) return; const t = a.currentTime + .01 + cuando, g = gana(vol, sal, eco), f = 440 * 2 ** ((m - 69) / 12);
    for (const [k, v, d] of [[1, 1, 1], [2.003, .26, .5], [3.01, .13, .3], [6.27, .06, .09]]) { if (f * k > 12000) continue; const o = a.createOscillator(), e = gana(0, g); o.frequency.value = f * k; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .003); e.gain.exponentialRampToValueAtTime(.0001, t + dura * d); o.connect(e); o.start(t); o.stop(t + dura * d + .05); }
  }
  const golpe = (f0, f1, vol, dura, cuando = 0) => { if (!a) return; const t = a.currentTime + .005 + cuando, o = a.createOscillator(), g = gana(0, sal); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g); o.start(t); o.stop(t + dura + .02); bufido(1700, vol * .6, .035, cuando, 1); };
  function bufido(f, vol, dura, cuando = 0, q = .8, f1 = f, sube = .12) { if (!a) return; const t = a.currentTime + .005 + cuando, s = a.createBufferSource(), x = filtro('bandpass', f, q), g = gana(0, sal); s.buffer = soplo; s.loop = true; x.frequency.setValueAtTime(f, t); if (f1 !== f) { x.frequency.exponentialRampToValueAtTime(f1, t + dura * .4); x.frequency.exponentialRampToValueAtTime(f, t + dura); } g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dura * sube); g.gain.exponentialRampToValueAtTime(.0001, t + dura); enfila(s, x, g); s.start(t, azar() * 2); s.stop(t + dura + .05); }

  // Un vals de ocho compases: [nota, tiempos], y debajo bajo y dos voces
  const T = .56, VALS = [[[81, 1], [84, .5], [81, .5], [79, 1]], [[76, 1.5], [77, .5], [79, 1]], [[74, 1], [77, .5], [81, .5], [84, 1]], [[82, 2], [81, 1]], [[81, 1], [86, .5], [84, .5], [81, 1]], [[79, 1.5], [81, .5], [82, 1]], [[81, 1], [79, 1], [76, 1]], [[77, 3]]];
  const BAJO = [[53, 60, 64], [52, 60, 67], [50, 57, 64], [46, 57, 62], [45, 60, 65], [43, 58, 65], [48, 58, 64], [41, 60, 67]];
  function vals(de, a_, { bajo = false, cuando = 0, vol = .14, brillo = 0, toca = nota } = {}) { let t = cuando; for (let i = de; i < a_; i++) { if (bajo) BAJO[i].forEach((m, k) => toca(m, t + k * T, k ? .045 : .08, k ? 1.3 : 2.3)); let u = t; for (const [m, d] of VALS[i]) { toca(m, u, vol, 1.2 + d * .5); if (brillo && d >= 1) toca(m + 12, u + .02, brillo, 1); u += d * T; } t += 3 * T; } return t; }
  // La melodía entera son cientos de notas: se van dando de poco en poco, no todas en el mismo fotograma
  let fila = [], tic = 0; const apunta = (m, t, v, d) => fila.push([m, a.currentTime + t, v, d]);
  function avanza() { while (a && fila.length && fila[0][1] < a.currentTime + 1.2) { const [m, t, v, d] = fila.shift(); nota(m, Math.max(0, t - a.currentTime), v, d); } if (!fila.length) { clearInterval(tic); tic = 0; } }
  const TROZOS = [[0, 2], [2, 4], [4, 6], [6, 7], [7, 8]];

  // El botón de silencio
  const pinta = () => { boton.setAttribute('aria-pressed', !mudo); boton.setAttribute('aria-label', mudo ? 'Activar el sonido' : 'Quitar el sonido'); };
  if (CA) { const d = 'M7 16H13L21 9V31L13 24H7Z', o = 'M26 15.500Q29.500 20 26 24.500M30 11Q36.500 20 30 29', x = 'M26.500 16L34 24M34 16L26.500 24'; boton.innerHTML = `<svg viewBox="0 0 42 40" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" fill="#3b2833" stroke="#3b2833" stroke-width="6"/><g fill="none" stroke="#3b2833" stroke-width="6.500"><path class="ondas" d="${o}"/><path class="cruz" d="${x}"/></g><path d="${d}" fill="#fffdf2" stroke="#fffdf2" stroke-width="1.500"/><g fill="none" stroke="#fffdf2" stroke-width="2.600"><path class="ondas" d="${o}"/><path class="cruz" d="${x}"/></g></svg>`; pinta(); boton.hidden = false; }
  boton.onclick = () => { mudo = !mudo; try { sessionStorage.setItem('mudo', mudo ? 1 : 0); } catch { /* modo privado */ } pinta(); abre(); if (a) sal.gain.setTargetAtTime(mudo ? 0 : .9, a.currentTime, .03); if (!mudo) nota(84, .05, .1); };

  return {
    roce, nota, abre, avanza,
    acierto(k) { vals(...TROZOS[k]); if (k === 4) [81, 84, 89].forEach((m, i) => nota(m, .28 + i * .2, .1, 1.8)); },
    final() { if (!a) return; fila = []; const toca = apunta, t = vals(0, 8, { bajo: true, cuando: .3, toca }), u = vals(0, 8, { bajo: true, cuando: t, brillo: .035, toca }); [53, 60, 65, 69, 72, 77, 84, 89].forEach((m, i) => toca(m, u - 3 * T + .5 + i * .24, .07, 3)); fila.sort((x, y) => x[1] - y[1]); clearInterval(tic); tic = setInterval(avanza, 250); avanza(); },
    falla() { nota(74, 0, .11, .35); nota(73, .15, .11, .55); },
    viento(v = 1) { bufido(320, .2 * v, 1.2, 0, .8, 1500, .35); },
    lazo() { bufido(900, .08, .35, 0, 1.2, 3400, .3); nota(77, .1, .1); nota(84, .22, .1); },
    madera() { golpe(760, 420, .55, .14); golpe(1180, 700, .18, .08); },
    raiz() { golpe(680, 380, .3, .09); golpe(620, 340, .24, .09, .13); },
    timbre() { nota(88, 0, .1, 1.2); nota(84, .3, .1, 1.6); },
    chis() { bufido(2300, .16, .13, 0, 1.4, 3000, .2); bufido(4200, .26, .34, .1, 1.1, 5200, .06); },
    get estado() { return a?.state || 'cerrado'; }, get mudo() { return mudo; },
    nivel() { if (!a) return 0; const d = new Float32Array(2048); medidor.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length); },
  };
})();
