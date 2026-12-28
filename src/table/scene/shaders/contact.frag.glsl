#version 300 es
// Soft shadows where each object touches the wood.
precision highp float;
in vec2 vU;
uniform float uK;
uniform vec3 uTint;
out vec4 O;

void main() {
  vec2 q = abs(vU);
  float r = pow(pow(q.x, 2.6)+pow(q.y, 2.6), 1./2.6), a = 1.-clamp((r-.62), 0., 1.);
  a = a*a*(3.-2.*a)*uK;
  O = vec4(mix(vec3(1.), uTint, a), 1.);
}
