// Brushed steel and the stock in the spoon.
in vec2 q;
out vec4 o;
uniform float R, sa, off, dunk, dpr;
uniform vec2 sp;
const float A = .215, B = .142;
float hw(float x) {
  float t = clamp((x-.2)/2.0, 0., 1.);
  return mix(.0235, .052, t*t*(3.-2.*t))+.02*exp(-(x-.17)*(x-.17)/.0035);
}

float bowl(vec2 p) {
  float w = B*(1.+.17*p.x/A);
  return length(vec2(p.x/A, p.y/w));
}

float shape(vec2 p) {
  float k = (bowl(p)-1.)*B*.92;
  float x = p.x;
  float hd = abs(p.y)-hw(x);
  hd = max(hd, .12-x);
  vec2 e = vec2(x-2.2, p.y);
  float cap = length(e)-.052;
  hd = max(hd, x-2.2);
  hd = min(hd, cap);
  float m = .02;
  float h = clamp(.5+.5*(hd-k)/m, 0., 1.);
  return mix(hd, k, h)-m*h*(1.-h);
}

vec3 room(vec3 d) {
  vec3 k = mix(vec3(.13, .15, .19), vec3(.70, .74, .79), ss(-.1, .95, d.z));
  k = mix(k, vec3(.10, .23, .52), ss(.55, .15, d.z)*.60);
  float sideg = ss(.1, .7, d.y)*ss(.75, .2, d.z);
  k = mix(k, vec3(.86, .62, .20), sideg*.45);
  k+=pane(d, .05)*2.2;
  k+=pow(max(dot(d, SUN), 0.), 90.)*3.;
  k*=.80+.25*ss(-.3, .5, sin(d.x*5.+d.y*3.));
  return k;
}

void main() {
  float px = 1./(R*dpr);
  if (off>.5) {
    vec2 p = q;
    float c = cos(sa), s = sin(sa);
    float lift = (1.-dunk)*.03+ss(.1, 1.7, q.x)*.13+.012;
    vec2 w = vec2(.72, .80)*lift;
    p-=vec2(c*w.x+s*w.y, -s*w.x+c*w.y);
    float d = shape(p);
    float bl = .012+lift*.20;
    float a = ss(bl, -bl, d)*.46;
    vec2 wp = sp+vec2(c*q.x-s*q.y, s*q.x+c*q.y);
    float inS = ss(1.02, .98, length(wp));
    vec3 k = mix(vec3(.05, .08, .18), vec3(.42, .19, .01), inS);
    o = vec4(k*a, a);
    return;
  }
  float d = shape(q);
  float a = ss(px, -px, d);
  if (a<=0.) {
    o = vec4(0.);
    return;
  }
  float k = bowl(q);
  float inB = ss(1.01, .97, k)*step(q.x, .25);
  float w = B*(1.+.17*q.x/A);
  vec2 g = vec2(q.x/(A*A), q.y/(w*w));
  vec3 nb = normalize(vec3(-g*.070*(1.+.6*k*k), 1.));
  float e = ss(.90, .955, k);
  nb = normalize(mix(nb, normalize(vec3(g*.13, 1.)), e));
  float hv = clamp(q.y/hw(q.x), -1., 1.);
  vec3 nh = normalize(vec3(-.12+.35*exp(-(q.x-.23)*(q.x-.23)/.004), hv*.62+.7*pow(abs(hv), 7.)*sign(hv), 1.));
  float groove = ss(.10, .0, abs(abs(hv)-.70))*ss(.9, 1.05, q.x);
  nh.y-=groove*.25*sign(hv);
  nh = normalize(nh);
  vec3 n = normalize(mix(nh, nb, inB));
  n.xy+=(vn(vec2(q.x*9., q.y*420.))-.5)*.018;
  float c = cos(sa), s = sin(sa);
  vec3 N = normalize(vec3(c*n.x-s*n.y, s*n.x+c*n.y, n.z));
  vec3 L = room(refl(N))*vec3(.97, .985, 1.);
  L*=.86+.2*max(dot(N, SUN), 0.);
  float hh = -.075*(1.-k*k)+.045*(q.x+.02)/A*.35;
  float wl = mix(-.2, -.006, dunk);
  float sub = max(wl-hh, 0.)*inB;
  float wet = ss(0., .006, sub);
  vec3 tr = exp(-vec3(1.5, 8., 38.)*sub);
  vec3 so = mix(L*tr, lin(vec3(.93, .665, .17))*.98, 1.-exp(-sub*20.));
  float ln = ss(.005, .0, abs(wl-hh))*inB;
  L = mix(L, so, wet);
  L+=ln*.22*vec3(1., .9, .6);
  o = vec4(srgb(L)*a, a);
}
