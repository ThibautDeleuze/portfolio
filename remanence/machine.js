/* L'IRM BMFM en trois dimensions. Unités : mètres. L'axe du tunnel est z, l'avant est en +z. */
import * as THREE from 'three';
import { creerCorps, creerCerveau } from './patient.js?l27';
const { PI } = Math, TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t, V2 = (x, y) => new THREE.Vector2(x, y);

/* ---------- outils de forme ---------- */
const enZ = g => g.rotateX(PI / 2);                                   // tour (axe y) -> axe z
function toileC(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
function carre(rx, ry, n, bas = 0) {                                  // contour superellipse, base un peu aplatie
  const p = []; for (let i = 0; i < 160; i++) { const a = i / 160 * TAU, c = Math.cos(a), s = Math.sin(a); let y = Math.sign(s) * Math.abs(s) ** (2 / n) * ry; if (y < -bas) y = -bas; p.push(V2(Math.sign(c) * Math.abs(c) ** (2 / n) * rx, y)); } return p;
}
const trou = r => { const p = new THREE.Path(); p.absarc(0, 0, r, 0, TAU, true); return p; };
const tour = (pts, seg = 128, depart = 0) => enZ(new THREE.LatheGeometry(pts.map(p => V2(...p)), seg, depart));
function fusion(liste) {
  const pos = [], nor = []; liste.forEach(g => { g = g.index ? g.toNonIndexed() : g; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

/* ---------- matières ---------- */
const ROUGE = 0xe81a24;
/* logotype BMFM : minuscules épaisses et penchées, le b est l'entrée du tunnel avec le patient au centre */
const BMFM = { trait: 'M3.5 1V26A10.5 10.5 0 0 0 14 36.5H17A10.5 10.5 0 0 0 17 15.5H10M78.5 40V11.5A7 7 0 0 1 85.5 4.5H92M71 15.5H90', plein: 'M34 40V26A14 14 0 0 1 48 12H54A14 14 0 0 1 68 26V40H61V22.25A3.25 3.25 0 0 0 54.5 22.25V40H47.5V22.25A3.25 3.25 0 0 0 41 22.25V40ZM93 40V26A14 14 0 0 1 107 12H113A14 14 0 0 1 127 26V40H120V22.25A3.25 3.25 0 0 0 113.5 22.25V40H106.5V22.25A3.25 3.25 0 0 0 100 22.25V40ZM19.4 26A3.9 3.9 0 1 1 11.6 26A3.9 3.9 0 1 1 19.4 26Z' };
const lisse = u => { const x = new THREE.MeshBasicMaterial(); x.userData = u || {}; return x; };   // simples étiquettes : trait.js fait le rendu
const M = { porcelaine: lisse(), celadon: lisse(), sombre: lisse(), acier: lisse(), alu: lisse(), cuivre: lisse(), resine: lisse(), lueur: lisse({ plat: 4 }) };

/* ---------- la machine ---------- */
export function creerMachine() {
  const racine = new THREE.Group(), P = {}; const piece = n => { const g = new THREE.Group(); racine.add(g); return P[n] = g; };
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

  /* capot : deux flancs, une façade, un dos */
  const L = 1.5;
  for (const [nom, s] of [['droite', 1], ['gauche', -1]]) {
    const g = piece(nom), dehors = carre(1.0, 1.0, 3.6, .97).filter(p => p.x * s >= .012), forme = new THREE.Shape();
    dehors.sort((a, b) => a.y - b.y || Math.abs(a.x) - Math.abs(b.x)); forme.moveTo(.012 * s, dehors[0].y); dehors.forEach(p => forme.lineTo(p.x, p.y)); forme.lineTo(.012 * s, .88);
    for (let i = 0; i <= 48; i++) { const a = PI / 2 - i / 48 * PI; forme.lineTo(Math.max(.012, Math.cos(a) * .88) * s, Math.sin(a) * .88); }
    add(g, new THREE.ExtrudeGeometry(forme, { depth: L - .04, bevelThickness: .02, bevelSize: .012, bevelOffset: -.012, bevelSegments: 3, curveSegments: 24 }), M.porcelaine, 0, 0, -L / 2 + .02);
for (let k = 0; k < 5; k++) { const e = new THREE.Shape(carre(.017, .26, 6, 1)), m = add(g, new THREE.ShapeGeometry(e).rotateY(PI / 2 * s), M.sombre, 1.004 * s, .05, -.52 + k * .085); }
  }
  const facade = (nom, s) => {
    const g = piece(nom), NA = 192, R = a => (Math.abs(Math.cos(a) / 1.03) ** 3.6 + Math.abs(Math.sin(a) / 1.0) ** 3.6) ** (-1 / 3.6), prof = [];
    for (let k = 0; k <= 10; k++) prof.push([k / 10, 0, .222 - .035 * (k / 10) ** 2.4]);                       // face légèrement bombée
    for (let k = 1; k <= 12; k++) { const a = k / 12 * PI / 2; prof.push([1, 1 - Math.sin(a), .187 - .1 * (1 - Math.cos(a))]); } prof.push([1, 0, .0], [1, 0, -.02]);
    const pos = [], idx = []; prof.forEach(([f, e, z], k) => { for (let i = 0; i < NA; i++) { const a = i / NA * TAU, b = R(a) - .1, q = k <= 10 ? mix(.575, b, f) : b + .1 * (1 - e); pos.push(Math.cos(a) * q, Math.sin(a) * q, z * s); if (k) { const A = (k - 1) * NA + i, B = (k - 1) * NA + (i + 1) % NA, C = k * NA + i, D = k * NA + (i + 1) % NA; s > 0 ? idx.push(A, C, B, B, C, D) : idx.push(A, B, C, B, D, C); } } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); add(g, geo, M.porcelaine);
    const c = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * PI / 2; c.push([.35 + .235 * (1 - Math.sin(a)), s * (.232 - .3 * (1 - Math.cos(a))) ]); }
    add(g, tour(c), s > 0 ? M.celadon : M.porcelaine);
    const anneau = add(g, new THREE.TorusGeometry(.598, .007, 12, 160), M.lueur, 0, 0, s * .222); g.anneau = anneau;
    return g;
  };
  const av = facade('avant', 1); facade('arriere', -1);
  for (const s of [-1, 1]) { const e = new THREE.Shape(carre(.075, .15, 5, 1)); add(av, new THREE.ExtrudeGeometry(e, { depth: .008, bevelThickness: .006, bevelSize: .006, bevelSegments: 3 }), M.sombre, .77 * s, .02, .222); for (let i = 0; i < 3; i++) add(av, new THREE.CircleGeometry(.014, 24), i ? M.porcelaine : M.lueur, .77 * s, .1 - i * .06, .238); }
  const nom = toileC(1024, 256, (c, w, h) => { c.translate(w / 2, h / 2); c.scale(5, 5); c.translate(-65.5, -20.5); c.transform(1, 0, -.1, 1, 4.2, 0); c.strokeStyle = c.fillStyle = '#000'; c.lineWidth = 7; c.stroke(new Path2D(BMFM.trait)); c.fill(new Path2D(BMFM.plein)); }); nom.colorSpace = THREE.SRGBColorSpace;
  add(av, new THREE.PlaneGeometry(.56, .14), Object.assign(lisse({ plat: 5, masque: true }), { map: nom }), 0, .775, .2225);

  /* tunnel */
  const tunnel = piece('tunnel'); add(tunnel, tour([[.35, -.8], [.35, .8], [.358, .8], [.358, -.8], [.35, -.8]]), M.porcelaine);

  /* aimant : enceinte sous vide, écran thermique, bobines, tête froide. Les deux enveloppes s'ouvrent en quartier. */
  const aimant = piece('aimant'), coupes = [], interne = [], PHI = PI * .72;
  /* ouvre un tour en quartier, avec ou sans bords pleins */
  const ouvrable = (g, geo, mat, z, profil) => { const m = add(g, geo, mat, 0, 0, z), total = geo.index.count, b = profil ? [1, -1].map(() => add(g, new THREE.ShapeGeometry(new THREE.Shape(profil.map(p => V2(...p)))).rotateX(PI / 2), mat, 0, 0, z)) : []; interne.push(demi => { m.rotation.z = demi; geo.setDrawRange(0, Math.floor(total * (1 - demi / PI) / 3) * 3); b.forEach((x, i) => { x.visible = demi > .01; x.rotation.z = PHI - PI / 2 + (i ? -demi : demi); }); }); return m; }, tiges = [];
  const boite = (r0, r1, z, e, mat) => {
    const o = .03, prof = (a, b, k) => [[a, -k + o], [a, k - o], [a + o * .3, k - o * .3], [a + o, k], [b - o, k], [b - o * .3, k - o * .3], [b, k - o], [b, -k + o], [b - o * .3, -k + o * .3], [b - o, -k], [a + o, -k], [a + o * .3, -k + o * .3], [a, -k + o]];
    const ens = new THREE.Group(); aimant.add(ens); const phi0 = PHI;
    const murs = [prof(r0, r1, z), prof(r0 + e, r1 - e, z - e)].map(p => { const m = new THREE.Mesh(tour(p, 144, phi0), mat); ens.add(m); return m; });
    const s = new THREE.Shape(prof(r0, r1, z).map(p => V2(...p))); s.holes.push(new THREE.Path(prof(r0 + e, r1 - e, z - e).map(p => V2(...p))));
    const bords = [1, -1].map(() => { const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(PI / 2), mat); ens.add(m); return m; });
    const total = murs[0].geometry.index.count;
    coupes.push(demi => { murs.forEach(m => { m.rotation.z = demi; m.geometry.setDrawRange(0, Math.floor(total * (1 - demi / PI) / 3) * 3); }); bords.forEach((b, i) => { b.visible = demi > .01; b.rotation.z = phi0 - PI / 2 + (i ? -demi : demi); }); });
  };
  boite(.5, .86, .72, .022, M.acier); boite(.55, .8, .66, .01, M.alu);
  const fil = toileC(8, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#a87c62'; for (let i = 0; i < h; i += 32) c.fillRect(0, i, w, 5); }); fil.colorSpace = THREE.SRGBColorSpace;
  const bobine = lisse({ seuil: .7 }); bobine.map = fil;
  [[-.52, .15], [-.27, .1], [-.085, .07], [.085, .07], [.27, .1], [.52, .15]].forEach(([z, l]) => { const a = .61, b = .73, h = l / 2; ouvrable(aimant, tour([[a, -h], [a, h], [b, h], [b, -h], [a, -h]], 160, PHI), bobine, z, [[a, -h], [a, h], [b, h], [b, -h]]); });
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { const t = a / 8 * TAU + .2; tiges.push(add(aimant, new THREE.CylinderGeometry(.012, .012, 1.24, 12).rotateX(PI / 2), M.alu, Math.cos(t) * .76, Math.sin(t) * .76, 0)); }
  add(aimant, new THREE.CylinderGeometry(.11, .12, .06, 48), M.acier, -.12, .87, -.3); add(aimant, new THREE.CylinderGeometry(.075, .075, .1, 48), M.sombre, -.12, .93, -.3);
  for (const s of [-1, 1]) { const p = new THREE.BoxGeometry(.2, .24, 1.1); add(aimant, p, M.sombre, .5 * s, -.86, 0); }

  /* gradients : trois cylindres, pistes de cuivre calculées comme des lignes de courant */
  const pistes = psi => { const N = 1024, H = 512, a = document.createElement('canvas'); a.width = N; a.height = H; const ca = a.getContext('2d'), A = ca.createImageData(N, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const v = Math.abs(psi(i / N * TAU, j / H * 2 - 1)), f = v * 9 % 1, cu = v > .05 && f < .66 ? Math.min(1, Math.min(f, .66 - f) * 14) : 0, k = (j * N + i) * 4; A.data[k] = 24 + cu * 208; A.data[k + 1] = 52 + cu * 100; A.data[k + 2] = 44 + cu * 54; A.data[k + 3] = 255; }
    ca.putImageData(A, 0, 0); const t = new THREE.CanvasTexture(a); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
    const x = lisse({ plat: -1 }); x.map = t; return x; };
  const sel = (a, z) => Math.cos(a) * Math.sin(z * PI) * (1 - .25 * z * z);
  const grad = [['gradZ', .478, (a, z) => Math.sign(z) * z * z * 1.6 + .0001], ['gradY', .447, (a, z) => sel(a + PI / 2, z)], ['gradX', .416, sel]].map(([n, r, psi]) => {
    const g = piece(n), mat = pistes((a, z) => psi(a + PHI, z)); ouvrable(g, enZ(new THREE.CylinderGeometry(r, r, 1.3, 128, 1, true, PHI)), mat, 0);
    for (const s of [-1, 1]) ouvrable(g, tour([[r - .012, s * .65], [r + .004, s * .65], [r + .004, s * .63], [r - .012, s * .63], [r - .012, s * .65]], 128, PHI), M.resine, 0); g.mat = mat; return g; });

  /* antenne radio en cage */
  const rf = piece('antenne'), barreaux = [];
  for (const s of [-1, 1]) add(rf, tour([[.378, s * .3], [.392, s * .3], [.392, s * .25], [.378, s * .25], [.378, s * .3]]), M.cuivre);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, m = lisse(); const b = add(rf, new THREE.BoxGeometry(.008, .036, .52), m, Math.cos(a) * .385, Math.sin(a) * .385, 0); b.rotation.z = a; tiges.push(b); barreaux.push(m); const c = add(rf, new THREE.BoxGeometry(.018, .03, .03), M.porcelaine, Math.cos(a + PI / 16) * .392, Math.sin(a + PI / 16) * .392, .275); c.rotation.z = a + PI / 16; const d = c.clone(); d.position.z = -.275; rf.add(d); tiges.push(c, d); }

  /* table */
  const table = piece('table'), pl = new THREE.Shape(); pl.moveTo(-.25, 0); pl.quadraticCurveTo(0, -.075, .25, 0); pl.lineTo(.262, -.03); pl.quadraticCurveTo(0, -.15, -.262, -.03); pl.closePath();
  const plateau = new THREE.Group(); table.add(plateau); table.plateau = plateau;
  const ex = { depth: 2.1, bevelThickness: .012, bevelSize: .008, bevelSegments: 4, curveSegments: 32 };
  add(plateau, new THREE.ExtrudeGeometry(pl, ex), M.porcelaine, 0, -.155, 0);
  const ma = new THREE.Shape(); ma.moveTo(-.225, .012); ma.quadraticCurveTo(0, -.055, .225, .012); ma.lineTo(.225, .03); ma.quadraticCurveTo(0, -.012, -.225, .03); ma.closePath(); add(plateau, new THREE.ExtrudeGeometry(ma, { ...ex, depth: 1.96 }), M.celadon, 0, -.158, .07);
  const socle = (w, h, d, n) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(carre(w, d, n, 9)), { depth: h, bevelThickness: .02, bevelSize: .02, bevelOffset: -.02, bevelSegments: 5 }); return g.rotateX(-PI / 2); };
  add(table, socle(.17, .5, .55, 4), M.porcelaine, 0, -.86, 1.95); add(table, socle(.3, .05, .8, 4), M.sombre, 0, -.96, 1.95); add(table, socle(.23, .07, .95, 5), M.porcelaine, 0, -.345, 2.0);

  /* lignes de champ */
  const champ = piece('champ'), tiret = toileC(256, 4, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#1a1a1a'); g.addColorStop(.75, '#fff'); g.addColorStop(.8, '#1a1a1a'); g.addColorStop(1, '#1a1a1a'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); tiret.wrapS = THREE.RepeatWrapping; tiret.repeat.x = 6;
  const matChamp = new THREE.MeshBasicMaterial({ color: ROUGE, alphaMap: tiret, transparent: true, depthWrite: false });
  for (let k = 0; k < 12; k++) for (let j = 0; j < 2; j++) { const a = (k + j * .5) / 12 * TAU, r0 = j ? .1 : .24, R = j ? 1.62 : 1.22, Z = j ? 1.55 : 1.15, p = []; for (let i = 0; i < 80; i++) { const t = i / 80 * TAU, r = r0 + (R - r0) * ((1 - Math.cos(t)) / 2) ** 1.7; p.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(t) * Z)); } champ.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 90, .0055, 4, true), matChamp)); }
  matChamp.userData.libre = true; champ.mat = matChamp; champ.tiret = tiret;

  /* protons : des flèches dans un volume de la taille d'une tête */
  const NP = 16, fleche = fusion([enZ(new THREE.CylinderGeometry(.0052, .0052, .12, 10)).translate(0, 0, .004), enZ(new THREE.ConeGeometry(.0165, .036, 18)).translate(0, 0, .078), new THREE.SphereGeometry(.019, 20, 14)]);
  const protons = new THREE.InstancedMesh(fleche, lisse({ plat: 2 }), NP); protons.frustumCulled = false; racine.add(protons); P.protons = protons;
  const h = (n, s) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const pts = []; for (let i = 0; pts.length < NP; i++) { const x = h(i, 1) * 2 - 1, y = h(i, 2) * 2 - 1, z = h(i, 3) * 2 - 1; if (x * x + y * y + z * z > 1) continue; const q = new THREE.Vector3(x * .2, y * .21, z * .24); if (pts.some(o => o.p.distanceTo(q) < .145) && i < 9000) continue; const u = h(i, 4) * 2 - 1, f = h(i, 5) * TAU, w = Math.sqrt(1 - u * u); pts.push({ p: q, d: new THREE.Vector3(w * Math.cos(f), w * Math.sin(f), u), e: h(i, 6) * 2 - 1, r: h(i, 7) }); }
  const O = new THREE.Object3D(), dir = new THREE.Vector3(), but = new THREE.Vector3(), Zp = new THREE.Vector3(0, 0, 1), chaud = protons.material.userData.acc = { value: 0 };
  P.poserProtons = ({ taille, aligne, angle, phase, disperse, chauffe, plat }) => {
    protons.visible = taille > .01; if (!protons.visible) return;
    pts.forEach((o, i) => { const f = phase + o.e * disperse, th = angle * (1 - .0 * o.r); but.set(Math.sin(th) * Math.cos(f), Math.sin(th) * Math.sin(f), Math.cos(th)); dir.copy(o.d).lerp(but, aligne).normalize(); O.position.copy(o.p); O.position.z *= 1 - plat; O.quaternion.setFromUnitVectors(Zp, dir); O.scale.setScalar(taille * (.55 + .45 * Math.min(1, taille * 1.6 - o.r * .6 > 0 ? 1 : .0))); O.updateMatrix(); protons.setMatrixAt(i, O.matrix); });
    protons.instanceMatrix.needsUpdate = true; chaud.value = chauffe;
  };
  /* patient et cerveau, posés sur le plateau */
  const corps = creerCorps(lisse); corps.position.z = .35; plateau.add(corps); P.corps = corps; P.cerveau = creerCerveau(); P.cerveau.position.set(0, -.043, .318); plateau.add(P.cerveau);
  const devant = m => { const a = Math.atan2(m.position.y, m.position.x) - (PHI - PI / 2); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
  P.ouvrirDedans = d => { interne.forEach(f => f(d)); tiges.forEach(m => m.visible = d < .01 || devant(m) > d); };
  P.couper = d => coupes[0](d) || coupes[1](Math.max(0, d * 1.12 - .02)); P.grad = grad; P.barreaux = barreaux; P.bobine = bobine; P.racine = racine;
  return P;
}
