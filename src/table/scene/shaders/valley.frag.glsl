// The valley and sky, including weather, reflections and the freight train.
// azimuth at the middle, px per degree, px per degree of height, picture px per px
out vec4 O;
uniform float uHv, uMixS, uSki, uCloud, uFx, uTown;
uniform vec4 uV;
uniform vec2 uKey, uTrain, uFxK;
uniform vec2 uRail[8];
uniform sampler2D vA, vB, vNn, vM, vMw, tTr;

vec3 sky(vec2 p) {
  float az = uV.x+(p.x-uC.x)/uV.y, alt = (uC.y-p.y)/uV.z;
  vec4 br = N0(vec2(p.x/2300.+p.y/2600., p.y/1150.+p.x/9000.)), b2 = N0(vec2(p.x/1300., p.y/640.)+.2);
  float t = clamp((uC.y-p.y)/max(uC.y*1.05, 140.), 0., 1.);
  t = pow(t, .80);
  t += (br.a-.5)*.10+(b2.r-.5)*.15;
  float q = (floor(t*8.)+ss(.25, .75, fract(t*8.)))/8.;
  t = clamp(mix(t, q, .6), 0., 1.);
  vec3 c = t<.42 ? mix(hor, mid, t/.42) : mix(mid, zen, (t-.42)/.58);
  float dx = az-uSun.x;
  dx -= 360.*floor(dx/360.+.5);
  float dy = alt-max(uSun.y, -3.), day = ss(-11., -1., uSun.y);
  float g = exp(-(dx*dx/900.+dy*dy/90.))*day;
  g += .55*exp(-(dx*dx/70.+dy*dy/50.))*ss(-3., 2., uSun.y);
  g = clamp(g+(br.a-.5)*.16*g, 0., 1.);
  g = mix(g, floor(g*7.+.5)/7., .45);
  c = mix(c, glow, g*(1.-uF.x)*.9);
  // dawn seen facing away from it: the pink belt over the shadow of the earth
  float anti = uF.x*ss(-9., -3., uSun.y)*(1.-ss(0., 5., uSun.y)), bc = 5.-uSun.y*1.1;
  c = mix(c, vec3(.93, .70, .72), anti*.62*exp(-sq((alt+(br.a-.5)*3.-bc)/4.)));
  // long banks of cloud with clear sky under them
  float drift = uT*1.1e-3;
  float cl = N0(vec2(p.x/2600.+drift*.2, p.y/820.+.1)).a*.45+N0(vec2(p.x/1500.+drift*.3, p.y/470.)).r*.55;
  float arch = 11.+2.5*sin((az-230.)*.028)+(b2.g-.5)*4.;
  float cm = ss(.50-uCloud*.10, .58-uCloud*.10, cl+.09*ss(arch-1., arch+6., alt)-.15*(1.-ss(arch-7., arch, alt)))*.85;
  vec3 cc = mix(mix(mid, vec3(1.), .46*(1.-uF.y)+.06), glow,
    clamp(ss(12., -4., uSun.y)*day*(1.-uF.x)*exp(-dx*dx/2600.)*.95, 0., 1.));
  cc = mix(cc, zen, ss(.60, .75, cl)*.34);
  c = mix(c, cc, cm*(.78-.3*uF.y));
  if (uF.y>.3) {
    vec2 sg = floor(p/23.);
    float h = hash(sg);
    vec2 o = vec2(hash(sg+7.), hash(sg+19.))*17.+3.;
    float st = ss(1.5, .35, length(p-sg*23.-o))*step(.76, h)*ss(1.5, 8., alt);
    c += st*(h-.66)*3.1*uF.y*(1.-.30*uMoon.w)*(.8+.2*sin(uT*1.3+h*90.))*vec3(.9, .95, 1.)*(1.-cm);
  }
  float mx = uMoon.x-uV.x;
  mx -= 360.*floor(mx/360.+.5);
  vec2 mp = vec2(uC.x+mx*uV.y, uC.y-uMoon.y*uV.z);
  float mr = max(10., uC.z*.0165);
  vec2 md = (p-mp)/mr;
  float ml = length(md), vis = mix(.62, 1., uF.y)*ss(12., -3., uSun.y-4.);
  if (uMoon.y>-3.) {
    c = mix(c, vec3(.78, .86, .96), (exp(-ml*ml/26.)*.5+exp(-ml/4.5)*.4)*uF.y*.62*uMoon.w);
    if (ml<1.25) {
      float ph = uMoon.z*3.14159/180., xx = md.x*(ph<3.14159 ? 1. : -1.),
        lim = cos(ph)*sqrt(max(0., 1.-md.y*md.y)), lm = ss(-.09, .09, xx-lim);
      if (cos(ph)<-.97) lm = 1.;
      float mar = ss(.48, .62, N0(md*.11+.37).r)*.2;
      vec3 mc = mix(vec3(.95, .94, .86), vec3(.80, .83, .84), mar*3.)*
        mix(vec3(1.), vec3(1., .87, .70), ss(9., 1., uMoon.y));
      c = mix(c, mc, ss(1.04, .94, ml+(br.r-.5)*.05)*lm*vis);
    }
  }
  vec2 sp = vec2(uC.x+(uSun.x-uV.x-360.*floor((uSun.x-uV.x)/360.+.5))*uV.y, uC.y-uSun.y*uV.z);
  float sl = length(p-sp)/max(13., uC.z*.023);
  vec3 sc = mix(vec3(1., .55, .27), vec3(1., .985, .90), ss(0., 8., uSun.y));
  if (uSun.y>-2.) {
    c = mix(c, glow*vec3(1., .97, .90), exp(-sl*sl/14.)*.62);
    c = mix(c, mix(glow, vec3(1., .93, .70), .5), ss(2.05, 1.8, sl+(b2.r-.5)*.3)*.55);
    c = mix(c, sc, ss(1.05, .93, sl+(br.r-.5)*.06));
  }
  if (uFxK.y>.003) {
    float bx = az-uSun.x-180.;
    bx -= 360.*floor(bx/360.+.5);
    float bd = length(vec2(bx*cos(radians(alt)), alt+uSun.y)), w = (bd-39.4)/4.2;
    c = mix(c, c*1.06+.02, uFxK.y*ss(40., 34., bd)*.6);
    if (w>0.&&w<1.) {
      vec3 bw = vec3(ss(.42, .80, w)+.45*ss(.22, .02, w), ss(.16, .46, w)*ss(.98, .64, w), ss(.60, .24, w));
      c = mix(c, c*.74+bw*.44, uFxK.y*ss(0., .18, w)*ss(1., .84, w)*ss(-1., 2., alt)*.8*(.8+.4*br.a));
    }
  }
  return c;
}

