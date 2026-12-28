#version 300 es
// Grain, light, exposure and shadows shared by the room and the view.
precision highp float;
precision highp sampler2D;
uniform vec2 uR;
uniform float uS;
uniform vec4 uC; // Centre x, horizon y, focal length, glass z.
// half width of the middle window, mullion x, sill front z, top of the glass
uniform vec4 uB;
// sill, table below the eye
uniform vec2 uH;
uniform vec3 zen, mid, hor, glow, room, shade, lit, key, dir, uL;
uniform float uEx;
uniform vec4 uSun, uMoon, uF; // uF holds morning, night, snow and foliage.
uniform float uKI, uLamp, uT;
uniform sampler2D tN, tS;
uniform vec4 uS0;

float sq(float x) {
  return x*x;
}

// Unlike smoothstep, this also works with the edges reversed.
float ss(float a, float b, float x) {
  x = clamp((x-a)/(b-a), 0., 1.);
  return x*x*(3.-2.*x);
}
const vec3 WARM = vec3(1., .735, .44);

vec4 N(vec2 p) {
  return texture(tN, p);
}

vec4 N0(vec2 p) {
  return textureLod(tN, p, 0.);
}

float hash(vec2 p) {
  p = fract(p*vec2(.1031, .1030));
  p += dot(p, p.yx+33.33);
  return fract((p.x+p.y)*p.x);
}

float soft(float a, float b, float x, float s) {
  return ss(a-s, a+s, x)*ss(b+s, b-s, x);
}

vec3 lampOn(vec3 P, vec3 n) {
  if (uLamp<.003) return vec3(0.);
  vec3 D = uL-P;
  float d2 = dot(D, D), d = sqrt(d2), k = max(0., dot(n, D/d)*.92+.08), cone = ss(.40, .93, D.y/d);
  k = mix(k, floor(k*6.+.5)/6., .4);
  return WARM*uLamp*(2.9*k*cone/(d2+.55)+.12+.09*max(0., n.y));
}

// does the light reach this point of the room?
float keyVis(vec3 P) {
  if (dir.z<.03||uKI<.004) return 0.;
  float v = 1.;
  if (P.z<uB.z) v *= ss(-uH.x-.006, -uH.x+.006, P.y+dir.y/dir.z*(uB.z-P.z)+.0005);
  float t = (uC.w-P.z)/dir.z;
  vec3 q = P+dir*t;
  float s = .004+t*.011, x = abs(q.x);
  v *= ss(uB.x+.95+s, uB.x+.95-s, x)*ss(-uH.x+.03-s, -uH.x+.03+s, q.y)*ss(uB.w+s, uB.w-s, q.y);
  v *= 1.-soft(uB.y-.030, uB.y+.030, x, s);
  v *= 1.-soft(uB.x-.055, uB.x+.055, x, s);
  v *= mix(1., .45+.55*ss(.30, .58, N0(q.xy*vec2(.62, .8)+vec2(uT*.0016, sin(uT*.21)*.003)).g),
    uF.w*ss(26., 8., uSun.y));
  return v;
}

// is one of the things on the table in the way?
float occ2(vec3 P, float e, float sign) {
  if (dir.z<.03||uKI<.004) return 1.;
  vec2 q = (P.xy+dir.xy/dir.z*(uC.w-P.z)-uS0.xy)/uS0.zw;
  if (q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 1.;
  float far = clamp((uC.w-P.z)/dir.z*.55, 0., 1.2), lod = .35+far;
  vec2 o = vec2(1./1024., 1./512.)*exp2(lod)*.62;
  vec4 s = textureLod(tS, q, lod)*1.4+textureLod(tS, q+o, lod)+textureLod(tS, q-o, lod)+
    textureLod(tS, q+vec2(o.x, -o.y), lod)+textureLod(tS, q+vec2(-o.x, o.y), lod);
  s /= 5.4;
  float oz = .5+2.*s.g/max(s.r, .02);
  return 1.-ss(.20, .74, s.r)*ss(-.01, .03, oz-P.z-e)*(1.-sign*ss(2.0, 2.1, oz));
}

// eyes get used to the light: by day everything indoors is lifted toward white, but never past it
vec3 expo(vec3 c) {
  c = max(c, 0.);
  return c*uEx/(1.+max(c.r, max(c.g, c.b))*(uEx-1.));
}

float skyK() {
  return ss(1., 13., uSun.y)*(1.-.55*ss(.1, .7, dir.z)*min(uKI, 1.));
}

float band(float v, vec2 p) {
  float n = (N0(p/140.).r-.5)*.30;
  return .62*ss(.16, .30, v+n*.5)+.38*ss(.62, .80, v+n);
}

vec3 finish(vec3 c, vec2 p, vec2 p0) {
  vec4 g = N0(p/310.), f = N0(p/60.);
  c = max(c, 0.);
  c *= 1.+(g.a-.5)*.055+(f.g-.5)*.050;
  float l = dot(c, vec3(.3, .55, .15)), dim = uF.y*clamp(1.-uLamp*1.6, 0., 1.);
  c = max(mix(vec3(l), c, mix(.97, .80, ss(.55, 1.25, l))), 0.);
  c = mix(c, l*vec3(.84, .97, 1.24)+vec3(.006, .010, .022), .42*dim);
  c = mix(c, .62+.38*(1.-exp(-(c-.62)/.38)), step(.62, c));
  c = c*.955+vec3(.022, .023, .031);
  c += (N0(p0/256.).b-.5)*.026;
  return clamp(c, 0., 1.);
}
