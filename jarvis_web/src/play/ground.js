// What planets are painted with. Each pattern is worked out in the shader from where you are on the ball, so it never blurs.
import * as THREE from 'three';
import { ink } from '../world/print.js';

const TOOLS = `
  uniform vec3 uA, uB, uC; uniform vec4 uRoad;
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y), mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float edge(float v, float at){ float w = fwidth(v) * 1.1 + 1e-5; return smoothstep(at - w, at + w, v); }
  // nearest of a scatter of points: distance, second distance, and a number for that cell
  vec3 cells(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 o = vec3(9., 9., 0.);
    for (int x=-1;x<2;x++) for (int y=-1;y<2;y++) for (int z=-1;z<2;z++) { vec3 g = vec3(x,y,z), c = i + g; vec3 q = g + vec3(h3(c), h3(c+17.), h3(c+41.)) * .8 + .1 - f; float d = dot(q,q); if (d < o.x) { o.y = o.x; o.x = d; o.z = h3(c+5.); } else if (d < o.y) o.y = d; }
    return vec3(sqrt(o.xy), o.z); }`;
const PATTERNS = [
  // 0: meadows with a bright rim, and freckles
  'float m = n3(vLand * .13) * .65 + n3(vLand * .31 + 9.) * .35; vec3 g = mix(uA, uC, edge(m, .56)); g = mix(g, uB, edge(m, .585)); vec3 v = cells(vLand * .55); g = mix(g, m > .585 ? uA : uB, 1. - edge(v.x, .1 + .06 * v.z));',
  // 1: a tablecloth
  'vec3 a = abs(vLand); vec2 q = a.x > a.y && a.x > a.z ? vLand.yz / a.x : a.y > a.z ? vLand.xz / a.y : vLand.xy / a.z; q = atan(q) * 1.2732 * 7.; vec2 s = vec2(edge(abs(fract(q.x) - .5), .25), edge(abs(fract(q.y) - .5), .25)); vec3 g = mix(uA, uB, (s.x + s.y) * .5); g = mix(g, uC, s.x * s.y * .55);',
  // 2: craters
  'vec3 v = cells(vLand * .17); float r = .2 + .22 * v.z; vec3 g = mix(uB, uA, edge(v.x, r)); g = mix(g, uC, (1. - edge(v.x, r + .05)) * edge(v.x, r)); vec3 w = cells(vLand * .5 + 7.); g = mix(g, uB, (1. - edge(w.x, .12 + .16 * w.z)) * edge(v.x, r + .05));',
  // 3: waves
  'float w = vLand.y * .9 + n3(vLand * .16) * 7. + sin(vLand.x * .5) * .8 + sin(vLand.z * .43) * .8; float s = abs(fract(w * .5) - .5) * 2.; vec3 g = mix(uA, uB, edge(s, .56)); g = mix(g, uC, edge(s, .93) * edge(n3(vLand * .8), .42));',
  // 4: confetti
  'vec3 v = cells(vLand * .42); vec3 g = mix(v.z < .5 ? uB : uC, uA, edge(v.x, .16 + .16 * fract(v.z * 7.)));',
];
export function groundOf({ look, road }) {
  const u = (c) => ({ value: new THREE.Color(c) });
  return ink({ tintable: false, land: { key: `land${look.land}${Boolean(road)}`, head: TOOLS, uniforms: { uA: u(look.ground), uB: u(look.patch), uC: u(look.third), uRoad: { value: new THREE.Vector4(...(road || [0, 1, 0]), 0) } },
    colour: `{ ${PATTERNS[look.land]}
      ${road ? `float off = dot(vLand, uRoad.xyz), side = abs(off); vec3 e = normalize(cross(uRoad.xyz, vec3(.0, .3, 1.))), f = cross(uRoad.xyz, e); float along = atan(dot(vLand, f), dot(vLand, e)) * 12.;
      g = mix(vec3(1.), g, edge(side, 2.75)); g = mix(vec3(.006, .005, .05), g, edge(side, 2.45)); g = mix(vec3(1., .69, .04), g, 1. - (1. - edge(side, .11)) * edge(abs(fract(along) - .5), .24));` : ''}
      diffuseColor.rgb = g; }` } });
}
