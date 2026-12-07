// UV lamp state + materials for hidden (UV-only) evidence decals.
import * as THREE from 'three';

export const UV = {
  pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1),
  cos: Math.cos(0.36), on: 0, range: 6, boost: false,
};
export const uvUniforms = {
  uLampPos: { value: UV.pos }, uLampDir: { value: UV.dir }, uLampCos: { value: UV.cos },
  uLampOn: { value: 0 }, uRange: { value: UV.range }, uTime: { value: 0 },
};
export function syncUV(dt) {
  uvUniforms.uLampOn.value = UV.on;
  UV.cos = Math.cos(UV.boost ? 0.46 : 0.36);
  uvUniforms.uLampCos.value = UV.cos;
  uvUniforms.uTime.value += dt;
}

// how strongly the lamp currently lights a world position (0..1)
const tmp = new THREE.Vector3();
export function uvExposure(p) {
  if (UV.on < 0.5) return 0;
  tmp.copy(p).sub(UV.pos);
  const d = tmp.length();
  if (d > UV.range || d < 1e-4) return 0;
  const c = tmp.divideScalar(d).dot(UV.dir);
  const cone = THREE.MathUtils.smoothstep(c, UV.cos, UV.cos + 0.05);
  return cone * (1 - THREE.MathUtils.smoothstep(d, UV.range * 0.6, UV.range)) * UV.on;
}

// decal that glows only inside the UV cone (or stays faintly once discovered)
export function uvMaterial(tex, color = '#c58bff') {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { ...uvUniforms, map: { value: tex }, uCol: { value: new THREE.Color(color) }, uFound: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vW;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uCol; uniform vec3 uLampPos; uniform vec3 uLampDir; uniform float uLampCos; uniform float uLampOn; uniform float uRange; uniform float uFound; uniform float uFlash; uniform float uTime;
      varying vec2 vUv; varying vec3 vW;
      void main(){
        vec4 t = texture2D(map, vUv);
        vec3 L = vW - uLampPos; float d = length(L);
        float c = dot(L / max(d, 1e-4), uLampDir);
        float cone = smoothstep(uLampCos, uLampCos + 0.05, c) * (1.0 - smoothstep(uRange * 0.6, uRange, d)) * uLampOn;
        float vis = max(cone, uFound * 0.5) + uFlash;
        float a = t.a * clamp(vis, 0.0, 1.0);
        vec3 col = mix(uCol, vec3(1.0), 0.3 * cone) * (1.7 + 0.35 * sin(uTime * 6.0 + vW.x * 9.0) * cone);
        gl_FragColor = vec4(col, min(1.0, a * 1.15));
        #include <colorspace_fragment>
      }`,
  });
}

export function uvDecal(tex, w, h, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), uvMaterial(tex, color));
  m.renderOrder = 3;
  m.userData.disposable = true;
  return m;
}
