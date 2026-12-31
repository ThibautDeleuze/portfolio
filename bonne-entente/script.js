const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const doux = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const part = (p, a, b) => doux(borne((p - a) / (b - a)));

/* ---------- textes découpés ---------- */
function decouper(el, parLettre) {
  const m = parLettre ? [...el.textContent] : el.textContent.trim().split(/ +/);
  el.textContent = '';
  return m.map((t, i) => { const s = document.createElement('span'); s.textContent = t === ' ' ? '\u00a0' : t; el.append(s); if (!parLettre && i < m.length - 1) el.append(' '); return s; });
}
const textes = $$('.mots').map(el => ({ el, mots: decouper(el) }));
const phrase = decouper($('#phrase'));
const etires = $$('.etire').map(el => ({ el, l: decouper(el, true) }));

/* ---------- toiles ---------- */
function toile(id) {
  const el = $(id), c = el.getContext('2d'), t = { el, c, W: 0, H: 0 };
  t.taille = () => { const d = Math.min(devicePixelRatio || 1, 2), W = el.clientWidth, H = el.clientHeight; if (W !== t.W || H !== t.H || d !== t.d) { Object.assign(t, { W, H, d }); el.width = W * d; el.height = H * d; } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); };
  t.visible = () => { const r = el.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50; };
  return t;
}
const tHero = toile('#cHero'), tFil = toile('#cFil'), tIdee = toile('#cIdee'), tTable = toile('#cTable'), tFin = toile('#cFin');
let y = scrollY, vit = 0;                              // position lissée, vitesse
const haut = el => el.getBoundingClientRect().top + scrollY - y;
const avance = (el, t) => borne(-haut(el) / (el.offsetHeight - t.H));

/* ---------- 1. le doigt et le curseur se touchent, l'étincelle remplit l'écran ---------- */
const sHero = $('.hero'), heroTxt = $('.hero-txt'), QUART = Math.PI / 2;
function ouverture() {
  if (!tHero.visible()) return;
  tHero.taille(); const { c, W, H } = tHero, mob = W < 760, p = calme.matches ? 0 : avance(sHero, tHero);
  const j = part(p, .06, .46), choc = borne((p - .46) / .1), z = borne((p - .48) / .42);
  const s = mix(mob ? W / 880 : Math.min(W / 1900, H / 1050), mob ? W / 900 : Math.min(W / 1500, H / 900), j), X = W / 2, Y = H * mix(mob ? .72 : .56, .5, j);
  const ec = mix(mob ? W * -.02 : W * .235, -1, j) + Math.sin(choc * Math.PI) * W * .05, dec = mix(mob ? H * .1 : H * .14, 0, j), onde = Math.sin(p * 30) * H * .02 * (1 - j);
  const base = { ouvre: mix(.1, .9, choc), crin: p * 5, ry: Math.sin(p * 12) * .5, bras: 2200, decal: p * 1500 };
  if (z > 0) { [[C.acide, 0], [C.rouge, .12], [C.blanc, .24]].forEach(([f, d]) => { const k = borne((z - d) / .5); if (k > 0) { c.save(); c.translate(X, Y); c.rotate(k * .9); etoile(c, 0, 0, Math.hypot(W, H) * .75 * k * k, f); c.restore(); } }); }
  parLeBout(c, X - ec, Y - dec + onde, s, QUART + (1 - j) * -.3, PAL.rose, { ...base, index: 1 - choc * .5, vague: p * 22, rx: 1, face: -QUART + (1 - j) * .3 });
  parLeBout(c, X + ec, Y + dec - onde, s, -QUART + (1 - j) * -.3, PAL.bleu, { ...base, rx: -1, face: QUART + (1 - j) * .3 });
  if (z > .4) { const k = (z - .4) / .6; c.save(); c.translate(X, Y); c.rotate(k * 1.2); etoile(c, 0, 0, Math.hypot(W, H) * 2.2 * k * k, C.encre); c.restore(); }
  const f = part(p, .01, .2); heroTxt.style.transform = `translateY(${-f * H * .85}px) scale(${1 - f * .15})`;
  heroTxt.style.visibility = f > .99 ? 'hidden' : '';
}

