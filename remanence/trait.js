/* Rendu au trait. 1re passe : normale, numéro de pièce et remplissage. 2e passe : une ligne partout où l'un d'eux change. */
import * as THREE from 'three';
const sommet = `varying vec3 vN; varying vec2 vU; flat varying float vI; uniform float piece;
void main(){ vU = uv; vI = piece; vec3 objectNormal = normal, transformed = position;
#ifdef USE_INSTANCING
  vI = piece + float(gl_InstanceID); objectNormal = mat3(instanceMatrix) * objectNormal; transformed = (instanceMatrix * vec4(transformed, 1.)).xyz;
#endif
  vN = normalize(normalMatrix * objectNormal); gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.); }`;
const point = `varying vec3 vN; varying vec2 vU; flat varying float vI; uniform float acc, plat, seuil, masque; uniform sampler2D motif;
void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float m = 0., f = acc;
#ifdef MOTIF
  vec4 t = texture2D(motif, vU); if (masque > .5) { if (t.a < .5) discard; } else { m = step(seuil, t.r) * .5; if (plat < 0.) f *= m * 2.; }
#endif
  gl_FragColor = vec4(n.xy, vI + m, max(plat, 0.) + f); }`;
const compose = `uniform sampler2D tG; uniform highp sampler2D tD; uniform vec2 pas, cale; uniform float pres, loin; uniform vec3 fond, trait, vif; varying vec2 vU;
float prof(vec2 u){ float z = texture2D(tD, u).r * 2. - 1.; return 2. * pres * loin / (loin + pres - z * (loin - pres)); }
float ecart(vec4 a, vec4 b){ if (max(a.a, b.a) > 1.5) return 0.; float i = step(.75, abs(a.b - b.b)), m = step(.25, abs(a.b - b.b)) * .72; vec3 p = vec3(a.xy, sqrt(max(0., 1. - dot(a.xy, a.xy)))), q = vec3(b.xy, sqrt(max(0., 1. - dot(b.xy, b.xy)))); return max(max(i, m), a.b > .5 && b.b > .5 ? smoothstep(.1, .2, 1. - dot(p, q)) : 0.); }
void main(){
  vec4 g[9]; float d[9]; for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) { vec2 u = vU + cale + vec2(float(i) - 1., float(j) - 1.) * pas; g[j * 3 + i] = texture2D(tG, u); d[j * 3 + i] = prof(u); }
  float e = 0.; e += max(ecart(g[0], g[4]), ecart(g[1], g[3])); e += max(ecart(g[1], g[5]), ecart(g[2], g[4])); e += max(ecart(g[3], g[7]), ecart(g[4], g[6])); e += max(ecart(g[4], g[8]), ecart(g[5], g[7])); e = min(1., e * .42);
  float c = d[4], l = max(abs(d[3] + d[5] - 2. * c), abs(d[1] + d[7] - 2. * c)) / min(c, min(min(d[3], d[5]), min(d[1], d[7])));
  vec4 o = g[4]; if (o.a < 1.5 && o.b > .5) e = max(e, smoothstep(.012, .024, l));
  float plein = step(.5, o.b); vec3 f = mix(fond, vec3(1.), .05 + .035 * o.y); f = mix(f, vif, clamp(o.a, 0., 1.) * step(o.a, 1.5)); vec3 r = mix(f, trait, e); float a = max(plein, e);
  if (o.a > 1.5) { float b = 0.; for (int i = 1; i < 9; i += 2) b = max(b, step(.75, abs(g[i].b - o.b)) * step(1.5, g[i].a)); r = o.a > 4.5 ? trait : o.a > 3.5 ? vif : mix(mix(trait, vif, o.a - 2.), fond, b * .8); a = 1.; }
  gl_FragColor = vec4(r * a, a); gl_FragDepth = plein > .5 ? texture2D(tD, vU + cale).r : 1.; }`;

export function creerTrait(rendu, racine) {
  let n = 1; const blanc = new THREE.Texture();
  racine.traverse(m => {
    if (!m.isMesh || m.layers.mask === 2) return; const s = m.material; if (s.userData.libre) { m.layers.set(1); return; }
    const u = s.userData, mat = new THREE.ShaderMaterial({ vertexShader: sommet, fragmentShader: point, side: THREE.DoubleSide, blending: THREE.NoBlending, defines: s.map ? { MOTIF: 1 } : {}, uniforms: { piece: { value: n }, acc: u.acc ??= { value: 0 }, plat: { value: u.plat ?? 0 }, seuil: { value: u.seuil ?? .3 }, masque: { value: u.masque ? 1 : 0 }, motif: { value: s.map || blanc } } });
    m.material = mat; n += m.isInstancedMesh ? m.count : 1;
  });
  const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: compose, blending: THREE.NoBlending, depthFunc: THREE.AlwaysDepth, uniforms: { tG: { value: cible.texture }, tD: { value: cible.depthTexture }, pas: { value: new THREE.Vector2() }, cale: { value: new THREE.Vector2() }, pres: { value: .2 }, loin: { value: 60 }, fond: { value: new THREE.Color() }, trait: { value: new THREE.Vector3(.945, .937, .902) }, vif: { value: new THREE.Vector3(.91, .1, .14) } } });
  const ecran = new THREE.Scene(), plan = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), fixe = new THREE.Camera(), noir = new THREE.Color(0); plan.frustumCulled = false; ecran.add(plan);
  return {
    tailler(w, h, pr) { const k = pr > 1 ? 1 : 2, W = Math.floor(w * pr) * k, H = Math.floor(h * pr) * k, d = Math.max(1, Math.round(pr * k * .42)); mat.uniforms.cale.value.set(k > 1 ? .5 / W : 0, k > 1 ? .5 / H : 0); cible.setSize(W, H); mat.uniforms.pas.value.set(d / W, d / H); },
    rendre(scene, camera, fond) {
      const u = mat.uniforms; u.pres.value = camera.near; u.loin.value = camera.far; u.fond.value.copy(fond).convertLinearToSRGB();
      rendu.autoClear = false; camera.layers.set(0); rendu.setRenderTarget(cible); rendu.setClearColor(noir, 0); rendu.clear(); rendu.render(scene, camera);
      rendu.setRenderTarget(null); rendu.clear(); rendu.render(ecran, fixe); camera.layers.set(1); rendu.render(scene, camera);
    }
  };
}
