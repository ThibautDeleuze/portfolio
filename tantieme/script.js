const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const doux = t => t * t * (3 - 2 * t), part = (p, a, b) => doux(borne((p - a) / (b - a)));
const euros = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '\u00a0€';
const ENCRE = '#1d1220', BLANC = '#ffffff', PECHE = '#ffd9c7';

/* ---------- toile à la bonne densité ---------- */
function toile(id) {
  const el = $(id), c = el.getContext('2d'), t = { el, c, W: 0, H: 0 };
  t.pret = () => { const d = Math.min(devicePixelRatio || 1, 2), W = el.clientWidth, H = el.clientHeight, neuf = W !== t.W || H !== t.H || d !== t.d; if (neuf) { Object.assign(t, { W, H, d }); el.width = W * d; el.height = H * d; } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); return neuf; };
  t.visible = () => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  return t;
}
let y = scrollY;                                         // position lissée
const haut = el => el.getBoundingClientRect().top + scrollY - y;
const avance = (el, h) => borne(-haut(el) / Math.max(1, el.offsetHeight - h));

/* ---------- 1. 420 points : la prime, les salariés, les choix ---------- */
const N = 420, GROUPES = [['Plan d’épargne', 231, BLANC], ['Épargne retraite', 105, ENCRE], ['Versé tout de suite', 84, PECHE]];
const tA = toile('#points'), sPartage = $('.partage'), leg = $$('.legendes li');
const alea = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
let lieux = null;
function placer(W, H) {
  const mob = W < 700, marge = mob ? 20 : 44, top = mob ? 150 : Math.min(190, H * .27), zone = H - top - marge, A = [], B = [], D = [];
  const R = Math.min(W * .46, H * .46), cy = mob ? 105 + R : H * .58;
  for (let i = 0; i < N; i++) { const r = R * Math.sqrt((i + .5) / N), a = i * 2.399963; A.push([W / 2 + Math.cos(a) * r, cy + Math.sin(a) * r, R * .033]); }
  const col = mob ? 10 : 20, lig = 140 / col, pas = Math.min((W - marge * 2) / col, zone / lig), rb = pas * .15;
  for (let i = 0; i < N; i++) { const g = Math.floor(i / 3), k = i % 3, a = k * 2.0944 - Math.PI / 2; B.push([W / 2 + (g % col - (col - 1) / 2) * pas + Math.cos(a) * pas * .19, top + zone / 2 + (Math.floor(g / col) - (lig - 1) / 2) * pas + Math.sin(a) * pas * .19, rb]); }
  const par = mob ? 7 : 14, bas = H - marge - (mob ? 62 : 68), haute = Math.ceil(231 / par), e = Math.min((W - marge * 2) / (par * 3 + 3), (bas - top) / haute), larg = e * (par * 3 + 3), x0 = (W - larg) / 2 + e / 2, titres = [];
  let n = 0; GROUPES.forEach(([nom, nb, f], g) => { const gx = x0 + g * (par + 1.5) * e; titres.push({ x: gx - e / 2, y: bas + 14, w: par * e, nom, nb, f }); for (let k = 0; k < nb; k++, n++) D.push([gx + (k % par) * e, bas - e / 2 - Math.floor(k / par) * e, e * .37, f]); });
  // chaque point rejoint une destination au hasard, pour que les salariés se mélangent
  const ordre = D.map((d, i) => [alea(i + 900), d]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  lieux = { cy, A, B, D: ordre, titres, mob };
}
const teinte = (a, b, t) => { const h = (s, i) => parseInt(s.slice(i, i + 2), 16); return `rgb(${[1, 3, 5].map(i => Math.round(mix(h(a, i), h(b, i), t)))})`; };
function partager() {
  if (!tA.visible()) return;
  if (tA.pret() || !lieux) placer(tA.W, tA.H);
  const { c, H } = tA, p = calme.matches ? 1 : avance(sPartage, H), u = borne((p - .1) / .34), v = borne((p - .54) / .34), tour = calme.matches ? 0 : p * 1.6;
  const { A, B, D, titres, mob, cy } = lieux, cx = tA.W / 2;
  for (let i = 0; i < N; i++) {
    const r = alea(i) * .45, a = doux(borne((u - r) / .55)), b = doux(borne((v - r) / .55));
    const dx = A[i][0] - cx, dy = A[i][1] - cy, k = Math.cos(tour), s = Math.sin(tour);
    let X = mix(cx + dx * k - dy * s, B[i][0], a), Y = mix(cy + dx * s + dy * k, B[i][1], a) - Math.sin(a * Math.PI) * 26, R = mix(A[i][2], B[i][2], a);
    if (b > 0) { X = mix(X, D[i][0], b); Y = mix(Y, D[i][1], b) - Math.sin(b * Math.PI) * 40; R = mix(R, D[i][2], b); }
    c.beginPath(); c.arc(X, Y, Math.max(.5, R), 0, 7); c.fillStyle = b > 0 ? teinte(ENCRE, D[i][3], b) : ENCRE; c.fill();
  }
  const o = part(p, .82, .94); if (o > 0) { c.globalAlpha = o; c.fillStyle = ENCRE; c.textBaseline = 'top'; titres.forEach(t => { c.font = `500 ${mob ? 19 : 26}px "Host Grotesk",sans-serif`; c.fillText(euros(t.nb * 1000), t.x, t.y); c.font = `400 ${mob ? 13 : 17}px "Host Grotesk",sans-serif`; const mots = mob ? { 'Versé tout de suite': 'Versé' }[t.nom] || t.nom : t.nom; c.fillText(mots, t.x, t.y + (mob ? 24 : 32), t.w); }); c.globalAlpha = 1; }
  const etat = [1 - part(p, .13, .2), part(p, .22, .3) * (1 - part(p, .55, .62)), part(p, .64, .72)];
  leg.forEach((l, i) => { const e = etat[i], sens = i === 0 || (i === 1 && p > .45) ? -1 : 1; l.style.opacity = e; l.style.transform = `translateY(${(1 - e) * 26 * sens}px)`; });
}

/* ---------- 2. les papiers se rangent ---------- */
const sDes = $('.desordre'), table = $('.table');
const papiers = [['grille', 'Primes_v7_final.xlsx', 6, -.37, -.2, -9], ['', 'RE: RE: présence mars', 4, .36, -.17, 7], ['', 'Accord signé (scan).pdf', 6, -.19, .02, 5], ['note', 'Rappeler la paie !', 0, .13, -.07, -6], ['grille', 'Effectifs_juin.csv', 6, .4, .22, -4], ['', 'Courrier recommandé', 5, -.41, .2, 8], ['noir', 'Relance n° 3', 3, .19, .27, 10], ['', 'Bulletins de choix', 6, -.14, .3, -11], ['note', 'Qui n’a pas répondu ?', 0, .02, .12, 4]]
  .map(([k, t, n, x, yy, r], i) => { const e = document.createElement('div'), b = document.createElement('b'); e.className = 'papier ' + k; b.textContent = t; e.append(b); for (let j = 0; j < n; j++) { const l = document.createElement('i'); if (k !== 'grille') l.style.width = 60 + alea(i * 9 + j) * 40 + '%'; e.append(l); } table.append(e); return { e, x, y: yy, r, d: i * .035 }; });
const bilan = document.createElement('div'); bilan.className = 'papier bilan';
bilan.innerHTML = 'Intéressement 2026<strong>420 000 €</strong><p><span>Salariés</span><span>140</span></p><p><span>Choix reçus</span><span>140</span></p><p><span>Fichiers à envoyer</span><span>0</span></p>'; table.append(bilan);
function ranger() {
  const r = sDes.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const W = innerWidth, H = innerHeight, p = calme.matches ? 1 : avance(sDes, H), entree = calme.matches ? 1 : borne(1.1 - haut(sDes) / H);
  papiers.forEach(({ e, x, y: yy, r: rot, d }) => { const t = part(p, .12 + d, .5 + d), f = Math.sin(p * 9 + d * 90) * 10 * (1 - t), loin = 1 + (1 - doux(entree)) * .9, X = x * (W < 700 ? .84 : 1); e.style.transform = `translate(${X * W * (1 - t) * loin}px,${yy * H * (1 - t) * loin + f}px) rotate(${rot * (1 - t) * (1 + p)}deg) scale(${1 - t * .25})`; e.style.opacity = 1 - part(p, .72 + d * .3, .8 + d * .3); });
  const b = calme.matches ? 1 : part(p, .66, .86); bilan.style.opacity = borne(b * 3); bilan.style.transform = `scale(${mix(.55, 1, b)}) rotate(${(1 - b) * -6}deg)`;
}

/* ---------- 3. téléphone, points de la fin ---------- */
const tel = $('.tel'), trait = $('.trait'), aire = $('.aire'), ecran = $('.ecran'), tF = toile('#points2'); trait.style.strokeDasharray = 1;
function reste() {
  const H = innerHeight, t = calme.matches ? 1 : borne((H - haut(tel)) / (H * .95)); trait.style.strokeDashoffset = 1 - doux(borne((t - .3) / .7)); aire.style.opacity = part(t, .6, 1); ecran.style.transform = `translateY(${(1 - doux(t)) * 130}px)`;
  if (!tF.visible()) return; tF.pret(); const { c, W } = tF, h = tF.H, q = calme.matches ? 1 : borne((H - haut(tF.el)) / (h + H * .1)), mob = W < 700, R = mob ? W * .5 : Math.min(W * .3, h * .6), cx = mob ? W * .72 : W * .85, cy = mob ? h * .24 : h * .5;
  for (let i = 0; i < N; i++) { const a = i * 2.399963 + (1 - q) * 2.4, e = 1 + (1 - doux(q)) * (1 + alea(i) * 2.2), r = R * Math.sqrt((i + .5) / N) * e; c.beginPath(); c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, R * .033, 0, 7); c.fillStyle = i % 5 === 2 ? BLANC : i % 7 === 3 ? PECHE : ENCRE; c.fill(); }
}