/* ---------- 2. la main rebondit de bloc en bloc ---------- */
const sFil = $('.constat'), rang = $('.heures'), heures = $$('.heures li');
const SAUTS = [[0, .14], [.32, .47], [.65, .8]];         // départ et arrivée de chaque saut
function journee() {
  if (!tFil.visible()) return;
  tFil.taille(); const { c, W, H } = tFil;
  let p = avance(sFil, tFil); if (calme.matches) p = [.25, .58, 1][Math.min(2, Math.floor(p * 3))];
  const s = Math.min(H * .32 / 540, W / 800), pas = heures[1].offsetLeft - heures[0].offsetLeft;
  const pied = i => ({ x: i < 0 ? heures[0].offsetLeft + heures[0].offsetWidth / 2 - pas * .8 : heures[i].offsetLeft + heures[i].offsetWidth / 2, y: i < 0 ? H * .1 : rang.offsetTop + heures[i].offsetTop });
  let n = 0; SAUTS.forEach((e, i) => { if (p >= e[0]) n = i; });
  const t = borne((p - SAUTS[n][0]) / (SAUTS[n][1] - SAUTS[n][0])), a = pied(n - 1), b = pied(n), sol = t >= 1;
  const d = sol ? (p - SAUTS[n][1]) / .15 : 0;            // temps écoulé depuis l'atterrissage
  const x = mix(a.x, b.x, t), arc = 4 * t * (1 - t) * H * [0, .085, .02][n];
  const reb = sol ? Math.abs(Math.sin(Math.min(d, 1) * Math.PI * 2)) * H * .06 * Math.pow(1 - Math.min(d, 1), 1.4) : 0;
  const ecr = sol && !calme.matches ? .3 * Math.exp(-d * 5) * Math.pow(Math.cos(Math.min(d, 1) * Math.PI * 2), 2) : -.1 * Math.sin(t * Math.PI) * (calme.matches ? 0 : 1);
  const cam = rang.scrollWidth > W ? borne(x - W / 2, 0, rang.scrollWidth - W) : 0;
  rang.style.transform = `translateX(${-cam}px)`;
  heures.forEach((li, i) => { li.classList.toggle('touche', p >= SAUTS[i][1]); li.style.transform = i === n && sol ? `translateY(${Math.max(0, ecr) * 70}px)` : ''; });
  c.save(); c.translate(x - cam, mix(a.y, b.y, t) - arc - reb + (sol ? Math.max(0, ecr) * 70 : 0)); c.rotate(Math.sin(t * Math.PI * 2) * .22); c.scale(1 + ecr, 1 - ecr);
  perso(c, 0, -235 * s, s, 0, PAL.rose, { ouvre: sol ? .06 + Math.max(0, ecr) : .15 + .75 * Math.sin(t * Math.PI), crin: p * 5, vague: p * 26, ecart: sol ? Math.max(0, ecr) * 3 : -.35 * Math.sin(t * Math.PI), plie: Math.max(0, ecr), rx: n < 2 || !sol ? .9 : 0, ry: sol ? .1 : mix(-1, 1, t) });
  c.restore();
}

/* ---------- 3. deux longs corps qui se rejoignent ---------- */
const sIdee = $('.idee-pin');
function rencontre() {
  if (!tIdee.visible()) return;
  tIdee.taille(); const { c, W, H } = tIdee, mob = W < 760, p = calme.matches ? 1 : avance(sIdee, tIdee);
  const q = part(p, 0, .8), s = mob ? W / 1050 : Math.min(.7, H / 1250, W / 1700), A = H * (mob ? .1 : .16) * mix(1, .45, q), lam = mob ? 70 : 165, base = H * .7;
  const bout = borne((p - .78) / .2);
  if (bout > 0) { c.save(); c.translate(W / 2, base); c.rotate(p * 5); etoile(c, 0, 0, H * .34 * doux(bout), C.acide); c.rotate(.78); etoile(c, 0, 0, H * .2 * doux(bout), C.blanc); c.restore(); }
  for (const [sens, pal] of [[1, PAL.rose], [-1, PAL.bleu]]) {
    const o = { index: mix(.15, 1, q), ouvre: .1 + .8 * Math.pow(Math.sin(p * 8), 2), crin: p * 5, vague: p * 26, rx: sens, ry: Math.sin(p * 9) * .5, face: -sens * QUART }, [bx, by] = boutDe(pal, o);
    const pointe = mix(-.02 * W, W / 2 + 1, q), poignet = pointe + (by - 229) * s, pts = [];   // la pointe avance, le corps suit
    const f = x => base + A * Math.sin(x / lam - p * 10 + (sens < 0 ? 2.1 : 0)) * borne((poignet - x) / 220) + Math.sin(p * 11) * 22 * (1 - q);
    for (let x = -260; x <= poignet + 40; x += 3) pts.push({ x: sens > 0 ? x : W - x, y: f(x) + -sens * bx * s, u: 0 });
    if (pts.length > 4) { const e = espacer(pts, 8); bras(c, e, () => 131 * s, pal, s, mob ? 5 : 7); }
    parLeBout(c, sens > 0 ? pointe : W - pointe, f(pointe), s, sens * QUART, pal, o);
  }
  phrase.forEach((m, i) => { const t = calme.matches ? 1 : part(p, i * .07, .22 + i * .07); m.style.transform = `translateY(${(1 - t) * H * .6}px) rotate(${(1 - t) * (i % 2 ? 40 : -40)}deg) scaleY(${mix(2.4, 1, t)})`; m.style.opacity = borne(t * 4); });
}

