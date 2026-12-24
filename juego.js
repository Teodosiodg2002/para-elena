// El juego: cinco capas, una por pregunta. Para cambiar textos basta con tocar este bloque.
const HISTORIA = ['La cerveza a la que me invitaste', 'Nochevieja', 'El primer beso', 'Un día de playa', 'El 19 de diciembre']; // en orden
const CAPAS = [
  { fondo: 'noche', pregunta: 'Pon nuestra historia en orden', ayuda: 'Toca los farolillos, del primero al último.', juega: historia, rasga: 'Primera capa.\nRásgala.' },
  { fondo: 'girasoles', pregunta: 'Carnaval de Cádiz. ¿De qué íbamos?', juega: disfraz, rasga: 'Segunda capa.\nRásgala.' },
  { fondo: 'vega', pregunta: 'Metro de Granada,\ndespués de una comilona', ayuda: 'Mantén pulsado y aguanta hasta la parada.', juega: trayecto, rasga: 'Tercera capa.\nRásgala.' },
  { fondo: 'bosque', pregunta: 'Tienes alergia a todo', ayuda: 'Toca lo único que no te la da.', juega: alergia, rasga: 'Cuarta capa.\nRásgala.' },
  { fondo: 'cruce', pregunta: '¿Qué hacemos del 2 al 4 de enero?', ayuda: 'Por una vez, elige tú.', juega: elige, rasga: 'Quinta capa.\nRásgala.', claro: true },
];
const SALIDA = new Date(2027, 0, 2);
// Dónde se esconde el pueblo en cada cuadro: x, y y ancho sobre la imagen original, y las medidas de esta
const PISTAS = [['noche', 226, 1268, 300, 1080], ['girasoles', 790, 1128, 210, 1080], ['tira-vega', 334, 248, 250, 1080, 460], ['bosque', 480, 1156, 250, 1080], ['cruce', 372, 1048, 440, 1080]];

const parar = []; // lo que cada capa deja en marcha y hay que apagar al irse
const $ = s => document.querySelector(s), esc = $('#escenario'), tab = $('#tablero'), S = Escenario.S;
const espera = ms => new Promise(r => setTimeout(r, ms)), vibra = p => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };
const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; if (t === 'button') e.type = 'button'; e.innerHTML = h; return e; };
const pon = (e, x, y) => { e.style.left = x + '%'; e.style.top = y + '%'; tab.append(e); return e; };
const memoria = { get paso() { try { return +sessionStorage.getItem('paso') || 0; } catch { return 0; } }, set paso(v) { try { sessionStorage.setItem('paso', v); } catch { /* modo privado */ } } };
const centro = e => { const r = e.getBoundingClientRect(), q = esc.getBoundingClientRect(); return [r.left - q.left + r.width / 2, r.top - q.top + r.height / 2]; };
const donde = e => { const r = esc.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
const bajo = () => { const q = $('#ayuda.ve') || $('#pregunta'); return (q.getBoundingClientRect().bottom - esc.getBoundingClientRect().top) / S.h * 100; }; // dónde acaba el texto, en %
const suave = t => t * t * (3 - 2 * t);

function letras(e, texto) { let i = 0; e.classList.remove('vuela'); e.setAttribute('aria-label', texto.replaceAll('\n', ' ')); e.innerHTML = texto.split('\n').map(r => `<span class="renglon" aria-hidden="true">${r.split(' ').map(p => `<span class="p">${[...p].map(l => `<span class="l" style="--i:${i++}">${l}</span>`).join('')}</span>`).join(' ')}</span>`).join(' ');
  ajusta(e);
}
// Con varios renglones no se parte ninguno: si alguno no cabe, encoge la letra
function ajusta(e) {
  const R_ = [...e.children]; e.style.fontSize = ''; e.classList.toggle('varios', R_.length > 1); if (R_.length < 2) return;
  const c = getComputedStyle(e), hueco = e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), ancho = Math.max(...R_.map(r => r.lastElementChild.offsetLeft + r.lastElementChild.offsetWidth - r.firstElementChild.offsetLeft)); if (ancho > hueco) e.style.fontSize = parseFloat(c.fontSize) * hueco / ancho * .985 + 'px';
}
const reajusta = () => document.querySelectorAll('.varios').forEach(ajusta); addEventListener('resize', reajusta); document.fonts?.ready.then(reajusta);
const letraLista = () => Promise.race([Promise.all(['400 30px "Potta One"', '500 16px "Kiwi Maru"'].map(f => document.fonts.load(f, '¿Qué?'))), espera(2500)]).catch(() => {}); // sin la letra buena no se puede medir
const vuelan = e => e.classList.add('vuela');
let reloj; function sub(t, ms = 0) { const e = $('#sub'); clearTimeout(reloj); e.classList.remove('ve'); if (t) { void e.offsetWidth; e.textContent = t; e.classList.add('ve'); } if (ms) reloj = setTimeout(() => sub(''), ms); }
Escenario.alPintar.add(() => { tab.style.transform = `translate3d(${(-S.cam[0] / S.cub[0] * S.w).toFixed(2)}px, ${(-S.cam[1] / S.cub[1] * S.h).toFixed(2)}px, 0)`; });
addEventListener('contextmenu', e => e.preventDefault());
$('#dedo').addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // sin lupa ni selección en iPhone

