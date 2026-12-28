// One painted object lit by the window and the lamp.
in vec2 vU, vM;
out vec4 O;
uniform vec4 uP, uD;
uniform vec2 uAt;
uniform float uFlip, uLeafy, uAl, uHint, uFill;
uniform sampler2D tA, tB, tM;

void main() {
  vec2 p = vec2(gl_FragCoord.x, uR.y*uS-gl_FragCoord.y)/uS;
  vec4 wm = N(p/170.+.3);
  vec2 u = vU+(wm.rg-.5)*2.2/uAt;
  vec4 t = texture(tA, u);
  vec3 nb = texture(tB, u).rgb, m = texture(tM, u).rgb;
  if (t.a<.012) discard;
  vec3 alb = t.rgb/t.a;
  vec3 n = vec3(nb.xy*2.-1.004, 0.);
  if (uFlip>.5) n.x = -n.x;
  float nz = sqrt(max(0., 1.-dot(n.xy, n.xy)));
  n.z = -nz;
  float ao = nb.b, gl = m.r;
  vec3 P = vec3(uP.x+vM.x, uP.y+max(vM.y, 0.), uP.z+min(vM.y, 0.)/uD.w);
  float v = keyVis(P)*occ2(P, .05, 1.), dd = max(dot(n, dir), 0.), j = (N(p/140.).r-.5)*.26,
    b = (.62*ss(.05, .19, dd+j*.5)+.38*ss(.48, .68, dd+j))*v, day = 1.-uF.y;
  float sd = 1.-nz, under = max(0., -n.y)*.75+.12*nz, tl = keyVis(vec3(P.x, -uH.y, P.z-.05));
  vec3 c = alb*(room*(.70+.34*n.y+.20*sd)*(.35+.65*ao)+hor*sd*sd*.26*day*(.4+.6*ao)+
    vec3(1., .985, .93)*day*skyK()*(.08+.20*max(n.y, 0.))*(.4+.6*ao));
  c += alb*under*vec3(1., .62, .38)*(key*.42*tl+room*.40+WARM*uLamp*.42)*(.5+.5*ao);
  c += alb*key*b*mix(1.02, .72, ss(.55, .85, alb.g));
  c += alb*(lampOn(P, n)*.94+WARM*uLamp*.30*(.35+.65*nz)*ss(2.1, 1.2, P.z))*(.4+.6*ao)+
    alb*uFill*nz*nz*(.45+.55*ao)*(mix(WARM, vec3(1.), .45)*uLamp*.52+room*.16);
  c += alb*key*uLeafy*v*(.10+.34*N(p/60.).r)*vec3(1.05, 1.02, .36)*step(alb.r*1.06, alb.g);
  vec3 r = reflect(vec3(0., 0., 1.), n);
  if (gl>0.02) {
    float win = ss(.02, .12, r.z)*ss(-.12, .02, r.y)*
      mix(1., ss(.0, .05, abs(abs(r.x/max(r.z, .05)*1.2)-.55)), ss(.38, .62, nz));
    c = mix(c, mix(hor, mid, clamp(r.y*1.6, 0., 1.))*1.02, win*gl*.50*(.35+.65*day));
    c += key*ss(.25, .55, pow(max(dot(r, dir), 0.), 70.))*gl*v*1.1;
    vec3 ld = normalize(uL-P);
    c += WARM*uLamp*1.5*gl*ss(.35, .75, pow(max(dot(r, ld), 0.), 26.));
    float dab = ss(.30, .12, length((n.xy-vec2(clamp(dir.x*.75, -.62, .62), .52))*vec2(1., 1.7))+(N(p/70.).r-.5)*.16);
    c = mix(c, mix(room, hor, .5)*1.35+key*.25, dab*gl*.22*(1.-.55*uF.y));
  }
  c += c*uHint*.9+alb*vec3(1., .90, .72)*uHint*.10;
  c = expo(c);
  c += alb*m.g*(.25+.95*uF.y+.2*uLamp);
  O = vec4(finish(c, p, p)*t.a, t.a)*uAl;
}
