// The bay window, sill and tabletop around the painted valley.
out vec4 O;
uniform float uHv, uFrost;
uniform vec4 uNm, uSp;
uniform sampler2D tV, tW, tG, tF;

// rough honey wood, adze marks, a few knots and one long crack
vec3 beam(vec2 q, float fc, out float rough) {
  vec4 a = N0(vec2(q.x*.33, q.y*2.6)), b = N0(vec2(q.x*1.3, q.y*5.)+.3);
  float g = a.a*.6+b.a*.4;
  vec3 c = mix(vec3(.58, .37, .20), vec3(.86, .62, .36), ss(.25, .72, g));
  c = mix(c, vec3(.93, .72, .46), ss(.66, .82, b.g)*.5);
  for (int i = 0; i<5; i++) {
    float fi = float(i);
    vec2 k = (q-vec2(-1.31+fi*.63+.11*sin(fi*7.), .02+.03*sin(fi*3.)))*vec2(1., 2.4);
    float r = length(k);
    c = mix(c, vec3(.36, .20, .11), ss(.030, .012, r)*.8);
    c *= 1.-.16*ss(.010, .0, abs(r-.042-.006*sin(atan(k.y, k.x)*3.)));
  }
  c *= 1.-.55*ss(.0035, .0, abs(q.y-.031-.006*sin(q.x*4.)-.004*b.r))*ss(-.8, -.5, q.x)*ss(.75, .2, q.x);
  rough = ss(.52, .70, N0(vec2(q.x*2.1, q.y*4.+fc)).r);
  return c*(.92+.16*rough);
}