// ───── Portada: se desata el lazo y nos metemos dentro del papel
function etiqueta() {
  const e = $('.etiqueta'), w = e.offsetWidth, h = e.offsetHeight, m = w / 2, a = 1.3, c = 42, y = 30, r = 18; if (!w) return;
  e.querySelector('.forma').innerHTML = P(`M${m - 3} 19C${m - 26} -2 ${m - 6} -22 ${m - 12} -62M${m + 3} 19C${m + 20} 0 ${m + 2} -24 ${m + 4} -62`, 'none', 5) + L(`M${m - 3} 19C${m - 26} -2 ${m - 6} -22 ${m - 12} -62M${m + 3} 19C${m + 20} 0 ${m + 2} -24 ${m + 4} -62`, '#fff3d6', 2.2)
    + `<path fill-rule="evenodd" fill="#fffdf2" stroke="#3b2833" stroke-width="2.6" stroke-linejoin="round" d="M${c} ${a}H${w - c}L${w - a} ${y}V${h - r}Q${w - a} ${h - a} ${w - r} ${h - a}H${r}Q${a} ${h - a} ${a} ${h - r}V${y}ZM${m - 6.5} 20a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0Z"/><circle cx="${m}" cy="20" r="9.6" fill="none" stroke="#c9303a" stroke-width="4.4"/><circle cx="${m}" cy="20" r="12.4" fill="none" stroke="#3b2833" stroke-width="1.8"/>`
    + P(`M${m - 3} 19C${m - 10} 12 ${m - 15} 8 ${m - 16.5} 2M${m + 3} 19C${m + 9} 13 ${m + 12} 8 ${m + 12.5} 2`, 'none', 5) + L(`M${m - 3} 20C${m - 10} 12 ${m - 15} 8 ${m - 16.5} 1M${m + 3} 20C${m + 9} 13 ${m + 12} 8 ${m + 12.5} 1`, '#fff3d6', 2.2);
}
function portada() {
  S.a = 'pradera'; Aire.ambiente('pradera'); Aire.guia.ve(.82, .44, .8, 'feliz'); $('#portada').hidden = false; $('#regalo').innerHTML = regalo(); etiqueta(); new ResizeObserver(etiqueta).observe($('.etiqueta')); letras($('#titulo'), 'Este regalo\nse abre acertando');
  return new Promise(ok => {
    let va = false; const abre = async () => {
      if (va) return; va = true; $('#empezar').disabled = $('#regalo').disabled = true; vuelan($('#titulo')); $('#portada').classList.add('desatado'); Sonido.abre(); Sonido.lazo(); Aire.sopla(1.1); vibra(15);
      Aire.rafaga(16, ['rosa', 'blanco', 'hoja'], S.w / 2, S.h * .6, 1.1); Aire.guia.ve(.5, -.2); const papel = Escenario.carga('papel'); await espera(820); await papel;
      const g = $('#regalo'), r = g.getBoundingClientRect(), [cx, cy] = centro(g), fy = cy - r.height / 2 + r.height * .687, k = Math.max(S.w / (r.width * .83), S.h / (r.height * .488)) * 1.12;
      g.style.transformOrigin = '50% 68.7%'; g.style.zIndex = 5;
      const a = g.animate([{ transform: 'none' }, { transform: `translate(${S.w / 2 - cx}px, ${S.h / 2 - fy}px) scale(${k})` }], { duration: Aire.quieto ? 300 : 950, easing: 'cubic-bezier(.6,0,.85,.4)', fill: 'forwards' });
      await espera(Aire.quieto ? 280 : 830); S.a = 'papel'; Aire.ambiente('papel'); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); await espera(270); a.cancel(); $('#portada').hidden = true; ok();
    };
    $('#empezar').onclick = $('#regalo').onclick = abre;
  });
}

