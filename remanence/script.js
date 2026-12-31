import * as THREE from 'three';
import { creerMachine } from './machine.js?l27';
import { creerTrait } from './trait.js?l27';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const borne = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t, doux = t => t * t * (3 - 2 * t), part = (v, a, b) => doux(borne((v - a) / (b - a)));
const calme = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- le récit : une valeur par étape, de 0 (accueil) à 9 (machine refermée) ---------- */
const CLES = {
  /*        accueil capot  aimant  gradients antenne protons bascule signal image  fin */
  px:      [ -3.1,  -7.6,  4.0,    6.6,    1.75,   2.15,   2.15,  1.5, 6.6  ,  -3.3 ],
  py:      [ .95,   4.6,   2.9,    2.2,    .85,    .6,     .75,   .75, 2.0  ,   1.15 ],
  pz:      [ 7.9,   8.9,   4.6,    5.6,    4.6,    3.45,   3.4,   4.1, 2.1  ,  7.3 ],
  tx:      [ 0,     0,     0,      0,      0,      0,      0,     0, 0    ,     0 ],
  ty:      [ -.08,  -.05,  0,      0,      0,      0,      0,     0, -.05 ,     -.1 ],
  tz:      [ .75,   1.05,    0,      1.15,   2.2,    2.2,    2.2,   2.2, .55  ,   .75 ],
  cote:    [ .2,    .19,   -.2,    -.18,   .2,     .2,     .2,    .2, -.2  ,   .18 ],
  ouvre:   [ 0,     1,     3,      3,      3,      3,      3,     3, 0    ,     0 ],
  coupe:   [ 0,     0,     .98,    .5,     0,      0,      0,     0, 1.4  ,     0 ],
  table:   [ 0,     8,     8,      8,      8,      8,      8,     8, 0    ,     0 ],
  plateau: [ 1.02,  1.02,  1.02,   1.02,   1.02,   1.02,   1.02,  1.02, -.35 ,  -.35 ],
  sort:    [ 0,     0,     0,      1,      1,      0,      0,     0, 0    ,     0 ],
  recul:   [ 0,     0,     0,      0,      1,      1,      1,     1, 0    ,     0 ],
  rf:      [ 0,     2.95,   0,      2.2,    2.2,    2.2,    2.2,   2.2, 0    ,   0 ],
  large:   [ 1,     1.16,  1,      1.3,    1,      1,      1,     1, 1    ,     1.06 ],
  eclate:  [ 0,     1,     0,      0,      0,      0,      0,     0, 0    ,     0 ],
  roulis:  [ 0,     .34,   0,      .12,    0,      0,      0,     0, 0    ,     0 ]
};
const fond = new THREE.Color('#050505');
const val = (n, T) => { const a = CLES[n], i = Math.min(8, Math.floor(T)), t = T - i; return mix(a[i], a[i + 1], doux(i === 8 ? borne((t - .38) / .46) : i === 7 ? borne((t - .16) / .56) : t)); };

const etapes = $$('.etape'), voyage = $('.voyage'), toile = $('#scene');
let vise = 0, T = 0;
const mesurer = () => { const m = innerHeight / 2; let t = 0; etapes.forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.top <= m) t = i + Math.min(1, (m - r.top) / r.height) - .5; }); vise = Math.max(0, Math.min(9, t)); };

/* sur téléphone : milieu de l'espace libre entre l'en-tête et le texte, étape par étape */
let milieux = [];
const centrer = () => { milieux = etapes.map(e => { const t = e.querySelector('.texte'), haut = innerHeight - (t.getBoundingClientRect().bottom - t.firstElementChild.getBoundingClientRect().top); return (62 + haut) / 2; }); toile.style.setProperty('--bas', milieux[8] * 2 - 62 + 'px'); };
const milieu = T => { const i = Math.min(8, Math.floor(T)); return mix(milieux[i], milieux[i + 1], doux(T - i)); };
document.fonts?.ready.then(centrer);

/* ---------- scène ---------- */
let rendu, scene, camera, P, trait, W = 0, H = 0;
function preparer() {
  rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(28, 1, .2, 60);
  P = creerMachine(); scene.add(P.racine); trait = creerTrait(rendu, P.racine);
}
/* la netteté suit la puissance de la machine : on compte les images lentes et rapides, puis on change d'un cran */
const CRANS = [1.25, 1.6, 2]; let cran = 1, crVu = -1, lent = 0, vite = 0, avantMs = 0, plafond = 2;
function jauger(ms) { const d = ms - avantMs; avantMs = ms; if (d > 200 || document.hidden) return; if (d > 27) { lent++; vite = 0; } else if (d < 19) { vite++; lent = Math.max(0, lent - .25); } if (lent > 14 && cran) { plafond = --cran; lent = vite = 0; } else if (vite > 90 && cran < plafond) { cran++; vite = lent = 0; } }
function tailler() { const w = toile.clientWidth, h = toile.clientHeight; if (w === W && h === H && crVu === cran) return; W = w; H = h; crVu = cran; centrer(); rendu.setPixelRatio(Math.min(devicePixelRatio || 1, CRANS[cran])); rendu.setSize(w, h, false); trait.tailler(w, h, rendu.getPixelRatio()); camera.aspect = w / h; }

