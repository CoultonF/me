// Turn each piece into place, offsetting its shadow.
in vec2 a;
in vec4 i0;
in vec4 i1;
in vec4 i2;
uniform vec2 view, ctr;
uniform float R, pass;
out vec2 q;
flat out vec4 v0, v1;
flat out vec4 v2;
void main() {
  float h = i0.z, an = i0.w, z = i1.x;
  vec2 e = a*.85;
  q = e;
  vec2 s = vec2(1., i2.z);
  vec2 l = e*h;
  l = l*s;
  float c = cos(an), n = sin(an);
  vec2 w = vec2(c*l.x-n*l.y, n*l.x+c*l.y)+i0.xy;
  if (pass<.5)w+=vec2(.020, .0235)*(.35+z*.85)*ss(.0, .054, h)*mix(1.05, .85, ss(.09, .2, h));
  vec2 px = ctr+w*R;
  gl_Position = vec4(px/view*vec2(2., -2.)+vec2(-1., 1.), 0., 1.);
  v0 = i0;
  v1 = i1;
  v2 = i2;
}
