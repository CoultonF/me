// Gingham, shadows and the speckled enamel bowl.
in vec2 uv;
out vec4 o;
uniform vec2 view, ctr;
uniform float R;
uniform sampler2D wood;
vec3 cloth(vec2 px) {
  float s = 1./max(R/395., .62);
  vec2 q = mat2(.985, -.174, .174, .985)*(px-ctr)*s;
  q+=3.*(vec2(vn(q*.006), vn(q*.006+9.))-.5)*4.;
  const float P = 58.;
  vec2 c = fract(q/(P*2.));
  vec2 st = ss(.0, .012, c)*ss(.512, .5, c);
  float t = (st.x+st.y)*.5;
  vec2 th = q*1.05;
  float over = step(.5, fract((floor(th.x)+floor(th.y))*.25));
  float pick = mix(st.x, st.y, over);
  t = mix(t, pick, .42);
  vec3 w = vec3(.93, .955, .985), b = vec3(.105, .29, .62);
  vec3 k = mix(lin(w), lin(b), t);
  float weave = .90+.16*mix(sin(fract(th.x)*3.14), sin(fract(th.y)*3.14), over);
  k*=weave;
  k*=.93+.14*vn(q*.35)*vn(q*vec2(.02, .6));
  float wr = fbm(q*.0042+3.);
  float wx = fbm((q+vec2(6, 0))*.0042+3.)-wr;
  k*=1.+wx*5.;
  return k;
}

void main() {
  vec2 px = vec2(uv.x, 1.-uv.y)*view;
  vec2 p = (px-ctr)/R;
  float r = length(p);
  vec3 k = cloth(px);
  vec2 mat = abs(mat2(.985, -.174, .174, .985)*p+vec2(.04, -.015));
  float edge = max(mat.x-1.93, mat.y-1.635);
  if (edge>0.)k = lin(texture(wood, px/view).rgb)*mix(.45, 1., ss(.0, .075, edge));
  else if (edge>-.05) {
    k*=.78;
    k+=.45*ss(.005, .001, abs(edge+.029))*step(.38, fract((mat.x+mat.y)*27.));
  }
  vec2 g = mat2(.86, -.51, .51, .86)*(px-ctr)/R;
  float bar = ss(.0, .05, abs(g.x+1.62)-.05)*ss(.0, .05, abs(g.x-1.38)-.05);
  float sun = mix(.08, 1., bar);
  float patchSun = ss(-.012, .04, g.x+.8)*ss(.92, .86, g.x);
  k*=mix(vec3(.87, .94, 1.), vec3(1.14, 1.06, .895), patchSun*light.z);
  k*=mix(vec3(.74, .82, 1.), vec3(1.10, 1.06, .97), sun);
  k*=mix(vec3(1.), vec3(.48, .45, .52), light.x);
  vec2 sp = p-vec2(.10, .12);
  float sh = ss(1.34, 1.12, length(sp));
  vec2 s2 = p-vec2(.03, .04);
  sh = max(sh*.72, .8*ss(1.27, 1.2, length(s2)));
  k*=mix(vec3(1.), vec3(.16, .2, .36), sh);
  float px1 = 1./R;
  if (r<1.24) {
    float an = atan(p.y, p.x);
    vec2 rh = p/max(r, 1e-4);
    float wob = .0035*sin(an*3.+1.)+.0025*sin(an*7.);
    float dh = mix(2.6, .16, ss(1.02, 1.075, r));
    dh = mix(dh, .75, ss(1.165, 1.188, r));
    dh = mix(dh, -2.2, ss(1.186, 1.224, r));
    vec3 n = normalize(vec3(-rh*dh, 1.));
    float mot = fbm(p*9.);
    n = normalize(n+vec3((vn(p*26.)-.5)*.03, (vn(p*26.+5.)-.5)*.03, 0.));
    float dif = max(dot(n, SUN), 0.);
    vec3 en = lin(vec3(.965, .98, .99))*(.965+.05*mot);
    float lipb = ss(1.176+wob-.004, 1.176+wob+.004, r+.004*vn(vec2(an*24., 2.)));
    vec3 blue = lin(vec3(.10, .255, .56))*(.86+.3*vn(vec2(an*60., r*90.)));
    vec3 c = mix(en, blue, lipb);
    vec2 sc = p*70., si = floor(sc), sf = fract(sc)-.5;
    float sh1 = h21(si);
    float spk = step(.955, sh1)*ss(.16+.1*h21(si+3.), .06, length(sf-.25*(vec2(h21(si+1.), h21(si+2.))-.5)));
    c = mix(c, lin(vec3(.45, .5, .58)), spk*.35*(1.-lipb));
    float cn = vn(vec2(an*17., 4.))*.7+vn(p*46.)*.42;
    float zone = ss(.80, .9, vn(vec2(an*2.4+4., 1.)))+ss(.93, .97, vn(vec2(an*9., 8.)));
    float chip = ss(.62, .66, cn*min(zone, 1.)*ss(1.15, 1.2, r)+.0);
    float halo = ss(.54, .62, cn*min(zone, 1.)*ss(1.14, 1.2, r));
    c = mix(c, lin(vec3(.80, .84, .88)), halo*.9);
    c = mix(c, mix(lin(vec3(.13, .11, .11)), lin(vec3(.42, .22, .12)), vn(p*80.)), chip);
    float gl = 1.-chip;
    vec3 L = c*(vec3(.40, .44, .53)+vec3(.80, .76, .68)*dif*1.05);
    vec3 rf = refl(n);
    L+=gl*pane(rf, .10)*.75*(1.-lipb)*vec3(1., .98, .94);
    L+=gl*pow(max(dot(rf, SUN), 0.), 14.)*.20;
    L+=gl*pow(max(1.-n.z, 0.), 3.)*.10;
    float inn = ss(1.075, 1.0, r);
    L = mix(L, L*vec3(1., .86, .55)+vec3(.05, .025, 0.), inn*.55);
    L*=1.-.28*ss(1.07, 1.03, r)*max(dot(rh, SUN.xy)*1.2, 0.);
    float ed = ss(1.222+px1, 1.222-px1, r);
    k = mix(k, L, ed);
  }
  k*=mix(vec3(1.), vec3(.88, .70, .56), light.x*ss(.65, 1.75, r));
  o = vec4(srgb(k), 1.);
}
