#version 300 es
// Flat pictures on the objects and in the sky.
precision highp float;
in vec3 a;
uniform vec2 uR, uQ[4];
uniform vec4 uU;
out vec2 vU;

void main() {
  vec2 q = mix(mix(uQ[3], uQ[2], a.x), mix(uQ[0], uQ[1], a.x), a.y);
  vU = uU.xy+vec2(a.x, 1.-a.y)*uU.zw;
  gl_Position = vec4(q.x/uR.x*2.-1., 1.-q.y/uR.y*2., 0., 1.);
}
