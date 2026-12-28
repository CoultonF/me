#version 300 es
// Herbs and beads of fat at the surface.
precision highp float;
in vec2 a;
in vec4 i0;
in vec4 i1;
uniform vec2 view, ctr;
uniform float R;
out vec2 q;
flat out vec4 v0, v1;
void main() {
  q = a*1.35;
  float c = cos(i0.w), s = sin(i0.w);
  vec2 l = q*i0.z;
  vec2 px = ctr+(i0.xy+(i1.x>.5?vec2(c*l.x-s*l.y, s*l.x+c*l.y):l))*R;
  gl_Position = vec4(px/view*vec2(2., -2.)+vec2(-1., 1.), 0., 1.);
  v0 = i0;
  v1 = i1;
}
