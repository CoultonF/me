// Lights, road traffic and people on the ski hill.
in vec4 a;
in vec4 b;
uniform float uHv, uHour, uDark, uSki;
uniform vec4 uV;
out vec4 vC;
out float vR;

void main() {
  float ty = b.x, az = 190.+a.x/24.;
  vec2 p = vec2(uC.x+(az-uV.x)*uV.y, uC.y+(a.y-360.)/uV.w);
  float h = hash(a.xy*.37+3.), on = 1., r = a.z/uV.w;
  vec3 c = vec3(1., .76, .42);
  float t = uHour<12. ? uHour+24. : uHour;
  if (ty<.5) {
    float o = 16.6+h*2.4, f = 21.4+hash(a.yx)*3.6, m = 29.6+h*2.2;
    on = max(step(o, t)*step(t, f), step(m, t)*step(hash(a.xy+7.), .55));
    c = mix(vec3(1., .66, .30), vec3(1., .82, .54), h)*.9;
  } else if (ty<1.5) {
    on = 1.;
    c = vec3(1., .62, .30);
  } else if (ty<2.5) {
    on = step(t, 22.6)+step(30.5, t);
    c = vec3(1., .90, .72);
  } else if (ty<3.5) {
    c = vec3(1., .16, .10);
    on = .55+.45*sin(uT*2.1+a.x);
    r = 2.2;
  } else if (ty<4.5) {
    c = vec3(.93, .96, 1.)*1.1;
    on = uSki;
    r = 2.6;
  } else {
    c = ty<5.5 ? vec3(1., .95, .84) : vec3(1., .20, .12);
    on = b.y;
    r = ty<5.5 ? 1.8 : 1.5;
  }
  if (ty>6.5) {
    float q = fract(b.z*.6180), w = ty>7.5 ? 1. : 0.;
    c = q<.22 ? vec3(.93, .93, .90) : q<.40 ? vec3(.80, .20, .14) : q<.56 ? vec3(.20, .36, .62) : q<.72 ?
      vec3(.16, .18, .22) : q<.86 ? vec3(.72, .74, .76) : vec3(.93, .68, .18);
    if (w>.5) c = mix(c, vec3(.80, .16, .12), .35);
    vC = vec4(c*mix(shade*1.35, lit*1.02, clamp(uKI, 0., 1.)*.85), 1.)*b.y*(1.-uDark);
    vR = -1.-w;
    float z = max(w>.5 ? 1.7 : 4.2, a.z/uV.w)*uS;
    gl_PointSize = vC.a>.02 ? z : 0.;
    gl_Position = vC.a>.02 ? vec4(p.x/uR.x*2.-1., 1.-p.y/uHv*2., 0., 1.) : vec4(2., 2., 0., 1.);
    return;
  }
  on *= uDark;
  vC = vec4(c, 0.)*on;
  vR = ty<.5 ? .30 : .42;
  if (ty<2.5) on *= mix(.62, 1., ss(.9, .55, uV.w/2.6));
  float sz = max(1.9, r*2.)*3.3*uS;
  gl_PointSize = on>.01 ? min(sz, 60.) : 0.;
  gl_Position = on>.01 ? vec4(p.x/uR.x*2.-1., 1.-p.y/uHv*2., 0., 1.) : vec4(2., 2., 0., 1.);
}
