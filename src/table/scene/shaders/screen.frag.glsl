#version 300 es
// Flat pictures on the objects and in the sky.
precision highp float;
precision highp sampler2D;
in vec2 vU;
uniform sampler2D tD;
uniform vec3 uCol;
uniform float uAl;
out vec4 O;

void main() {
  vec4 t = texture(tD, vU);
  O = vec4(t.rgb*uCol, t.a)*uAl;
}