/* ---------- 4. la table ---------- */
const sTable = $('.methode'), pans = $$('.pan');
const gens = [ { x: 0, g: 1, p: PAL.rouge, h: 335 }, { x: 285, g: 1, p: PAL.cyan, h: 205 }, { x: 580, g: 2, p: PAL.orange, h: 350 }, { x: 850, g: 2, p: PAL.bleu, h: 205 }, { x: 1125, g: 3, p: PAL.nuit, h: 205 }, { x: 1410, g: 3, p: PAL.rose, h: 340 } ];
function plan(i, W, H) {
  const mob = W < 760;
  if (!i) return { x: W / 2, y: H * .84, s: mob ? W / 760 : Math.min(W / 1800, H * .56 / 540), cx: mob ? 740 : 700 };
  const cx = [0, 150, 715, 1268][i], yy = H * (mob ? .88 : .78);
  return { x: W * (mob ? .5 : .7), y: yy, s: Math.min((mob ? H * .5 : yy - 78) / 640, (mob ? W * .98 : W * .56) / 640, 1.4), cx };
}
function bulle(c, x, yy, t, txt, f, enc, q = 0) {   // q : décalage de la pointe
  if (t < .02) return; c.save(); c.translate(x, yy); c.scale(t, t); c.rotate((1 - t) * .5); c.font = '28px "Dela Gothic One",sans-serif'; const w = c.measureText(txt).width + 54;
  c.fillStyle = f; c.beginPath(); c.moveTo(-w / 2, -66); c.lineTo(w / 2 - 8, -74); c.lineTo(w / 2 + 6, -8); c.lineTo(24 + q, -4); c.lineTo(4 + q, 30); c.lineTo(-14 + q, -2); c.lineTo(-w / 2 + 8, 2); c.closePath(); c.fill();
  c.fillStyle = enc; c.textAlign = 'center'; c.fillText(txt, 0, -26); c.restore();
}
function carton(c, x, t, txt, f, enc) { c.save(); c.translate(x, 190 - t * 90); c.rotate((1 - t) * .4); poly(c, [[-94, 34], [-80, -48], [84, -52], [96, 30]], f); c.fillStyle = enc; c.font = '30px "Dela Gothic One",sans-serif'; c.textAlign = 'center'; c.fillText(txt, 0, 4); c.restore(); }
function table() {
  if (!tTable.visible()) return;
  tTable.taille(); const { c, W, H } = tTable, brut = avance(sTable, tTable), p = brut * 3.75;
  const i = Math.min(3, Math.floor(p)), f = i === 3 ? 0 : borne((p - i - .5) / .5), q = i + (calme.matches ? Math.round(f) : doux(f));
  const entree = calme.matches ? 1 : borne(1.15 - haut(sTable) / H);
  const a = plan(i, W, H), b = plan(Math.min(3, i + 1), W, H), k = n => mix(a[n], b[n], q - i), bat = calme.matches ? 0 : brut;
  c.save(); c.translate(k('x'), k('y')); c.scale(k('s'), k('s')); c.translate(-k('cx'), 0);
  const poids = g => Math.max(q < 1 ? (g === 1 ? 1 : 1 - q) : 0, borne(1 - Math.abs(q - g)));
  const pos = gens.map((e, n) => {
    const w = poids(e.g), actif = q < .5 ? 0 : w, lev = doux(borne(entree * 2 - .55 - n * .1)) * w, face = n % 2 ? -1 : 1, ph = bat * 26 + n * 1.9;
    return { e, n, w, actif, face, ph, x: e.x + Math.sin(ph) * 20 + face * actif * 8, y: mix(330, -e.h - Math.cos(ph * 1.3) * 22 - actif * 16, lev) };
  });
  pos.forEach(({ e, n, x, y, ph, face, actif, w }) => {
    if (w <= 0) return;
    const src = []; for (let t = 0; t <= 1.0001; t += .02) src.push({ u: 0, x: mix(e.x, x, t) + Math.sin(t * Math.PI * 2 + ph) * 26 * Math.sin(t * Math.PI), y: mix(420, y + 92, t) });
    const pts = espacer(src, 8); bras(c, pts, i => mix(140, 58, borne(i / pts.length * 1.3)), e.p, .43 + actif * .05, 6);
    perso(c, x, y, .43 + actif * .05, e.p.f === 'fleche' ? -.3 + Math.sin(bat * 26) * .06 : Math.sin(ph) * .13 + face * actif * .06, e.p, { ouvre: .08 + (.25 + .65 * actif) * Math.pow(Math.sin(ph * .9), 2), crin: ph * .2, vague: ph * 1.6, ecart: Math.sin(ph * .8) * .5, miroir: n === 5, rx: (n === 5 ? -1 : 1) * (actif > .5 ? face : Math.sin(ph * .7)), ry: Math.cos(ph) * .5 });
  });
  // nappe à dents
  c.fillStyle = C.rouge; c.fillRect(-5000, 45, 12000, 5000);
  const dx = (bat * 900) % 80; for (let x = -3200; x < 5200; x += 80) poly(c, [[x + dx, 46], [x + dx + 40, 0], [x + dx + 80, 46]], C.rouge);
  const t1 = q > .5 ? poids(1) : 0, t2 = poids(2) * (q > 1 ? 1 : 0), t3 = poids(3) * (q > 1 ? 1 : 0), B = (n, d) => [pos[n].x + d, pos[n].y - (gens[n].p.f === 'fleche' ? 216 : 172)];
  bulle(c, ...B(0, 20), doux(t1), 'But. Limite.', C.blanc, C.encre); bulle(c, ...B(1, 20), doux(t1), 'Et si je doute ?', C.outremer, C.blanc, -76);
  if (t2 > 0) { carton(c, 580, doux(t2), 'Décide', C.acide, C.encre); carton(c, 850, doux(t2), 'Prépare', C.outremer, C.blanc); }
  bulle(c, ...B(4, -56), doux(t3), 'Ligne 4 ?', C.outremer, C.blanc); bulle(c, ...B(5, 0), doux(t3), 'Bien vu !', C.blanc, C.encre);
  c.restore();
  const actif = Math.round(q); pans.forEach(e => { const d = +e.dataset.p - q; e.style.transform = calme.matches ? '' : `translateY(${d * H * .55}px) rotate(${d * -5}deg)`; e.style.opacity = +e.dataset.p === actif ? borne(1.7 - Math.abs(d) * 3.4) : 0; });
}

