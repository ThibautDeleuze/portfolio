/* Le bestiaire : tout est dessiné en vectoriel, à chaque image, selon le défilement. */
const C = { encre:'#0d0a1f', bleu:'#1f6bff', outremer:'#1410a8', acide:'#d2f000', rose:'#ff8cc6', lilas:'#f3b8ee', rouge:'#ff2b3d', vert:'#00a066', sapin:'#00564f', orange:'#ff8a1f', cyan:'#19bfd0', blanc:'#fff' };
const RAYURES = false;                                  // true : remet les zébrures partout
const PAL = {
  rose:   { f:'main', peau:C.rose,   raie:C.sapin,    crin:C.blanc, joue:C.rouge, iris:C.vert },
  rouge:  { f:'main', peau:C.rouge,  raie:C.encre,    crin:C.acide, joue:C.rose,  iris:C.cyan },
  orange: { f:'main', peau:C.orange, raie:C.outremer, crin:C.blanc, joue:C.rouge, iris:C.rouge },
  bleu:   { f:'fleche', peau:C.bleu, raie:C.encre,    crin:C.acide, joue:C.cyan,  iris:C.acide },
  cyan:   { f:'fleche', peau:C.cyan,  raie:C.outremer, crin:C.blanc, joue:C.blanc, iris:C.acide },
  nuit:   { f:'fleche', peau:C.outremer, raie:C.bleu, crin:C.acide, joue:C.bleu, iris:C.acide }
};
const TAU = Math.PI * 2;
function poly(c, pts, f) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); }
/* rayure effilée, comme découpée au ciseau */
function lame(c, x0, y0, cx, cy, x1, y1, e, f) { c.beginPath(); c.moveTo(x0, y0 - e / 2); c.quadraticCurveTo(cx, cy - e / 2, x1, y1); c.quadraticCurveTo(cx, cy + e / 2, x0, y0 + e / 2); c.closePath(); c.fillStyle = f; c.fill(); }
function zebre(...a) { if (RAYURES) lame(...a); }
function rond(c, x, y, r, f) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); }
function etoile(c, x, y, r, f) { c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2, b = a + Math.PI / 2; if (!i) c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.quadraticCurveTo(x, y, x + Math.cos(b) * r, y + Math.sin(b) * r); } c.fillStyle = f; c.fill(); }