void main() {
  // A little wobble to the brushwork.
  vec2 p = vec2(gl_FragCoord.x, uR.y*uS-gl_FragCoord.y)/uS, p0 = p;
  vec4 wn = N(p/610.), wm = N(p/170.+.3);
  p += (wn.rg-.5)*3.2+(wm.rg-.5)*1.1;
  vec3 d = vec3((p.x-uC.x)/uC.z, (uC.y-p.y)/uC.z, 1.), c;
  float hs = uH.x, hc = uH.y, zi = uB.z, zw = uC.w, Wd = uB.x;
  vec4 g = N(p/310.);
  vec4 wood = texture(tW, vec2(d.x*(hc/max(-d.y, .02))/2.6+.5, (hc/max(-d.y, .02)-.5)/1.3));
  vec4 view = texture(tV, vec2(p0.x/uR.x, 1.-p0.y/uHv));
  float ax = abs(d.x), zg = zw, lat = 0., sd = 0.;
  if (ax*zw>Wd) {
    sd = 1.;
    zg = (Wd+zw)/(ax+1.);
    lat = (zw-zg)*1.4142;
  }
  vec3 w = d*zg;
  float zs = d.y<0. ? hs/-d.y : 1e4;
  // the window
  if (zs>zg) {
    float x = abs(w.x), em = sd<.5 ? min(Wd-x-.050, abs(x-uB.y)-.026) : lat-.052, ey = w.y+hs-.046, tp = uB.w-w.y;
    float fr = min(em, ey);
    if (sd>.5) fr = min(fr, .74-lat);
    // the pleated shade, rolled most of the way up
    if (tp<0.) {
      float k = -tp/.0215, e = fract(k), row = floor(k);
      vec3 al = mix(vec3(.62, .58, .63), vec3(.72, .68, .71), hash(vec2(row, 2.)));
      float fold = mix(.70, 1.08, ss(0., .75, e))*mix(1., .6, ss(.86, 1., e));
      float day = 1.-uF.y;
      c = al*(room*(.62+.25*fold)+hor*.40*fold*day);
      c += al*key*.12*day;
      c += al*lampOn(w, vec3(0., -.5, -.86))*1.0*fold;
      if (k<.62) c = vec3(.83, .80, .80)*(room*.95+hor*.22*day)+vec3(.83, .80, .80)*lampOn(w, vec3(0., -.4, -.9));
      if (sd<.5&&em<-.0) c *= .86;
    }
    // white frames, seen against the light
    else if (fr<0.) {
      float bev = ss(-.013, -.009, fr), sg = sign(w.x)*sign(dir.x+.001),
        lead = sd<.5 ? ss(.006, .020, (x-uB.y)*sg)*step(abs(x-uB.y), .03)+
        ss(.0, .03, (x-Wd+.03)*sg)*step(Wd-.055, x) : 0.;
      vec3 al = vec3(.955, .95, .93);
      float day = 1.-uF.y;
      c = al*(room*(.90+.12*(g.r-.5))+hor*.13*day);
      if (sd>.5) c *= .93;
      c = mix(c, al*(room*.66+hor*.10*day), bev*.75);
      c += al*key*.50*lead*step(.03, dir.z)*ss(.05, .5, abs(dir.x));
      c += al*lampOn(w, vec3(0., 0., -1.))*(1.-bev*.3)*.85;
      if (ey<0.&&ey<em) c *= mix(.86, 1., ss(-.046, -.030, ey));
    } else {
      c = view.rgb;
      if (uSp.w>.003) {
        float sr = length(p0-uSp.xy)/uSp.z,
          core = ss(.90, .98, min(view.r, view.g*1.02))*ss(1.35, .9, sr), ha = .40*exp(-sr*sr/3.4)+.24*exp(-sr*.55);
        ha = mix(ha, floor(ha*10.+.5)/10., .30);
        c += mix(vec3(1., .62, .30), vec3(1., .90, .62), uSp.w)*ha*(.45+.55*uSp.w)+vec3(1., .96, .84)*core*1.7;
      }
      // frost, from the corners in
      if (uFrost>.02) {
        float pn = sd>.5 ? 3. : x<uB.y ? 0. : 1., wd = sd>.5 ? .70 : pn<.5 ? 2.*uB.y-.052 : Wd-uB.y-.076,
          xl = sd>.5 ? lat-.052 : pn<.5 ? w.x+uB.y-.026 : x-uB.y-.026, xm = min(xl, wd-xl);
        vec2 fu = vec2(xm/.62, 1.-ey/.40);
        float fl = max(0., log2(1024.*uC.w/(uC.z*.62*uS))-.15), fin = ss(2.6, 1.2, fl);
        vec2 ic = fu.y>0. ? textureLod(tF, fu, fl).rg : vec2(0.);
        float fv = ic.r/max(ic.g, .05),
          fe = fu.y>0. ? clamp((ic.r-textureLod(tF, fu+vec2(-2.6, 3.2)*exp2(max(0., fl-.6))/vec2(1024., 640.),
          fl).r)*6., -1., 1.)*fin : 0., cn = ss(.30, .0, xm)*ss(.60, .05, ey)*.42+ss(.20, .0, ey)*.42,
          haze = ss(.98, 1.50, cn+uFrost*.86*ss(.0, .12, cn)+(g.r-.5)*.22),
          cr = ss(1.-uFrost*.80-.02, 1.-uFrost*.80+.12, fv)*mix(ic.g*.8, ss(.25, .7, ic.g), fin);
        vec2 br = fu.y>0. ? textureLod(tF, fu, max(fl, 4.6)).rg : vec2(0.);
        float breath = ss(.15, .75, br.g)*ss(1.-uFrost*.80-.16, 1.-uFrost*.80+.16, br.r/max(br.g, .05));
        vec3 fc = mix(mix(shade, vec3(1.), .42), mix(hor, vec3(1.), .4), .45)+key*.22;
        c = mix(c, fc*(1.+.16*fe), clamp(haze*.45+breath*.30+cr*(.34+.28*fe), 0., .85));
      }
      // A faint reflection of the lit room.
      c += WARM*uLamp*.03;
      // gold leaf
      vec2 nu = (p-uNm.xy)/uNm.zw;
      if (nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.) {
        vec4 t = textureLod(tG, nu, max(0., log2(1024./uNm.z/uS)-.4));
        float day = 1.-uF.y;
        vec3 sdw = vec3(.10, .13, .22)*(room*1.1+.1)*mix(.5, 1., day)+WARM*uLamp*.05;
        float ln = nu.y<.46 ? nu.y/.46 : (nu.y-.5)/.46,
          sheen = clamp(ss(1.05, .0, ln)*.62+.30*ss(.35, .75, N(vec2(p.x/230.+p.y/300., p.y/170.)).g)+
          .16*sin(nu.x*5.+uSun.x*.06), 0., 1.);
        vec3 gd = mix(vec3(.72, .49, .17), vec3(.97, .82, .47), sheen);
        vec3 lg = gd*(room*.98+hor*.34*day)+key*gd*.22*sheen+gd*WARM*uLamp*1.0;
        lg = max(lg, mix(gd*mix(1.38, .62, day), vec3(.66, .68, .70), mix(.10, .30, day)));
        c = mix(c, sdw, ss(.25, .75, t.g)*.80);
        c = mix(c, lg, ss(.3, .7, t.r));
      }
    }
  } else {
    vec3 P, n, al;
    float ao = 1.;
    bool tab = false;
    float rough = 0.;
    if (zs >= zi) {
      P = d*zs;
      n = vec3(0, 1, 0);
      al = beam(P.xz*vec2(1., .55)-vec2(0., .95), 0., rough);
      float dg = (abs(P.x)>Wd ? zw-abs(P.x)+Wd : zw)-P.z;
      ao = .70+.30*ss(0., .10, dg);
      ao *= mix(1.12, 1., ss(0., .02, P.z-zi));
    } else if (hc/-d.y>zi) {
      P = d*zi;
      n = vec3(0, 0, -1);
      al = beam(vec2(P.x, (P.y+hc)*1.1), 7., rough)*.94;
      ao = .70+.34*ss(-hc, -hs, P.y);
      ao *= 1.-.5*ss(-hc+.012, -hc, P.y);
    } else {
      P = d*(hc/-d.y);
      n = vec3(0, 1, 0);
      tab = true;
      al = mix(vec3(dot(wood.rgb, vec3(.3, .55, .15))), wood.rgb, .80)*vec3(1., 1.02, 1.06);
      ao = .58+.42*ss(zi, zi-.12, P.z);
    }
    float v = keyVis(P)*occ2(P, .02, 0.), dn = n.y>.5 ? 1. : 0., b = band(v*dn, p), near = .84+.28*ss(.5, 1.6, P.z);
    vec3 as = mix(al, vec3(dot(al, vec3(.3, .55, .15)))*vec3(1.12, 1.04, .90), tab ? .30 : .12)*1.05;
    float low = ss(-9., -1., uSun.y)*ss(9., 2., uSun.y);
    c = al*(room*near*ao*mix(1.08, .98, clamp(uKI, 0., 1.))+
      hor*(.13+.22*low)*ao*n.y*(.6+.6*ss(.9, 1.75, P.z))+
      vec3(1., .985, .93)*n.y*ao*(1.-uF.y)*skyK()*(.46+.24*ss(.75, 1.75, P.z)))+as*key*b*(tab ? .92 : .62);
    c += al*lampOn(P, n)*ao*(tab ? 1.18 : .80);
    if (!tab&&n.y<.5) c += al*key*.10*v;
    // the window lies on the wood, upside down and soft
    if (tab) {
      vec3 rf = textureLod(tV,
        vec2(clamp(p.x/uR.x, .01, .99), 1.-clamp((uC.y-uC.z*(hc*(zw/P.z-2.))/zw)/uHv, .02, .98)), 5.2).rgb;
      float mm = ss(.02, .07, abs(abs(d.x*zw)-uB.y))*ss(.0, .09, abs(ax*zw-Wd));
      float fres = mix(.05, .20, ss(.8, 1.75, P.z));
      c = mix(c, rf*1.05, fres*mm*(.75+.6*(wood.r-.45))*(1.-.35*b));
    } else c = mix(c, mix(hor, mid, .4), .05*n.y*(1.-uF.y));
    c = expo(c);
  }
  O = vec4(finish(c, p, p0), 1.);
}