// ───── Rasgar: el corte sigue al dedo, y al llegar abajo las dos mitades salen volando
async function desenvuelve(texto, siguiente) {
  await Escenario.carga(siguiente); const antes = S.a, d = $('#dedo'), rot = $('#rotulo');
  Object.assign(S, { b: siguiente, punta: 0, abre: 0, hieloB: siguiente === 'vejer' ? 1 : 0 }); letras(rot, texto); d.hidden = false; d.setAttribute('aria-label', texto.replaceAll('\n', ' ')); d.focus({ preventScroll: true }); Aire.guia.rasga();
  await new Promise(ok => {
    let abajo = false, toca = false, px = .5, py = 0, cx = .5, hecho = false, vuelo = 0, tic = 0;
    const empieza = () => { if (toca) return; toca = true; cx = px; Aire.guia.oculta(); Aire.guia.ve(1.3, .1); vuelan(rot); sub(''); };
    d.onpointerdown = e => { if (hecho) return; try { d.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } abajo = true; [px, py] = donde(e); empieza(); };
    d.onpointermove = e => { if (abajo) [px, py] = donde(e); };
    d.onpointerup = d.onpointercancel = () => { abajo = false; if (S.punta > .4 || py > .55) hecho = true; };
    d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); empieza(); hecho = true; } };
    const paso = (_, t, dt) => {
      const meta = hecho ? 1.35 : abajo ? py : S.punta;
      if (meta > S.punta + .0005) {
        if (hecho) px += Math.sin(S.punta * 9) * dt * .22;
        const n = S.punta + (meta - S.punta) * (1 - Math.exp(-dt * (hecho ? 4.6 : 14))), nx = cx + (Math.max(.12, Math.min(.88, px)) - cx) * (1 - Math.exp(-dt * 13));
        Escenario.traza(S.punta, cx, n, nx); if (Math.floor(n * 16) > tic) { tic = Math.floor(n * 16); Aire.rafaga(4, [antes === 'papel' ? 'papel' : 'tira', 'tira'], nx * S.w, n * S.h, .55); vibra(6); } Sonido.roce('papel', Math.min(.5, .08 + (n - S.punta) / dt * .3)); S.punta = n; cx = nx;
      }
      if (S.punta > .95) hecho = true;
      if (hecho && S.punta > 1.03) { if (!vuelo) { Aire.sopla(1.2); Aire.ambiente(siguiente === 'vejer' ? 'hielo' : siguiente); vibra(20); } vuelo += dt / (Aire.quieto ? .3 : .9); S.abre = Math.min(1, vuelo) ** 1.7; if (vuelo >= 1) { Escenario.alPintar.delete(paso); ok(); } }
    };
    Escenario.alPintar.add(paso);
  });
  d.hidden = true; d.onpointerdown = d.onpointermove = d.onpointerup = d.onpointercancel = d.onkeydown = null; rot.textContent = ''; rot.classList.remove('vuela');
  Object.assign(S, { a: siguiente, b: null, punta: 0, abre: 0, hielo: S.hieloB, hieloB: 0 }); Escenario.corte.fill(.5); if (antes !== siguiente) Escenario.olvida(antes);
}

// ───── Cada capa: pregunta, juego, girasol que se abre y a rasgar
async function capa(k) {
  const c = CAPAS[k]; esc.classList.toggle('claro', !!c.claro); Escenario.carga(k < 4 ? CAPAS[k + 1].fondo : 'vejer').catch(() => {});
  $('#cabecera').hidden = false; $('#capas').innerHTML = CAPAS.map((_, i) => `<li class="${i < k ? 'si' : ''}" aria-label="Capa ${i + 1}${i < k ? ', abierta' : ''}">${florecita()}</li>`).join('');
  letras($('#pregunta'), c.pregunta); $('#ayuda').textContent = c.ayuda || ''; $('#ayuda').classList.toggle('ve', !!c.ayuda); tab.className = ''; tab.innerHTML = '';
  await c.juega();
  $('#capas').children[k].classList.add('si'); vibra([15, 60, 25]); await espera(2600);
  vuelan($('#pregunta')); $('#ayuda').classList.remove('ve'); tab.classList.add('sale'); Aire.sopla(.6); await espera(650); while (parar.length) parar.pop()(); tab.innerHTML = ''; tab.className = ''; $('#cabecera').hidden = true; S.vega = 0;
  await desenvuelve(c.rasga, k < 4 ? CAPAS[k + 1].fondo : 'vejer'); esc.classList.remove('claro');
}

