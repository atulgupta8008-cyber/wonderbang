// The look of the town: flat inks on paper, with shadows made of printed dots, like a newspaper photo.
import * as THREE from 'three';

export const INK = { blue: '#2323e6', pink: '#ff5fa8', yellow: '#ffd83a', white: '#ffffff', night: '#12103f', orange: '#ff6a3d', lilac: '#b9aeff', mint: '#35cf9a', paper: '#eceaff' };
export const shared = {
  uInk: { value: new THREE.Color('#3a35e8') }, // the colour of the shadow dots, multiplied over the base colour
  uCell: { value: 6 }, // dot spacing in device pixels
  uDark: { value: 0 }, // 0 day, 1 no light at all
  uGlow: { value: 0 }, // windows and lamps
  uTint: { value: new THREE.Color('#ffffff') }, uTintBy: { value: 0 }, // snow, scorching heat
  uTime: { value: 0 },
  uBeat: { value: new THREE.Vector2() }, // things on planets bob to the music: odd ones and even ones take turns
  uPeek: { value: new THREE.Vector4() }, // a hole in whatever is between you and the camera: x, y, radius in pixels, and how far away you are
};

/**
 * One material for everything. glow: parts marked aGlow = 1 light up at night.
 * dance: how far the model's feet are below its middle, for things that bob to the beat.
 * land: { key, uniforms, colour } paints the ground from where it is on the planet, in the shader variable vLand.
 * part: vertex colours come from the model; per-object colour only applies where aHue = 1.
 */
export function ink({ color = '#ffffff', tintable = true, sway = false, wobble = false, double = false, dance = null, land = null, peek = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ color, vertexColors: false, side: double ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, land?.uniforms, dance !== null ? { uFeet: { value: dance } } : null);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aCol; attribute float aHue; attribute float aGlow; varying vec3 vCol; varying float vHue; varying float vGlow; uniform float uTime;
        ${dance !== null ? 'uniform vec2 uBeat; uniform float uFeet; attribute float aOdd;' : ''} ${land ? 'varying vec3 vLand;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCol = aCol; vHue = aHue; vGlow = aGlow; ${land ? 'vLand = position;' : ''}
        ${dance !== null ? 'float bob = aOdd < .5 ? uBeat.x : uBeat.y; transformed.y = (transformed.y + uFeet) * (1. - bob * .11) - uFeet; transformed.xz *= 1. + bob * .06;' : ''}
        ${sway ? 'vec4 root = instanceMatrix * vec4(0.,0.,0.,1.); float bend = transformed.y * transformed.y * .012; transformed.x += sin(uTime * 1.3 + root.x) * bend; transformed.z += cos(uTime * 1.1 + root.z) * bend;' : ''}
        ${wobble ? 'float ph = float(gl_InstanceID); transformed *= 1. + .09 * sin(uTime * 3.1 + ph + position.y * 4.) + .07 * sin(uTime * 2.3 + ph * 2. + position.x * 5.);' : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vCol; varying float vHue; varying float vGlow; uniform vec3 uInk; uniform float uCell; uniform float uDark; uniform float uGlow; uniform vec3 uTint; uniform float uTintBy;
        ${peek ? 'uniform vec4 uPeek;' : ''} ${land ? `varying vec3 vLand; ${land.head}` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(vCol, diffuseColor.rgb, vHue);
        ${peek ? 'if (uPeek.z > 0. && vViewPosition.z < uPeek.w) { float q = length(gl_FragCoord.xy - uPeek.xy) / uPeek.z; if (q < 1.) { vec2 h = fract(mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / (uCell * 1.6)) - .5; if (length(h) < (1. - q * q) * 1.1) discard; } }' : ''}
        ${land ? land.colour : ''}
        ${tintable ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uTint, uTintBy * (1. - vGlow));' : ''}`)
      .replace('#include <opaque_fragment>', `
        vec3 base = diffuseColor.rgb;
        float lit = dot(outgoingLight, vec3(.3333)) / max(.001, dot(base, vec3(.3333)));
        float shade = clamp(1. - lit, 0., 1.);
        // By starlight you still see shapes: upward and near faces catch a little, the rest goes under.
        float faint = clamp(dot(normal, vec3(-.45, .7, .55)), 0., 1.);
        shade = mix(shade, mix(.97, .5, faint), uDark);
        base = mix(base, base * vec3(.42, .42, .8), uDark);
        vec2 g = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / uCell;
        float d = length(fract(g) - .5), r = sqrt(shade) * .74, aa = .9 / uCell;
        float dot1 = smoothstep(r + aa, r - aa, d);
        vec3 inked = base * uInk;
        outgoingLight = mix(base, inked, dot1);
        outgoingLight = mix(outgoingLight, vec3(1., .78, .12), vGlow * uGlow);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `ink${tintable}${sway}${wobble}${dance !== null}${peek}${land?.key || ''}`;
  return m;
}

/** Joins simple shapes into one model. Each part: { geo, color, hue (takes the object's own colour), glow, at, turn, scale }. */
export function model(parts) {
  const pos = [], nor = [], col = [], hue = [], glow = [];
  const c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    m.compose(new THREE.Vector3(...(p.at || [0, 0, 0])), q.setFromEuler(e.set(...(p.turn || [0, 0, 0]))), new THREE.Vector3(...(p.scale || [1, 1, 1])));
    g.applyMatrix4(m);
    c.set(p.color || '#ffffff');
    const n = g.attributes.position.count;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < n; i++) { col.push(c.r, c.g, c.b); hue.push(p.hue ? 1 : 0); glow.push(p.glow ? 1 : 0); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); out.setAttribute('aHue', new THREE.Float32BufferAttribute(hue, 1)); out.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1));
  return out;
}