function dessiner(t = 0) {
  if (!rendu) return; tailler(); const v = n => val(n, T), mob = W < 820, temps = calme.matches ? 0 : t;
  /* pièces */
  const o = v('ouvre'), o1 = Math.min(o, 1), o2 = Math.max(0, o - 1), la = o < 2.85;
  P.droite.position.x = o1 * .72 + o2 * 2.2; P.gauche.position.x = -o1 * .72 - o2 * 2.2; P.avant.position.set(0, o2 * 2, .75 + o1 * .95); P.arriere.position.set(0, o2 * 2, -.75 - o1 * .8);
  for (const n of ['droite', 'gauche', 'avant', 'arriere']) P[n].visible = la; const ec = v('eclate'); P.avant.position.z += ec * 2.15; P.arriere.position.z -= ec * .75; P.droite.position.x += ec * .7; P.gauche.position.x -= ec * .35; P.tunnel.visible = o < .5 && (T < 7 || T > 8.92);
  P.droite.position.y = T > 7 ? 3.6 * (1 - part(T, 8.5, 8.9)) : 0;
  const entre = T > 7 && T < 8 ? 3.4 * (1 - part(T, 7.5, 7.82)) : v('table'); P.table.position.z = entre; P.table.visible = T > 7 ? T > 7.5 : entre < 7.5; P.corps.visible = T > 7; P.table.plateau.position.z = v('plateau');
  const rec = T > 3 && T < 4 ? doux(borne((T - 3) / .55)) : v('recul'), sort = v('sort'); P.aimant.position.z = -rec * 7; P.aimant.visible = rec < .97; P.couper(v('coupe')); P.ouvrirDedans(T > 7 ? v('coupe') : 0); P.aimant.rotation.z = 0;
  const bat = part(T, 2.7, 3) * (1 - part(T, 3.3, 3.7));
  P.bobine.userData.acc.value = part(T, 1.6, 1.95) * (1 - part(T, 2.35, 2.65));
  P.grad.forEach((g, k) => { g.visible = rec < .97; const s = Math.sin(temps * 5.2 - k * 2.1), actif = bat * Math.max(0, s) ** 2; g.position.z = sort * (.8 + k * .8) + ec * (.95 + k * .42) - rec * 7 + (calme.matches ? 0 : actif * Math.sin(temps * 90) * .0035); g.mat.userData.acc.value = Math.min(1, actif * 1.3); });
  P.antenne.position.z = v('rf');
  const pouls = part(T, 5.35, 5.75) * (1 - part(T, 6.15, 6.6)), ecoute = part(T, 6.7, 7) * (1 - part(T, 7.5, 7.9)), seule = part(T, 3.75, 4.1) * (1 - part(T, 4.5, 4.9));
  P.barreaux.forEach((m, k) => { const a = k / 16 * Math.PI * 2; m.userData.acc.value = Math.min(1, (pouls + seule) * 1.4 * Math.max(0, Math.cos(a - temps * 3.4 - T * 6)) ** 2 + ecoute * .8 * (.5 + .5 * Math.sin(temps * 6 + k))); });
  const petit = T > 3.5; P.champ.scale.setScalar(petit ? .5 : 1); P.champ.position.z = petit ? 2.2 : 0; const oc = petit ? part(T, 4.5, 5) * (1 - part(T, 5.5, 6)) * .34 : part(T, 1.65, 2) * (1 - part(T, 2.3, 2.7)) * .6; P.champ.visible = oc > .01; P.champ.mat.opacity = oc; P.champ.mat.color.set(petit ? 0x9a978f : 0xf1efe6); P.champ.tiret.offset.x = -(temps * .18 + T * .9);
  const bascule = part(T, 5.5, 6), retour = part(T, 6.6, 7.5);
  P.protons.position.z = T > 7 ? v('rf') : 2.2; P.poserProtons({ taille: part(T, 4.35, 4.75) * (1 - part(T, 7.3, 7.5)), aligne: part(T, 4.72, 5.05), angle: Math.PI / 2 * bascule * (1 - retour * .82), phase: T * 9 + temps * 1.5, disperse: retour * 2.6, chauffe: bascule * (1 - retour), plat: part(T, 7.4, 7.95) });

  /* cerveau : la caméra s'approche, le plan de coupe balaie la tête, les zones s'allument */
  const plonge = part(T, 7.8, 8.02) * (1 - part(T, 8.36, 8.52)), balaye = borne((T - 7.88) / .3); toile.classList.toggle('cadre', T > 7.5 && T < 8.5); P.cerveau.poser(temps, balaye, part(T, 7.6, 7.74) * (1 - part(T, 8.4, 8.52))); $('#coupes').textContent = Math.round(balaye * 64);
  signal(part(T, 6.55, 7.3));

  /* caméra : le modèle se décale du côté libre, au-dessus du texte sur téléphone */
  const k = mob ? Math.max(1.12, 1.32 / Math.max(.45, camera.aspect) * .62) * v('large') * Math.max(1, W * .92 / (2 * milieu(T) - 124)) : Math.max(1, 1.5 / camera.aspect), pr = (n, x) => mix(v(n), x, plonge), tx = v('tx'), ty = pr('ty', -.05), tz = pr('tz', .13), px = pr('px', 1.38), py = pr('py', .47), pz = pr('pz', .44), d = Math.sin(temps * .25) * .05 * (1 - part(T, 3.6, 4));
  camera.position.set(tx + (px - tx) * k + d, ty + (py - ty) * k, tz + (pz - tz) * k); camera.up.set(0, 1, 0); camera.lookAt(tx, ty, tz); camera.rotateZ(v('roulis'));
  camera.setViewOffset(W, H, mob ? 0 : -v('cote') * W, mob ? H / 2 - milieu(T) : 0, W, H); camera.updateProjectionMatrix();
  trait.rendre(scene, camera, fond);
}
const cs = $('#signal'); let derS = -1;
function signal(p) { if (Math.abs(p - derS) < .002) return; derS = p; const w = cs.width = cs.clientWidth * 2 || 640, h = cs.height = 180, c = cs.getContext('2d'); c.lineWidth = 3; c.strokeStyle = 'rgba(246,241,226,.22)'; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.strokeStyle = '#e81a24'; c.lineJoin = 'round'; c.beginPath(); for (let x = 0; x <= w * p; x += 2) c.lineTo(x, h / 2 - Math.cos(x / w * 95) * Math.exp(-x / w * 3.6) * h * .45); c.stroke(); }