// 1. Farolillos en orden
async function historia() {
  Aire.guia.ve(.5, .56, .62); Aire.guia.luz(1); const F = []; const baja = Math.max(0, bajo() + 1.5 + Math.min(S.w * .35, S.h * .185) * .485 / S.h * 100 - 31);
  await new Promise(ok => { let va = 0; [[3, 52, 68.5], [4, 26, 48], [1, 74, 51], [2, 27, 31], [0, 73, 33.5]].forEach(([k, x, y], i) => {
    const b = pon(el('button', 'farol', `<div class="cuelga"><i class="cuerda"></i><i class="halo"></i>${farol()}<span>${HISTORIA[k]}</span></div>`), x, y + baja); b.style.setProperty('--d', i * .13 + 's'); b.style.setProperty('--x', (i % 2 ? 1 : -1) * (12 + i * 9) + 'px'); b.style.setProperty('--g', (i % 2 ? 9 : -7) + 'deg'); F.push(b);
    b.onclick = () => { if (b.classList.contains('si')) return; b.classList.remove('no'); void b.offsetWidth; if (k !== va) { b.classList.add('no'); Sonido.falla(); sub('Para el carro, que eso fue después.', 2800); vibra([25, 40, 25]); return; } Sonido.nota([77, 79, 81, 84, 89][va]); va++; sub(''); b.classList.add('si'); b.setAttribute('aria-pressed', 'true'); vibra(12); Aire.rafaga(7, ['luz'], ...centro(b), .5, { cae: false, v: 1.6 }); Aire.guia.animo('feliz'); if (va === 5) ok(); };
  }); });
  await espera(700); Sonido.acierto(0); sub('Tardamos lo nuestro, pero llegamos.'); Aire.farolillos(38); F.forEach(b => b.classList.add('sube')); Aire.guia.ve(.5, .42, .8, 'feliz'); await espera(1500);
}

// 2. ¿De qué íbamos?
async function disfraz() {
  Aire.guia.ve(.5, .4, .62); Aire.guia.luz(.35); const malas = ['Eso mismo nos dijo un señor.', 'Otra que no lo pilla.']; let n = 0; const T_ = [];
  const buena = await new Promise(ok => [['Espantapájaros y maceta', () => pareja(espantapajaros(), maceta()), 26, 65.5], ['Van Gogh y un girasol', () => pareja(vangogh(), girasola()), 74, 65.5], ['Apicultor y abeja', () => pareja(apicultor(), abeja()), 50, 90]].forEach(([t, d, x, y], i) => {
    const b = pon(el('button', 'pareja', d() + `<b>${t}</b>`), x, y); b.style.setProperty('--d', .15 + i * .14 + 's'); T_.push(b);
    b.onclick = () => { if (i === 1) return ok(b); b.classList.add('fuera'); Aire.rafaga(14, ['sol', 'hoja'], ...centro(b), .8); Sonido.falla(); sub(malas[n++] || malas[1], 3000); vibra([25, 40, 25]); };
  }));
  T_.forEach(b => { b.onclick = null; if (b !== buena) b.classList.add('fuera'); }); buena.classList.add('si'); Sonido.acierto(1); buena.querySelector('svg').outerHTML = pareja(vangogh('feliz'), girasola('feliz', 'arriba')); sub(n ? '¡Por fin alguien que nos reconoce!' : '¡Por fin alguien que nos reconoce a la primera!'); Aire.lluvia(110, ['sol', 'sol', 'blanco']); Aire.sopla(.8); Aire.guia.ve(.5, .34, .8, 'feliz'); await espera(900);
}

