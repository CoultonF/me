#version 300 es
// The space above the rim for a wisp of steam.
precision highp float;
in vec2 a;
uniform vec2 view, ctr;
uniform float R;
out vec2 p;
void main() {
  p = vec2(mix(-.95, .02, a.x*.5+.5), mix(-1.5, -.46, a.y*.5+.5));
  vec2 px = ctr+p*R;
  gl_Position = vec4(px/view*vec2(2., -2.)+vec2(-1., 1.), 0., 1.);
}
