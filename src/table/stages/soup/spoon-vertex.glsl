#version 300 es
// The spoon from tip to handle.
precision highp float;
in vec2 a;
uniform vec2 view, ctr, sp;
uniform float R, sa;
out vec2 q;
void main() {
  vec2 l = vec2(mix(-.34, 2.62, a.x*.5+.5), a.y*.30);
  q = l;
  float c = cos(sa), s = sin(sa);
  vec2 px = ctr+(sp+vec2(c*l.x-s*l.y, s*l.x+c*l.y))*R;
  gl_Position = vec4(px/view*vec2(2., -2.)+vec2(-1., 1.), 0., 1.);
}