// 3. Aguantar hasta la parada
async function trayecto() {
  S.desp = 0; Aire.guia.luz(.6); const via = el('div', 'via'), tren = el('div', 'tren', metro()), refl = el('div', 'tren reflejo', metro().replaceAll('cv', 'cv2')), pal = el('div', 'postecillo'), cas = el('div', 'caseta', caseta() + '<i>Libre</i>'), casR = el('div', 'caseta reflejo', caseta());
  const ruta = el('div', 'ruta', `<svg viewBox="0 0 300 30" aria-hidden="true"><path d="M10 15H290" stroke="#fffdf2" stroke-width="4" stroke-linecap="round" opacity=".55"/><path class="hecho" d="M10 15H290" stroke="#ffcd34" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="280" stroke-dashoffset="280"/>${[10, 73, 136, 199].map(x => `<circle cx="${x}" cy="15" r="6.500" fill="#fffdf2" stroke="#3b2833" stroke-width="2.400"/>`).join('')}<rect x="268" y="2" width="42" height="26" rx="8" fill="#fffdf2" stroke="#3b2833" stroke-width="2.400"/><text x="289" y="20.500" text-anchor="middle" font-family="Potta One,sans-serif" font-size="15" fill="#3b2833">WC</text><g class="va">${G('scale(.27)', cabezaElena('apurada'))}</g></svg>`);
  const bot = el('button', 'aguanta', '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="#c9303a" stroke="#3b2833" stroke-width="3"/><path d="M9 74A54 54 0 0 0 111 74Q60 122 9 74Z" fill="#96202c"/><circle cx="60" cy="60" r="45" fill="none" stroke="#ffffff33" stroke-width="7"/><circle class="aro" cx="60" cy="60" r="45" fill="none" stroke="#ffcd34" stroke-width="7" stroke-linecap="round" stroke-dasharray="283" stroke-dashoffset="283" transform="rotate(-90 60 60)"/></svg><span>Aguanta</span>');
  ruta.style.top = Math.max(29, bajo() + 1.2) + '%'; tab.append(refl, casR, via, cas, tren, pal, ruta, bot);
  let p = 0, v = 0, pulsa = false, castigo = 0, fase = 0, dist = 0, fin = null, cartel = ''; const DUR = 6.8, FRASES = [[.16, 'No pienses en agua.'], [.38, 'Ni en la fuente de las Batallas.'], [.6, 'Ni en el Genil.'], [.82, 'Ya casi.']];
  const suelta = () => { if (!pulsa) return; pulsa = false; bot.classList.remove('pulsa'); tren.classList.remove('prisa'); if (p > .03 && p < 1) { castigo = 1.5; fase = 0; tren.classList.add('fallo'); refl.classList.add('fallo'); Sonido.falla(); sub('Ya se ha enterado todo el vagón. Otra vez.', 3000); vibra([40, 50, 40]); Aire.guia.animo('susto'); setTimeout(() => { tren.classList.remove('fallo'); refl.classList.remove('fallo'); Aire.guia.animo('normal'); }, 1700); } };
  const empieza = () => { if (castigo > 0 || fin === null || p >= 1) return; pulsa = true; bot.classList.add('pulsa'); tren.classList.add('prisa'); sub(''); };
  bot.onpointerdown = e => { e.preventDefault(); try { bot.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } empieza(); }; bot.onpointerup = bot.onpointercancel = bot.onlostpointercapture = suelta;
  bot.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  bot.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); empieza(); } }; bot.onkeyup = suelta; bot.onblur = suelta;
  const paso = (_, t, dt) => {
    S.vega = Math.min(1, S.vega + dt * 1.6); castigo = Math.max(0, castigo - dt); const antes = p;
    if (pulsa) { v += (1 - v) * Math.min(1, dt * 2.4); p = Math.min(1, p + v * dt / DUR); } else if (p < 1) { v += ((castigo > 0 ? 0 : p > 0 ? -5 : 0) - v) * Math.min(1, dt * 6); p = Math.max(0, p + v * dt / DUR); if (!p) v = 0; } else v *= Math.exp(-dt * 3);
    S.desp = suave(p) * .35 + p * .65; const dd = p - antes, tr = Math.floor(dist / 2.3); dist += dd * 34; if (dd > 0) { Sonido.roce('via', .2 * v); if (Math.floor(dist / 2.3) > tr) Sonido.raiz(); }
    if (pulsa && fase < FRASES.length && p > FRASES[fase][0]) sub(FRASES[fase++][1], 1700);
    const W = S.w, H = S.h, alto = Math.min(H * .235, W * .53), k = alto / 262, y = H * .665 + Math.sin(t * 9) * Math.abs(v) * .7, lle = suave(Math.max(0, (p - .8) / .2)), x = W * (.945 - .30 * lle) - 730 * k + Math.sin(t * 1.3) * 2;
    tren.style.transform = `translate(${x}px, ${y - 251 * k}px) scale(${k})`; tren.style.transformOrigin = '0 0'; refl.style.transformOrigin = '0 0'; refl.style.transform = `translate(${x + Math.sin(t * 2.1) * 1.6}px, ${y + 251 * k + 8}px) scale(${k}, ${-k})`;
    for (const r of tab.querySelectorAll('.rueda')) r.style.transform = `rotate(${dist * 520}deg)`;
    via.style.top = y - 2 + 'px'; via.style.backgroundPositionX = -(dist * 900 % 26) + 'px'; const lp = W * 2.3; pal.style.height = y - H * .28 + 'px'; pal.style.left = lp - ((dist * 900 + W) % lp + lp) % lp - 40 + 'px';
    const cw = cas.offsetWidth, ch = cas.firstChild.getBoundingClientRect().height, cx = W * (1.32 - .50 * lle) - cw / 2; cas.style.left = casR.style.left = cx + 'px'; cas.style.top = y - ch + 6 + 'px'; casR.style.top = y + 4 + 'px'; casR.style.transform = 'scaleY(-1)';
    ruta.querySelector('.hecho').style.strokeDashoffset = 280 * (1 - p); ruta.querySelector('.va').setAttribute('transform', `translate(${10 + 244 * p} ${15 - Math.abs(Math.sin(t * 11)) * v * 2})`); bot.querySelector('.aro').style.strokeDashoffset = 283 * (1 - p);
    const m = Math.ceil((1 - p) * 10) * 100, l = m >= 1000 ? 'BAÑO: 1 KM' : m ? `BAÑO: ${m} M` : 'BAÑO: YA'; if (l !== cartel) { cartel = l; for (const q of tab.querySelectorAll('.tren text')) q.textContent = l; }
    if (p >= 1 && fin) { fin(); fin = null; }
  };
  Escenario.alPintar.add(paso); parar.push(() => Escenario.alPintar.delete(paso)); await espera(30); Aire.guia.ve(.2, .45, .66); await new Promise(ok => { fin = ok; });
  bot.classList.remove('pulsa'); tren.classList.remove('prisa'); bot.disabled = true; bot.style.cssText = 'transition:opacity .4s;opacity:0'; pulsa = false; Sonido.timbre(); await espera(350); tren.classList.add('vacio'); refl.classList.add('vacio'); await espera(250); cas.classList.add('llena'); cas.querySelector('i').textContent = 'Ocupado'; Aire.rafaga(18, ['sol'], ...centro(cas), .7); Aire.guia.animo('feliz'); vibra(30);
  Sonido.acierto(2); sub('Conseguido. Aquel día no hubo tanta suerte.'); await espera(900);
}

