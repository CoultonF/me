#version 300 es
// Window reflections, noise and colour in the light of the room.
precision highp float;
precision highp sampler2D;
uniform vec3 light;
const vec3 SUN = vec3(-0.462, -0.521, 0.718);
float h21(vec2 p) {
  p = fract(p*vec2(123.34, 456.21));
  p+=dot(p, p+45.32);
  return fract(p.x*p.y);
}

float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1, 0)), f.x), mix(h21(i+vec2(0, 1)), h21(i+vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
  float a = .5, s = 0.;
  for (int i = 0; i<4; i++) {
    s+=a*vn(p);
    p = mat2(1.6, 1.2, -1.2, 1.6)*p+7.3;
    a*=.5;
  }
  return s;
}

float ss(float a, float b, float x) {
  x = clamp((x-a)/(b-a), 0., 1.);
  return x*x*(3.-2.*x);
}

vec2 ss(float a, float b, vec2 x) {
  x = clamp((x-a)/(b-a), 0., 1.);
  return x*x*(3.-2.*x);
}

float pane(vec3 d, float soft) {
  if (d.z<.03)return 0.;
  vec2 q = d.xy/d.z-SUN.xy/SUN.z;
  q = mat2(.94, -.34, .34, .94)*q;
  if (light.x>.5)return ss(.255+soft, .192-soft, length(q))*1.85;
  vec2 a = abs(q);
  float w = ss(.36+soft, .36-soft, a.x)*ss(.46+soft, .46-soft, a.y);
  w*=ss(.02, .03+soft, a.x)*ss(.02, .03+soft, abs(q.y+.06));
  return w;
}

vec3 refl(vec3 n) {
  return vec3(2.*n.z*n.xy, 2.*n.z*n.z-1.);
}

vec3 lin(vec3 c) {
  return pow(c, vec3(2.2));
}

float sq(float x) {
  return x*x;
}

vec3 srgb(vec3 c) {
  return pow(clamp(c, 0., 1.), vec3(1./2.2))*mix(mix(vec3(1.), vec3(.86, .93, 1.04), light.y), vec3(.994, .814, .636), light.x);
}
