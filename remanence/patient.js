/* Le patient : un corps allongé sur le dos (tête en z = 0, visage vers +y) et un cerveau qui s'allume. Tout est calculé, rien n'est mesuré. */
import * as THREE from 'three';
const { hypot, min, max, sqrt } = Math, borne = v => max(0, min(1, v));
const fond = (a, b, k) => { const h = max(k - Math.abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };      // union adoucie
const ell = (c, r) => (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], n = hypot(a, b, d), m = hypot(a / r[0], b / r[1], d / r[2]); return m ? n * (n - 1) / m : -r[0]; };
const os = (a, b, r, s = r) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; return (x, y, z) => { const t = borne(((x - a[0]) * v[0] + (y - a[1]) * v[1] + (z - a[2]) * v[2]) / l); return sqrt((x - a[0] - v[0] * t) ** 2 + (y - a[1] - v[1] * t) ** 2 + (z - a[2] - v[2] * t) ** 2) - r - (s - r) * t; }; };
const unir = l => (x, y, z) => { let d = l[0][0](x, y, z); for (let i = 1; i < l.length; i++) d = fond(d, l[i][0](x, y, z), l[i][1]); return d; };
/* la moitié x > 0 suffit : le corps est symétrique */
const tronc = unir([
  [ell([0, -.045, -.022], [.076, .096, .102])], [ell([0, -.012, .045], [.058, .068, .072]), .03], [os([0, .05, .012], [0, .073, .043], .008, .012), .014], [os([0, .032, .1], [.012, .032, .1], .022), .035], [ell([0, .052, .073], [.022, .013, .013]), .014], [ell([.079, -.045, .022], [.009, .018, .03]), .008],
  [os([0, -.062, .07], [0, -.06, .22], .054, .06), .04], [os([0, -.06, .265], [.15, -.062, .275], .062, .056), .07], [ell([0, -.042, .42], [.168, .104, .21]), .07], [ell([0, -.05, .64], [.138, .09, .19]), .08], [ell([0, -.052, .82], [.163, .098, .12]), .08],
  [os([.088, -.056, .88], [.092, -.064, 1.22], .083, .054), .04], [os([.092, -.064, 1.22], [.088, -.09, 1.6], .053, .035), .03], [ell([.092, -.082, 1.34], [.05, .052, .12]), .04], [os([.088, -.1, 1.63], [.108, .06, 1.675], .034, .024), .03]]);
const bras = unir([[os([.2, -.062, .28], [.252, -.085, .56], .047, .036)], [os([.252, -.085, .56], [.238, -.075, .82], .037, .025), .02], [ell([.232, -.07, .9], [.018, .034, .062]), .03], [os([.226, -.045, .86], [.212, -.03, .915], .011, .009), .012]]);