/* ---------- boucle : ne tourne que si la scène est à l'écran ---------- */
let tourne = false;
function boucle(ms) { jauger(ms); mesurer(); const d = vise - T; T = calme.matches || Math.abs(d) > 2.5 ? vise : Math.abs(d) < .0005 ? vise : T + d * .11; dessiner(ms / 1000); if (tourne && !calme.matches) requestAnimationFrame(boucle); }
if (!window.WebGLRenderingContext) document.body.classList.add('sans3d'); else try {
  preparer(); document.body.classList.add('pret');
  new IntersectionObserver(([e]) => { const a = e.isIntersecting; if (a && !tourne) { tourne = true; requestAnimationFrame(boucle); } else if (!a) { tourne = false; dessiner(performance.now() / 1000); } }).observe(voyage);
  const une = () => { if (calme.matches) requestAnimationFrame(boucle); }; addEventListener('scroll', une, { passive: true }); addEventListener('resize', une); calme.addEventListener('change', () => requestAnimationFrame(boucle));
  window.irm = { P, aller(n) { const e = etapes[Math.round(n)], r = e.getBoundingClientRect(); document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, r.top + scrollY + r.height * (n - Math.round(n) + .5) - innerHeight / 2); mesurer(); T = vise; dessiner(1.1); return T; } };
} catch (e) { console.error(e); document.body.classList.remove('pret'); document.body.classList.add('sans3d'); }

/* ---------- en-tête : prend les couleurs de la section qui passe dessous ---------- */
const tete = $('header'), blancs = $$('section.clair, footer.clair');
const teinter = () => { const y = tete.offsetHeight / 2; tete.classList.toggle('clair', blancs.some(b => { const r = b.getBoundingClientRect(); return r.top <= y && r.bottom > y; })); };
addEventListener('scroll', teinter, { passive: true }); addEventListener('resize', teinter); teinter();

/* ---------- formulaire ---------- */
$('#visite').addEventListener('submit', e => { e.preventDefault(); const f = e.target, m = $('#reponse'), ok = f.mail.validity.valid && f.mail.value; m.textContent = ok ? 'Merci ! Rémanence est un projet fictif : rien n’a été envoyé.' : 'Entrez une adresse e-mail valide, par exemple prenom@hopital.fr.'; f.mail.setAttribute('aria-invalid', !ok); if (!ok) f.mail.focus(); });