// 4. Lo único que no le da alergia
async function alergia() {
  Aire.guia.ve(.86, .27, .6); Aire.guia.luz(.8); const ella = pon(el('div', 'elena', SVG(130, 208, girasola())), 50, 90), cara_ = (a, b) => { ella.innerHTML = SVG(130, 208, girasola(a, b)); }, C_ = [];
  const teo = await new Promise(ok => [['polen', polen, 21, 36], ['gato', gato, 78, 38], ['Teo', () => SVG(130, 208, vangogh('feliz', 'abre')), 50, 45], ['polvo', pelusa, 20, 59], ['marisco', gamba, 80, 61]].forEach(([t, d, x, y], i) => {
    const b = pon(el('button', 'cosa', `<div>${d()}<b>${t}</b></div>`), x, y); b.style.setProperty('--d', .1 + i * .11 + 's'); b.style.setProperty('--p', 2.1 + i * .37 + 's'); C_.push(b);
    b.onclick = () => {
      if (t === 'Teo') return ok(b); const a = Math.atan2(y - 78, (x - 50) * .6) + .15; b.style.setProperty('--lx', Math.cos(a) * 130 + 'vw'); b.style.setProperty('--ly', Math.sin(a) * 90 + 'vh'); b.classList.add('lejos');
      cara_('chis', 'tripa'); Sonido.chis(); ella.classList.remove('achis'); void ella.offsetWidth; ella.classList.add('achis'); const o = pon(el('div', 'onoma', '¡Achís!'), 50, 62); setTimeout(() => o.remove(), 1000); setTimeout(() => { if (!ella.dataset.fin) cara_(); }, 900);
      esc.classList.remove('sacude'); void esc.offsetWidth; esc.classList.add('sacude'); Aire.sopla(1.5); Aire.rafaga(34, ['hoja', 'hoja', 'blanco', 'mor'], S.w * .5, S.h * .72, 1.7); Aire.guia.animo('susto'); Aire.guia.empuja(520, -420); setTimeout(() => Aire.guia.animo('normal'), 1300); vibra([10, 30, 90]);
    };
  }));
  C_.forEach(b => { b.onclick = null; if (b !== teo && !b.classList.contains('lejos')) { b.style.setProperty('--lx', (parseFloat(b.style.left) - 50) * 3 + 'vw'); b.style.setProperty('--ly', '-30vh'); b.classList.add('lejos'); } });
  Sonido.acierto(3); ella.dataset.fin = 1; cara_('feliz', 'arriba'); ella.style.left = '65%'; const w = ella.offsetWidth; teo.style.width = w + 'px'; teo.classList.add('conmigo'); teo.style.left = '34%'; teo.style.top = 90 - (w * 1.6 - 21) / 2 / S.h * 100 + '%'; Aire.guia.ve(.5, .42, .8, 'feliz'); Aire.rafaga(30, ['rosa', 'mor', 'sol'], S.w / 2, S.h * .68, 1); sub('Menos mal. Ya tenía miedo de salir en las pruebas.'); await espera(900);
}