/* ---------- boucle liée au défilement ---------- */
function dessiner() { partager(); ranger(); reste(); }
let tourne = false;
function boucle() { const d = scrollY - y; if (calme.matches || Math.abs(d) > innerHeight * 3) y = scrollY; else y += d * .18; const fini = Math.abs(scrollY - y) < .4; if (fini) y = scrollY; dessiner(); if (fini) tourne = false; else requestAnimationFrame(boucle); }
const demander = () => { if (!tourne) { tourne = true; requestAnimationFrame(boucle); } };
addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander); addEventListener('load', demander); calme.addEventListener('change', demander); document.fonts?.ready.then(demander);

/* ---------- tableau de paie et choix ---------- */
$('#paie').innerHTML = [['Inès M.', '100 %', '2 910 €', '3 120 €'], ['Karim B.', '100 %', '2 480 €', '2 890 €'], ['Lucie D.', '80 %', '3 260 €', '2 740 €'], ['Tom R.', '100 %', '3 540 €', '3 430 €'], ['Awa S.', '50 %', '2 700 €', '1 590 €'], ['Paul G.', '100 %', '2 260 €', '2 780 €']].map(l => `<tr>${l.map(v => `<td>${v.replace(/ (?=[\d€%])/g, '\u00a0')}</td>`).join('')}</tr>`).join('');
const remplir = e => e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%');
const curseur = $('#part'); curseur.oninput = () => { remplir(curseur); $('#place').textContent = euros(+curseur.value); $('#recu').textContent = euros(3000 - curseur.value); }; curseur.oninput();