/* du champ de distance à une surface lisse (surface nets, sommets ramenés sur la surface) */
function peau(f, X, Y, Z) {
  const nx = X.length, ny = Y.length, nz = Z.length, V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), k = (i, j, l) => (l * ny + j) * nx + i, pos = [], nor = [], uv = [], idx = [], e = .0015;
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[k(i, j, l)] = f(X[i], Y[j], Z[l]);
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = 0, x = 0, y = 0, z = 0; const v = q => V[k(i + (q & 1), j + (q >> 1 & 1), l + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const m = v(q), n = v(q | b); if (m < 0 !== n < 0) { const t = m / (m - n); x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); s++; } }
    if (!s) continue; let p = [X[i] + x / s * (X[i + 1] - X[i]), Y[j] + y / s * (Y[j + 1] - Y[j]), Z[l] + z / s * (Z[l + 1] - Z[l])], g;
    for (let n = 0; n < 2; n++) { const d = f(...p); g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]; const m = hypot(...g) || 1; g = g.map(a => a / m); p = p.map((a, i) => a - g[i] * d * .8); }
    id[k(i, j, l)] = pos.length / 3; pos.push(...p); nor.push(...g); uv.push(0, 0);
  }
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const m = V[k(i, j, l)] < 0; const face = (a, b, c, d) => { if (min(a, b, c, d) >= 0) idx.push(a, b, c, a, c, d); };
    if (m !== V[k(i + 1, j, l)] < 0) face(id[k(i, j, l)], id[k(i, j - 1, l)], id[k(i, j - 1, l - 1)], id[k(i, j, l - 1)]);
    if (m !== V[k(i, j + 1, l)] < 0) face(id[k(i, j, l)], id[k(i - 1, j, l)], id[k(i - 1, j, l - 1)], id[k(i, j, l - 1)]);
    if (m !== V[k(i, j, l + 1)] < 0) face(id[k(i, j, l)], id[k(i - 1, j, l)], id[k(i - 1, j - 1, l)], id[k(i, j - 1, l)]);
  }
  for (let i = 0; i < idx.length; i += 3) {                          // toutes les faces regardent dehors
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], u = [0, 1, 2].map(o => pos[b + o] - pos[a + o]), w = [0, 1, 2].map(o => pos[c + o] - pos[a + o]);
    if ((u[1] * w[2] - u[2] * w[1]) * nor[a] + (u[2] * w[0] - u[0] * w[2]) * nor[a + 1] + (u[0] * w[1] - u[1] * w[0]) * nor[a + 2] < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); return G;
}
const suite = (a, b, h) => { const r = []; for (let v = a; v < b + h; v += h) r.push(v); return r; };
export function creerCorps(etiquette) {
  const mat = () => etiquette({}), g = new THREE.Group(), sym = f => (x, y, z) => f(Math.abs(x), y, z);
  g.add(new THREE.Mesh(peau(sym(tronc), suite(-.24, .24, .008), suite(-.17, .11, .008), [...suite(-.14, .24, .006), ...suite(.26, 1.74, .014)]), mat()));
  for (const s of [1, -1]) { const m = new THREE.Mesh(peau((x, y, z) => bras(x * s, y, z), s > 0 ? suite(.13, .31, .01) : suite(-.31, -.13, .01), suite(-.15, .01, .01), suite(.21, 1, .014)), mat()); g.add(m); }
  return g;
}