// 5. Elija lo que elija, dudamos de su cara
async function elige() {
  Aire.guia.ve(.84, .4, .62); Aire.guia.luz(.2); const s = pon(el('div', 'senal', `<div class="poste">${poste()}</div>`), 50, 51); s.style.left = ''; const dudas = ['¿Seguro? Has puesto cara.', 'Se te nota que no.', 'Dilo. Sabes que quieres decirlo.']; let n = 0; const T_ = [];
  await new Promise(ok => { [['Playa', 1, 22, 5], ['Montaña', 0, 0, 28], ['Sofá', 1, 22, 51]].forEach(([t, der, x, y], i) => {
    const b = el('button', 'tabla', `${tabla(der)}<span>${t}</span>`); b.style.cssText = `left:${x}%;top:${y}%;--d:${.2 + i * .16}s;--ox:${der ? '12%' : '88%'};--g0:${der ? -30 : 30}deg;--gf:${der ? 84 : -84}deg`; s.append(b); T_.push(b);
    b.onclick = async () => {
      if (n >= 3) return; b.classList.add('cae'); Sonido.madera(); sub(dudas[n++]); vibra([20, 40, 20]); Aire.rafaga(9, ['rosa', 'blanco'], ...centro(b), .6); if (n < 3) return;
      T_.forEach(q => q.classList.add('cae')); await espera(1500); const y_ = el('button', 'tabla suya', `${tabla(1)}<span>Me da igual, elige tú</span>`); y_.style.top = '20%'; s.append(y_); setTimeout(() => { vibra(30); Sonido.madera(); Aire.rafaga(18, ['rosa', 'blanco', 'sol'], S.w / 2, S.h * .6, .9); Aire.guia.ve(.5, .47, .75, 'feliz'); }, 420); y_.onclick = () => { y_.onclick = null; ok(); };
    };
  }); });
  Sonido.acierto(4); sub('Menos mal, porque ya he elegido.'); Aire.sopla(1); Aire.lluvia(60, ['rosa', 'blanco', 'mor']); await espera(700);
}

// ───── La última capa no se rasga: se rasca
async function rasca() {
  await Escenario.carga('vejer'); Object.assign(S, { a: 'vejer', b: null, hielo: 1 }); Escenario.limpiaRasca(); Aire.ambiente('hielo'); esc.classList.add('claro'); const d = $('#dedo'), rot = $('#rotulo'); letras(rot, 'Las otras se rasgaban.\nEsta se rasca.'); rot.insertAdjacentHTML('beforeend', '<small>Por una vez, tienes permiso.</small>'); d.hidden = false; d.setAttribute('aria-label', 'Rasca la escarcha'); Aire.guia.luz(.5); Aire.guia.frota();
  await new Promise(ok => {
    let u = null, toca = false, mira = 0, listo = false; const fin = () => { if (!listo) { listo = true; ok(); } };
    const da = e => { const [x, y] = donde(e); if (!toca) { toca = true; Aire.guia.oculta(); Aire.guia.ve(1.3, .1); vuelan(rot); setTimeout(() => { rot.textContent = ''; }, 900); } if (u) Sonido.roce('hielo', Math.min(.45, .06 + Math.hypot(x - u[0], y - u[1]) * 7)); Escenario.frota(u ? u[0] : x, u ? u[1] : y, x, y, .2); if (Math.random() < .5) Aire.rafaga(1, ['hielo'], x * S.w, y * S.h, .6); if (++mira % 9 === 0) { vibra(4); if (Escenario.rascado() > .46) fin(); } u = [x, y]; };
    d.onpointerdown = e => { try { d.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } u = null; da(e); }; d.onpointermove = e => { if (u) da(e); }; d.onpointerup = d.onpointercancel = () => { u = null; if (Escenario.rascado() > .4) fin(); }; d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vuelan(rot); fin(); } };
  });
  d.hidden = true; d.onpointerdown = d.onpointermove = d.onpointerup = d.onpointercancel = d.onkeydown = null; rot.textContent = ''; esc.classList.remove('claro'); vibra([20, 50, 60]); Aire.sopla(1.2); Aire.rafaga(40, ['hielo', 'mor', 'sol'], S.w / 2, S.h / 2, 1.8);
  await new Promise(ok => { const baja = (_, t, dt) => { S.hielo = Math.max(0, S.hielo - dt / 1.5); if (S.hielo <= 0) { Escenario.alPintar.delete(baja); ok(); } }; Escenario.alPintar.add(baja); });
}