/* ---------- visage commun, posé sur la paume ou sur le curseur ---------- */
function visage(c, p, o, k = 1) {
  const main = p.f === 'main', v = o.ouvre;
  c.save(); c.rotate(o.face || 0); c.scale(k, k);
  for (const g of [-1, 1]) {
    const X = g * 50, Y = -22, dx = o.rx * 9, dy = o.ry * 7;
    c.beginPath();
    if (main) { c.moveTo(X - 44, Y + 4); c.quadraticCurveTo(X, Y - 58, X + 44, Y + 4); c.quadraticCurveTo(X, Y + 40, X - 44, Y + 4); c.fillStyle = C.blanc; }
    else { c.roundRect(X - 40, Y - 34, 80, 66, 9); c.fillStyle = C.encre; }
    c.fill(); rond(c, X + dx, Y + dy, 24, p.iris);
    if (main) { rond(c, X + dx, Y + dy, 17, C.encre); etoile(c, X + dx * 1.2, Y + dy * 1.2, 15, C.blanc); lame(c, X - g * 34, Y - 40, X, Y - 74, X + g * 46, Y - 34, 13, p.raie); }
    else { c.fillStyle = C.encre; c.fillRect(X + dx * 1.2 - 5, Y - 16 + dy, 10, 32); }
    if (main) { c.fillStyle = p.joue; c.beginPath(); c.ellipse(g * 82, 34, 19, 12, 0, 0, TAU); c.fill(); }
    else { c.fillStyle = p.joue; c.fillRect(g * 78 - 14, 24, 28, 12); }
  }
  const h = 12 + v * 62, m = new Path2D();             // bouche
  if (main) { m.moveTo(-50, 36); m.quadraticCurveTo(0, 54, 50, 36); m.quadraticCurveTo(44, 42 + h, 0, 46 + h); m.quadraticCurveTo(-44, 42 + h, -50, 36); }
  else m.rect(-44, 42, 88, h);
  c.fillStyle = C.encre; c.fill(m); c.save(); c.clip(m);
  c.fillStyle = C.acide; c.beginPath(); c.ellipse(0, 52 + h, 26, 8 + v * 22, 0, 0, TAU); c.fill();
  c.fillStyle = C.blanc; if (main) { c.beginPath(); c.moveTo(-50, 30); c.lineTo(50, 30); c.quadraticCurveTo(0, 74, -50, 30); c.fill(); } else for (let i = 0; i < 4; i++) c.fillRect(-42 + i * 22, 36, 18, 8 + v * 14);
  c.restore(); c.restore();
}
/* manche qui prolonge le poignet ou la queue du curseur */
function manche(c, p, y0, L, l, decal) {
  if (L <= 0) return;
  for (const [f, e] of [[p.crin, 31], [C.encre, 14]]) { c.fillStyle = f; c.fillRect(-l - e, y0, (l + e) * 2, L); }   // double contour
  c.save(); c.beginPath(); c.rect(-l, y0, l * 2, L); c.clip(); c.fillStyle = p.peau; c.fillRect(-l, y0, l * 2, L);
  for (let y = y0 - 60 + ((decal || 0) % 104), i = 0; y < y0 + L + 60; y += 52, i++) { const g = i % 2 ? 1 : -1; zebre(c, g * (l + 16), y, 0, y - 30, -g * l * .8, y + 16, 34, p.raie); }
  c.restore();
}
/* ---------- la main. index : 0 ouverte, 1 doigt pointé ---------- */
function geoIndex(o) { const x = o.index || 0; return { x: -94, y: -52, a: (-.24 * (1 + (o.ecart || 0)) + Math.sin(o.vague || 0) * .07) * (1 - x), L: (200 + x * 66) * (1 - (o.plie || 0) * .4) }; }
function main(c, p, o) {
  const x = o.index || 0, pl = o.plie || 0, ec = o.ecart || 0, doigts = [];
  if (o.bras) manche(c, p, 190, 50 + o.bras, 66, o.decal);
  const doigt = (bx, by, a, L, w, i) => { const q = new Path2D(); q.roundRect(-w / 2, -L, w, L + 60, w / 2); doigts.push({ bx, by, a, L, w, i, q }); };
  const v = i => Math.sin((o.vague || 0) + i * .8) * .07, ix = geoIndex(o);
  // le doigt qui se tend est l'index, voisin du pouce ; majeur en tête, les trois autres se replient avant
  [[33, -78, .08, 194, 66, 1.4], [95, -50, .24, 170, 62, 1.25], [-33, -78, -.08, 198, 66, 1.6]].forEach(([bx, by, a, L, w, vite], n) => {
    const i = [2, 3, 1][n], rep = Math.min(1, x * vite) * .68; doigt(bx, by, (a * (1 + ec) + v(i)) * (1 - x), L * (1 - pl * .4) * (1 - rep), w, i);
  });
  doigt(ix.x, ix.y, ix.a, ix.L, 64, 0);
  doigt(-104, 74, -1.05 - ec * .4 + v(4) + x * .5, 176 * (1 - x * .3) * (1 - pl * .25), 68, 1);
  const q = new Path2D('M-128 -58Q0 -112 127 -56C146 40 138 130 72 206H-72C-140 150 -150 50 -128 -58Z');
  const chaque = f => doigts.forEach(d => { c.save(); c.translate(d.bx, d.by); c.rotate(d.a); f(d); c.restore(); });
  // double contour, comme le curseur : toute la silhouette d'abord, le remplissage ensuite
  c.lineJoin = 'miter'; c.miterLimit = 6;
  for (const [f, l] of [[p.crin, 62], [C.encre, 28]]) { c.strokeStyle = f; c.lineWidth = l; chaque(d => c.stroke(d.q)); c.stroke(q); }
  chaque(({ q, L, w, i }) => {
    c.fillStyle = p.peau; c.fill(q); c.clip(q);
    c.strokeStyle = C.encre; c.lineWidth = 12; c.stroke(q);          // sépare les doigts
    for (let y = -L + 78, k = i; y < 20; y += 30, k++) { const g = k % 2 ? 1 : -1; zebre(c, g * (w / 2 + 6), y - 4, 0, y - 20, -g * w * .3, y + 8, 19, p.raie); }
    c.globalAlpha = .3; c.fillStyle = C.blanc; c.beginPath(); c.roundRect(-11, -L + 15, 22, 27, 11); c.fill(); c.globalAlpha = 1;   // ongle discret
  });
  c.fillStyle = p.peau; c.fill(q); c.save(); c.clip(q);
  for (const g of [-1, 1]) for (let i = 0; i < 3; i++) zebre(c, g * 150, 74 + i * 38, g * 100, 70 + i * 36, g * (62 - i * 4), 102 + i * 30, 23, p.raie);
  c.restore();
  c.save(); c.translate(0, 26); visage(c, p, o, 1.08); c.restore();
}