/* ---------- le cerveau : plis dessinés dans le shader, couleurs d'une carte d'activité ---------- */
const bruit = `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bru(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z) * 2. - 1.; }
float plis(vec3 p, float fin){ vec3 q = p * 88.; if (fin > .5) q = p * vec3(30., 230., 40.); else q += 1.1 * vec3(bru(p * 58.), bru(p * 58. + 7.), bru(p * 58. + 19.)); return abs(bru(q)); }`;
export function creerCerveau() {
  const g = new THREE.Group(), u = { t: { value: 0 }, balaye: { value: 0 }, voile: { value: 0 } };
  const libre = { libre: true }, mat = new THREE.ShaderMaterial({ userData: libre, uniforms: u, transparent: true,
    vertexShader: `${bruit} attribute float zone; varying vec3 vP, vN, vV; varying float vZ; void main(){ vZ = zone; vec3 p = position; float s = smoothstep(0., .3, plis(p, zone)); p += normal * (s - .8) * .0028; vP = p; vN = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(p, 1.); vV = m.xyz; gl_Position = projectionMatrix * m; gl_Position.z = (gl_Position.z / gl_Position.w * .02 - .97) * gl_Position.w; }`,
    fragmentShader: `${bruit} uniform float t, balaye, voile; varying vec3 vP, vN, vV; varying float vZ;
vec3 gamme(float x){ x = clamp(x, 0., 1.); vec3 c = mix(vec3(.13,.1,.42), vec3(.1,.32,.95), smoothstep(0., .2, x)); c = mix(c, vec3(.0,.82,.9), smoothstep(.18, .36, x)); c = mix(c, vec3(.2,.9,.38), smoothstep(.36, .52, x)); c = mix(c, vec3(1.,.88,.12), smoothstep(.52, .68, x)); c = mix(c, vec3(.91,.1,.14), smoothstep(.7, .86, x)); return mix(c, vec3(1.,.3,.5), smoothstep(.95, 1.15, x)); }
float foyer(vec3 c, float r, float k){ vec3 q = vec3(abs(vP.x), vP.yz) - c; float vu = smoothstep(0., .25, balaye * 1.35 - (.5 + c.z / .14) ); return exp(-dot(q, q) / (r * r)) * (.72 + .28 * sin(t * (.7 + k * .13) + k * 2.1)) * vu; }
void main(){
  float n = plis(vP, vZ), creux = smoothstep(.02, .2, n), f = .1 + .1 * bru(vP * 38. + t * .12);
  f += foyer(vec3(.045, .062, -.012), .03, 0.) * .95 + foyer(vec3(.055, .018, -.036), .024, 1.) * .8 + foyer(vec3(.062, .012, .026), .026, 2.) * 1. + foyer(vec3(.035, -.07, -.004), .03, 3.) * .9 + foyer(vec3(.05, -.032, -.034), .023, 4.) * .62 + foyer(vec3(.06, .04, .018), .018, 5.) * .55 + foyer(vec3(.03, -.055, .045), .022, 6.) * .5;
  float bas = .5 - vP.z / .14, front = balaye * 1.12 - .06, lu = smoothstep(-.01, .01, front - (1. - bas));
  vec3 N = normalize(vN), V = normalize(-vV); float face = abs(dot(N, V)); vec3 c = gamme(f) * (.55 + .55 * face); c = mix(c * .16, c, creux);
  vec3 eteint = mix(vec3(.05,.1,.085), vec3(.62,.68,.62), (1. - creux) * .55 + pow(1. - face, 3.) * .5); c = mix(eteint, c, lu);
  float trait = exp(-pow((front - (1. - bas)) / .014, 2.)) * step(.01, balaye) * step(balaye, .99); c = mix(c, vec3(1.,.95,.88), trait);
  gl_FragColor = vec4(c, voile); }` });
  const lobe = (r, c, n, zone, bas = 1) => { const G = new THREE.SphereGeometry(1, n, n * .7 | 0), p = G.attributes.position, q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); if (q.z > 0) q.z *= bas; p.setXYZ(i, q.x * r[0] + c[0], q.y * r[1] + c[1], q.z * r[2] + c[2]); } G.computeVertexNormals(); G.setAttribute('zone', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(zone), 1)); const m = new THREE.Mesh(G, mat); m.layers.set(1); m.frustumCulled = false; m.renderOrder = 3; g.add(m); };
  for (const s of [-1, 1]) { lobe([.036, .083, .062], [s * .032, 0, 0], 110, 0, .62); lobe([.021, .046, .023], [s * .043, .014, .031], 60, 0); lobe([.027, .029, .021], [s * .021, -.052, .045], 50, 1); }
  lobe([.011, .013, .04], [0, -.024, .062], 24, 1);
  /* halo et plan de coupe */
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createRadialGradient(64, 64, 8, 64, 64, 64); d.addColorStop(0, 'rgba(90,200,255,.5)'); d.addColorStop(.45, 'rgba(110,90,255,.2)'); d.addColorStop(1, 'rgba(60,60,255,0)'); x.fillStyle = d; x.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(.42); halo.layers.set(1); halo.renderOrder = 1; g.add(halo);
  const plan = new THREE.Group(), pm = new THREE.MeshBasicMaterial({ userData: libre, color: 0xe81a24, transparent: true, depthWrite: false, side: THREE.DoubleSide }), pd = pm.clone(); plan.add(new THREE.Mesh(new THREE.RingGeometry(.212, .216, 96), pm), new THREE.Mesh(new THREE.CircleGeometry(.212, 96), pd)); plan.children.forEach(m => m.layers.set(1)); g.add(plan);
  g.poser = (temps, balaye, voile) => { g.visible = voile > .01; u.t.value = temps; u.balaye.value = balaye; u.voile.value = voile; halo.material.opacity = voile * balaye * (.8 + .2 * Math.sin(temps * .9)); const p = Math.sin(borne(balaye) * Math.PI) ** .4 * voile; plan.visible = p > .02; pm.opacity = p * .95; pd.opacity = p * .13; plan.position.z = .5 * .14 - (1 - (1 - (balaye * 1.12 - .06))) * .14; };
  return g;
}
