#version 300 es
// The silhouettes seen from the sun or moon.
precision highp float;
precision highp sampler2D;
in vec2 vU;
in float vZ;
uniform sampler2D tA;
uniform float uSign;
out vec4 O;

void main() {
  vec4 t = texture(tA, vU);
  float a = uSign>.5 ? max(t.r, t.g*.9) : t.a;
  O = vec4(a, (vZ-.5)/2.*a, 0., 1.);
}