/* ---------- les curseurs ---------- */
function contour(c, q, p, o) { c.lineJoin = 'miter'; c.miterLimit = 6; c.strokeStyle = p.crin; c.lineWidth = 62; c.stroke(q); c.strokeStyle = C.encre; c.lineWidth = 28; c.stroke(q); c.fillStyle = p.peau; c.fill(q); }
function fleche(c, p, o) {
  const q = new Path2D('M0 -290L192 172L64 128V250H-64V128L-192 172Z');
  manche(c, p, 240, o.bras || 0, 64, o.decal); contour(c, q, p, o);
  c.save(); c.clip(q);
  for (const g of [-1, 1]) for (let i = 0; i < 6; i++) { const y = -190 + i * 62, X = (y + 290) * .416; zebre(c, g * (X + 26), y + 26, g * X * .7, y - 4, g * Math.max(4, X * .36 + (i > 2 ? 34 : 0)), y + 14, 24, p.raie); }
  for (let i = 0; i < 3; i++) zebre(c, (i % 2 ? 1 : -1) * 76, 160 + i * 36, 0, 140 + i * 36, (i % 2 ? -1 : 1) * 44, 170 + i * 36, 22, p.raie);
  c.restore(); c.save(); c.translate(0, 34); visage(c, p, o, .92); c.restore();
}
function perso(c, x, y, s, rot, p, o) { o = Object.assign({ ouvre: 0, crin: 0, rx: 0, ry: 0 }, o); c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * (o.miroir ? -1 : 1), s); ({ main, fleche })[p.f](c, p, o); c.restore(); }
/* place un personnage par le bout de son doigt ou de sa pointe */
function boutDe(p, o) { if (p.f !== 'main') return [0, -370]; const g = geoIndex(o), L = g.L + 31; return [g.x + Math.sin(g.a) * L, g.y - Math.cos(g.a) * L]; }
function parLeBout(c, tx, ty, s, rot, p, o) { const [bx, by] = boutDe(p, o), C0 = Math.cos(rot), S0 = Math.sin(rot); perso(c, tx - (bx * C0 - by * S0) * s, ty - (bx * S0 + by * C0) * s, s, rot, p, o); }

/* Corps rayé : pts espacés régulièrement, dessinés dans l'ordre pour que les boucles passent dessus */
function ruban(c, pts, larg, p, contour, i0 = 0, i1 = pts.length - 1, pas = 6) {
  const nor = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [-(b.y - a.y) / l, (b.x - a.x) / l]; };
  const at = (s, k) => { const i = Math.min(pts.length - 2, Math.max(0, Math.floor(s))), f = s - i, n = nor(i), m = nor(i + 1), w = larg(s) / 2 * k; return [pts[i].x + (pts[i + 1].x - pts[i].x) * f + (n[0] + (m[0] - n[0]) * f) * w, pts[i].y + (pts[i + 1].y - pts[i].y) * f + (n[1] + (m[1] - n[1]) * f) * w]; };
  i0 = Math.max(0, Math.floor(i0)); i1 = Math.min(pts.length - 1, Math.floor(i1));
  for (let i = i0; i < i1; i++) {
    const e = 1 + 14 / Math.max(14, larg(i));
    if (contour) poly(c, [at(i - .1, -e), at(i + 1, -e), at(i + 1, e), at(i - .1, e)], contour);
    poly(c, [at(i - .3, -1), at(i + 1.05, -1), at(i + 1.05, 1), at(i - .3, 1)], p.peau);
    if (RAYURES && i % pas === 0 && i - pas > i0) {                 // chevron courbe
      const q = [], r = [], cote = (i / pas) % 2 ? 1 : -1;
      for (let k = -1; k <= 1.001; k += .25) { const b = i - 3.2 + 2 * (1 - k * k), ep = .9 + .6 * k * cote; q.push(at(b - ep, k)); r.unshift(at(b + ep, k)); }
      poly(c, q.concat(r), p.raie);
    }
  }
}
/* bras souple avec le même double contour que la main et le curseur ; s : échelle du personnage */
function bras(c, pts, larg, p, s, pas) {
  for (const [f, e] of [[p.crin, 62], [C.encre, 28]]) ruban(c, pts, i => larg(i) + e * s, { peau: f, raie: f }, null, 0, pts.length, pas);
  ruban(c, pts, larg, p, null, 0, pts.length, pas);
}
function espacer(src, d = 8) {                       // rééchantillonne à pas constant
  const out = [src[0]]; let r = d;
  for (let i = 1; i < src.length; i++) { let a = src[i - 1], b = src[i], l = Math.hypot(b.x - a.x, b.y - a.y), t = 0; while (l - t >= r) { t += r; const f = t / l; out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, u: a.u + (b.u - a.u) * f }); r = d; } r -= l - t; }
  return out;
}
