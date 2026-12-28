#version 300 es
// The silhouettes seen from the sun or moon.
// x, base y, z, size | w, h, down, slope | rectangle in the atlas
precision highp float;
in vec3 a;
uniform vec4 uP, uD, uRc;
uniform vec4 uS0;
uniform vec3 dir;
uniform float uZw, uFlip;
uniform vec2 uAt;
out vec2 vU;
out float vZ;

void main() {
  float u = (a.x-.5)*uD.x*uP.w, v = a.y<.25 ? -uD.z*uP.w : a.y<.75 ? 0. : uD.y*uP.w;
  vec3 P = vec3(uP.x+u, uP.y+max(v, 0.), uP.z+min(v, 0.)/uD.w);
  vec2 q = P.xy+dir.xy/dir.z*(uZw-P.z);
  float ux = uFlip>.5 ? 1.-a.x : a.x, vy = a.y<.25 ? 1. : a.y<.75 ? uD.y/(uD.y+uD.z) : 0.;
  vU = (uRc.xy+vec2(ux, vy)*uRc.zw)/uAt;
  vZ = P.z;
  gl_Position = vec4((q-uS0.xy)/uS0.zw*2.-1., 0., 1.);
}