float railY(float x) {
  for (int i = 0; i<7; i++) if (x<uRail[i+1].x||i == 6) return mix(uRail[i].y, uRail[i+1].y,
    clamp((x-uRail[i].x)/(uRail[i+1].x-uRail[i].x), 0., 1.));
  return 0.;
}

// flakes, rain or leaves, by kind
float bits(vec2 p, float sc, float sp, float k) {
  vec2 g = p/sc;
  float fall = uT*sp;
  if (uFx<1.5) {
    g.y -= fall;
    g.x += sin(uT*.35+g.y*.6)*.4;
  } else if (uFx<2.5) {
    g *= vec2(2.6, .55);
    g.y -= fall*7.;
    g.x += g.y*.10;
  } else {
    g.y -= fall*1.3;
    g.x -= fall*.7+sin(uT*.8+g.y)*.3;
  }
  vec2 i = floor(g), f = fract(g)-.5;
  float h = hash(i+sc);
  if (h>k) return 0.;
  vec2 o = (vec2(hash(i+3.1), hash(i+9.7))-.5)*.62;
  f -= o;
  if (uFx<1.5) return ss(.15, .05, length(f));
  if (uFx<2.5) return ss(.10, .02, abs(f.x))*ss(.5, .2, abs(f.y));
  float a = uT*1.6+h*40.;
  f = mat2(cos(a), -sin(a), sin(a), cos(a))*f;
  return ss(.17, .13, length(f*vec2(1., 2.1+sin(uT*2.+h*30.))));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uHv*uS-gl_FragCoord.y)/uS;
  vec4 wn = N(p/610.), wm = N(p/170.+.3), n2 = N(p/97.);
  vec2 pw = p+(wn.rg-.5)*3.4+(wm.rg-.5)*1.1;
  float az = uV.x+(p.x-uC.x)/uV.y;
  vec2 q = vec2((az-190.)*24., 360.+(p.y-uC.y)*uV.w), uv = q/vec2(2400., 840.);
  vec4 a = texture(vA, uv), b = texture(vB, uv), m = texture(vM, uv), mw = texture(vMw, uv);
  vec3 nb = texture(vNn, uv).rgb;
  float above = step(.0, uv.y);
  a *= above;
  b *= above;
  m *= above;
  mw *= above;
  float rv = ss(0., 1., clamp(uMixS*1.7-.35+(N(q/620.).r-.5)*1.1, 0., 1.));
  a = mix(a, b, rv);
  m = mix(m, mw, uF.z);
  vec3 n = vec3(nb.xy*2.-1.004, 0.);
  float nz = sqrt(max(0., 1.-dot(n.xy, n.xy))), far = nb.b*above, ph = radians(uKey.x-az), ca = cos(radians(uKey.y));
  vec3 Lg = vec3(sin(ph)*ca, sin(radians(uKey.y)), cos(ph)*ca);
  float up = clamp(n.y, 0., 1.), f = n.x*Lg.x-nz*Lg.z*(1.-up)*.9,
    s = ss(-.38, .52, f+up*(.45+.45*ss(0., 14., uKey.y))+(n2.r-.5)*.25);
  s = mix(s, floor(s*4.+.5)/4., .5);
  s *= clamp(uKI*1.05, 0., 1.)*mix(1., .42, uCloud*ss(.50, .62, N(vec2(q.x/2300.+uT*.0011, q.y/900.)).r)*(1.-uF.y));
  // a low sun behind the ridge leaves the valley floor first and the hilltops last
  s *= mix(1., ss(-.4, 1.2, uKey.y*.55+(uC.y-p.y)/uV.y*.5+far*2.), uSun.w*ss(6., 2., uKey.y));
  vec3 c = a.rgb*mix(shade*1.14, lit*1.08, s);
  // light coming through leaves and grass
  float bk = ss(.2, .95, cos(ph))*uSun.w*uKI;
  c += a.rgb*key*bk*(1.-up)*.10*(1.-far);
  // water
  float wet = ss(.4, .6, m.r);
  vec2 rp = vec2(pw.x+(n2.g-.5)*7., 2.*uC.y-p.y+(N(vec2(p.x/260., p.y/16.+uT*.012)).r-.5)*34.);
  vec3 bg = sky(mix(pw, rp, wet));
  bg = mix(bg, bg*vec3(.80, .87, .90)+vec3(.0, .012, .02), wet);
  c += (1.-a.a)*bg;
  // distance
  vec3 hz = mix(mix(hor, mid, .42), glow, .5*exp(-sq((az-uSun.x)/26.))*ss(-6., 0., uSun.y)*(1.-uF.x)*(1.-uF.y));
  c = mix(c, hz*a.a+c*(1.-a.a), clamp(pow(far, 1.6)*(.34+.22*ss(9., -2., uSun.y)*(1.-uF.y)+.10*uF.y), 0., .8)*a.a);
  // the ski hill under its lights, and the town's own glow
  c += a.rgb*m.g*uSki*vec3(.86, .92, 1.)*.95*mix(.45, 1., uF.z);
  c += vec3(.55, .62, .72)*uSki*.16*
    exp(-dot((q-vec2(640., 330.))/vec2(230., 92.), (q-vec2(640., 330.))/vec2(230., 92.)))*(1.-a.a*.55);
  float tw = ss(375., 410., q.y)*ss(520., 470., q.y);
  c += a.rgb*WARM*uTown*tw*(.10+.35*ss(.45, .75, N(q/230.).g));
  c += WARM*uTown*.035*exp(-sq((q.y-395.)/60.));
  // the train
  float tx = (q.x-uTrain.x)/900.*uTrain.y, ty = (railY(q.x)-q.y+1.)/36.;
  if (uTrain.y<0.) tx += 1.;
  if (tx>0.&&tx<1.&&ty>0.&&ty<1.) {
    vec4 tr = textureLod(tTr, vec2(tx, 1.-ty), max(0., log2(uV.w*1.6/uS)));
    c = mix(c, tr.rgb/max(tr.a, .01)*mix(shade*1.3, lit*1.05, .55*uKI), tr.a*(1.-ss(.3, .6, m.b)));
  }
  // weather
  if (uFxK.x>.003) {
    float k = uFxK.x*.55, z = 0.;
    z += bits(p, 26., .9, k)*.9;
    z += bits(p+37., 17., .8, k)*.75;
    z += bits(p+91., 11., .6, k)*.55;
    vec3 fc = uFx<1.5 ? mix(shade*1.25, vec3(1.), .45*(1.-uF.y))+WARM*uLamp*.10 : uFx<2.5 ?
      mix(mid, vec3(1.), .35) : mix(vec3(.90, .62, .16), vec3(.80, .40, .13), hash(floor(p/26.)))*
      mix(shade*1.3, lit, .7);
    c = mix(c, fc, clamp(z, 0., 1.)*(uFx>1.5&&uFx<2.5 ? .35 : .88));
  }
  O = vec4(max(c, 0.), 1.);
}