// ───── Vejer
function final() {
  Object.assign(S, { a: 'vejer', b: null, hielo: 0 }); esc.classList.remove('claro'); esc.classList.add('final'); Aire.ambiente('vejer'); Aire.guia.luz(.9); Aire.guia.ve(.17, .43, .78, 'feliz'); setTimeout(() => Aire.medusas(24), 900); $('#cabecera').hidden = true; tab.className = ''; tab.innerHTML = '';
  const m = el('div', 'molino', aspas()), dos = el('div', 'dos', deEspaldas()); tab.append(m, dos);
  const coloca = () => { const e = S.e, r = 372 * e, [x, y] = Escenario.aPantalla(845, 1180), a = 430 * e, [u, w] = Escenario.aPantalla(395, 1950); m.style.cssText = `width:${r}px;left:${x - r / 2}px;top:${y - r / 2}px`; dos.style.cssText = `width:${a}px;left:${u - a / 2}px;top:${w - a * .92}px`; }; coloca(); addEventListener('resize', () => { coloca(); tiras(); });
  const fin = $('#fin'); fin.hidden = false; letras($('#destino'), 'Vejer\nde la Frontera'); Sonido.final(); fin.onscroll = () => { const v = Math.min(.95, Math.max(0, fin.scrollTop / S.h - .12) * 1.5); esc.style.setProperty('--velo', v); $('#aire').style.opacity = 1 - v * .72; $('#guia').style.opacity = Math.max(0, 1 - v * 1.4); };
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0); const n = Math.round((SALIDA - hoy) / 864e5), num = ['', 'un día', 'dos días', 'tres días', 'cuatro días', 'cinco días', 'seis días', 'siete días', 'ocho días', 'nueve días', 'diez días']; $('#cuenta').innerHTML = '<span>Del primer día al primer beso tardamos casi nueve meses.</span> <span>' + (n > 0 ? `Esta vez solo hay que esperar ${num[n] || n + ' días'}.` : 'Esta vez ya no hay que esperar.') + '</span>';
  const ojo = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('ve')), { root: fin, threshold: .7 });
  function tiras() { const T_ = $('#tiras'), W = Math.min(380, S.w - 48) - 5, H = 103; if (!T_.children.length) T_.innerHTML = PISTAS.map(() => '<li><svg viewBox="-60 -50 120 100" preserveAspectRatio="none" aria-hidden="true"><path d="M-46 8C-50 -30 -8 -44 22 -37C54 -28 53 16 21 32C-10 45 -52 30 -45 -6C-40 -27 -20 -38 8 -41"/><path d="M-46 8C-50 -30 -8 -44 22 -37C54 -28 53 16 21 32C-10 45 -52 30 -45 -6C-40 -27 -20 -38 8 -41"/></svg></li>').join(''); PISTAS.forEach(([k, x, y, w, an, al = 2160], i) => { const li = T_.children[i], s = Math.max(92 / w, W / an), ox = Math.min(0, Math.max(W - an * s, W / 2 - x * s)), oy = Math.min(0, Math.max(H - al * s, H * .52 - y * s)), r = w * s * .74; li.style.backgroundImage = `url(img/${k}.webp)`; li.style.backgroundSize = `${an * s}px auto`; li.style.backgroundPosition = `${ox}px ${oy}px`; li.firstChild.style.cssText = `width:${r * 2}px;height:${Math.min(r * 1.35, 94)}px;left:${x * s + ox - r}px;top:${y * s + oy - Math.min(r * 1.35, 94) / 2}px`; ojo.observe(li); }); }
  tiras(); $('#otra').onclick = () => { memoria.paso = 0; location.reload(); };
}

(async () => {
  Escenario.arranca(); let i = Math.min(7, memoria.paso);
  try {
    const letra = letraLista();
    if (!i) { const papel = Escenario.carga('papel').catch(() => {}); await Escenario.carga('pradera'); S.a = 'pradera'; await letra; await papel; await portada(); Escenario.carga('noche').catch(() => {}); await desenvuelve('La de fuera va de regalo.\nBaja el dedo y rásgala.', 'noche'); Escenario.olvida('pradera'); i = 1; }
    else { const f = i < 6 ? CAPAS[i - 1].fondo : 'vejer'; await Escenario.carga(f); S.a = f; S.hielo = i === 6 ? 1 : 0; Aire.ambiente(i === 6 ? 'hielo' : f); await letra; }
    for (; i <= 5; i++) { memoria.paso = i; await capa(i - 1); }
    if (i === 6) { memoria.paso = 6; await rasca(); }
    memoria.paso = 7; final();
  } catch (e) { console.error(e); sub('Se ha cortado la conexión. Toca para seguir.'); esc.onclick = () => location.reload(); }
})();