/* ---------- 5. le duo final ---------- */
function finale() {
  if (!tFin.visible()) return;
  tFin.taille(); const { c, W, H } = tFin, p = calme.matches ? 1 : borne((innerHeight - haut(tFin.el)) / (H * 1.25));
  const e = doux(p), k = Math.min(W / 1050, H / 760) * (W < 760 ? 1.05 : 1), yy = mix(H * 1.5, H * .52, e), bat = Math.sin(p * 13);
  c.save(); c.translate(W / 2, H * .5); c.rotate(p * 2.4); etoile(c, 0, 0, H * .95 * e, C.acide); c.rotate(.78); etoile(c, 0, 0, H * .62 * e, C.lilas); c.restore();
  perso(c, W / 2 - 205 * k, yy, k, .1 + bat * .13, PAL.rose, { ouvre: Math.pow(Math.sin(p * 7.6), 2), crin: p * 5, vague: p * 24, ecart: bat * .5, rx: .9, ry: -.3, bras: 900 });
  perso(c, W / 2 + 225 * k, yy + 10 * k, k, -.2 - bat * .13, PAL.bleu, { ouvre: Math.pow(Math.cos(p * 7.6), 2), crin: p * 3, rx: -.9, ry: -.3, bras: 900 });
}

/* ---------- le reste de la page suit aussi ---------- */
const nav = $$('.pill a'), cibles = nav.map(a => $(a.hash));
const glisses = $$('[data-gl]'), dents = $$('.dents'), pile = $('.pile'), sOffres = $('.offres');
function page() {
  const H = innerHeight, cm = calme.matches;
  textes.forEach(({ el, mots }) => { const t = borne((H * .85 - haut(el)) / (el.offsetHeight + H * .3)); mots.forEach((m, i) => { const l = cm ? 1 : borne(t * (mots.length + 4) - i, 0, 4) / 4; m.style.opacity = mix(.22, 1, l); m.style.transform = `translateY(${(1 - l) * .35}em) rotate(${(1 - l) * (i % 2 ? 6 : -6)}deg)`; }); });
  etires.forEach(({ el, l }) => { const r = haut(el), b = el.closest('footer') ? (r - H * .5) / H * 5 : y / H * 6; l.forEach((s, i) => s.style.transform = cm ? '' : `scaleY(${1 + .16 * Math.sin(b + i * .9) + borne(Math.abs(vit) / 160, 0, .5) * Math.abs(Math.sin(i * 1.7))})`); });
  glisses.forEach(e => { const t = cm ? 0 : 1 - doux(borne((H * 1.02 - haut(e.parentElement)) / (H * .62))), d = +e.dataset.gl; e.style.transform = `translateX(${t * d * innerWidth * .5}px) rotate(${t * d * 14}deg)`; });
  dents.forEach((e, i) => e.style.setProperty('--dx', cm ? '0px' : (i % 2 ? -1 : 1) * haut(e) * .35 + 'px'));
  const o = cm ? 1 : borne((H - haut(pile)) / (H * .9)); pile.style.setProperty('--ev', mix(innerWidth < 760 ? 1.3 : 3.4, 1, doux(o))); pile.style.setProperty('--tr', cm ? '0deg' : (haut(pile) / H - .15) * (innerWidth < 760 ? 6 : 16) + 'deg');
  let n = 0; cibles.forEach((e, i) => { if (e.getBoundingClientRect().top < H * .45) n = i; });
  nav.forEach((a, i) => { a.classList.toggle('on', i === n); i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
}
function dessiner() { ouverture(); journee(); rencontre(); table(); finale(); page(); }

/* boucle : la page rattrape le doigt avec un peu d'élan, puis s'arrête */
let tourne = false;
function boucle() {
  const d = scrollY - y; vit = mix(vit, d, .3);
  if (calme.matches || Math.abs(d) > innerHeight * 3) y = scrollY; else y += d * .16;
  const fini = Math.abs(scrollY - y) < .3 && Math.abs(vit) < .3; if (fini) { y = scrollY; vit = 0; }
  dessiner(); if (fini) tourne = false; else requestAnimationFrame(boucle);
}
const demander = () => { if (!tourne) { tourne = true; requestAnimationFrame(boucle); } };
addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander); addEventListener('load', demander);
calme.addEventListener('change', demander); document.fonts?.ready.then(demander);

/* ---------- l'essai ---------- */
const N = '\u00a0';
const phrases = [
  ['Fais-moi un point sur le client.', `Tout ce que je trouve sur ce client, depuis toujours. En douze pages, pour ne rien oublier.`, `Je vois ce client à 14${N}h. Résume en cinq lignes ce qui a changé depuis mars. S’il manque une date, dis-le.`],
  ['Améliore ce mail.', `Plus long, plus poli, avec trois adjectifs de plus. Et sans doute un «${N}j’espère que vous allez bien${N}».`, `Ce mail doit obtenir une réponse avant vendredi. Raccourcis-le de moitié, garde mon ton, ne touche pas aux chiffres.`],
  ['Occupe-toi des factures.', `Je peux donc les trier, les relancer, peut-être les payer. Personne ne m’a dit où m’arrêter.`, `Classe les factures reçues cette semaine et signale celles en retard. Ne paie rien${N}: Samira valide chaque jeudi.`]
];
const choix = $('.choix');
phrases.forEach(([q], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `«${N}${q}${N}»`; b.onclick = () => choisir(i); choix.append(b); });
function choisir(i) { $$('button', choix).forEach((b, j) => b.setAttribute('aria-pressed', i === j)); $('#compris').textContent = phrases[i][1]; $('#mieux').textContent = phrases[i][2]; }
choisir(0);

/* ---------- les offres ---------- */
const cartes = $$('.pile article'), boutons = $$('.liste button');
boutons.forEach((b, i) => b.onclick = () => { boutons.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); cartes.forEach((e, j) => e.style.setProperty('--k', (j - i + 3) % 3)); });
$('#cta').onclick = e => { $('#fictif').hidden = false; e.currentTarget.setAttribute('aria-expanded', 'true'); };
demander();