/* ---------- simulateur (plafonds 2026 du plan d'épargne entreprise) ---------- */
const PLAFOND = 3844.8, nb = $('#nb'), vers = $('#vers'), taux = $('#taux'), jetons = $('#jetons');
jetons.innerHTML = '<i></i>'.repeat(70);
function simuler() {
  [nb, vers, taux].forEach(remplir); const n = +nb.value, v = +vers.value, t = +taux.value, brut = v * t / 100, ab = Math.min(brut, PLAFOND), d = ab % 1 ? 2 : 0;
  $('#oNb').textContent = n; $('#oVers').textContent = euros(v); $('#oTaux').textContent = t + '\u00a0%';
  $('#total').textContent = euros(v + ab, d); $('#dVers').textContent = euros(v); $('#dAb').textContent = euros(ab, d); $('#dBudget').textContent = euros(Math.round(ab * n));
  const a = Math.round(v / 100), b = Math.round((v + ab) / 100); [...jetons.children].forEach((j, i) => j.className = i < a ? 'j1' : i < b ? 'j2' : '');
  $('#note').textContent = (brut > PLAFOND ? `Plafond atteint : 3 844,80 € par salarié et par an en 2026. ` : '') + `Un point vaut 100 €. Montants avant CSG et CRDS, si tous les salariés versent la même somme.`;
  $('#oblige').textContent = n < 11 ? `Avec ${n} salarié${n > 1 ? 's' : ''}, rien ne vous oblige à partager. Vous pouvez le faire par choix.` : n < 50 ? `Avec ${n} salariés, une société doit mettre en place un dispositif de partage si son bénéfice atteint au moins 1 % du chiffre d’affaires trois années de suite.` : `Avec ${n} salariés, la participation est obligatoire si votre bénéfice est suffisant. L’abondement reste votre choix.`;
}
[nb, vers, taux].forEach(e => e.oninput = simuler); simuler();

/* ---------- formulaires : rien n'est envoyé ---------- */
$$('.mail').forEach(f => f.onsubmit = e => { e.preventDefault(); const i = $('input', f), ok = i.value && i.checkValidity(); f.nextElementSibling.textContent = ok ? 'Merci ! Tantième est un projet fictif : rien n’a été envoyé.' : 'Entrez une adresse e-mail valide, par exemple prenom@entreprise.fr.'; i.setAttribute('aria-invalid', !ok); });
demander();
