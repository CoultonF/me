// The broth, waves, clear band and glass drop.
in vec2 uv;
out vec4 o;
uniform vec2 view, ctr;
uniform float R, tm, band;
uniform vec2 range;
uniform vec3 drop;
uniform sampler2D bg, flow, wave;
void main() {
  vec2 px = vec2(uv.x, 1.-uv.y)*view;
  vec2 p = (px-ctr)/R;
  float r = length(p);
  vec4 b = texture(bg, uv);
  if (r>1.03) {
    o = b;
    return;
  }
  vec2 g = p/2.1+.5;
  vec4 f = texture(flow, g);
  float e = 1./112.;
  float w0 = texture(wave, g).r, wx = texture(wave, g+vec2(e, 0)).r-texture(wave, g-vec2(e, 0)).r, wy = texture(wave, g+vec2(0, e)).r-texture(wave, g-vec2(0, e)).r;
  float ef = ss(.985, .90, r);
  wx*=ef;
  wy*=ef;
  vec2 q = p-f.xy;
  vec2 dp = (p-vec2(0., drop.x))/drop.y;
  float dr = length(dp);
  if (dp.y<-.556)dr = .83148*abs(dp.x)-.55556*dp.y;
  float lens = drop.z*ss(1.03, .97, dr);
  q-=lens*dp*(.07+.09*dr);
  q+=.02*vec2(sin(tm*.5+q.y*5.), cos(tm*.43+q.x*6.));
  float c1 = fbm(q*2.6+vec2(0., tm*.02)), c2 = fbm(q*7.5+c1*2.5);
  vec2 dn = vec2(fbm(q*4.+vec2(.05, 0.))-fbm(q*4.), fbm(q*4.+vec2(0., .05))-fbm(q*4.));
  vec3 n = normalize(vec3(-vec2(wx, wy)*5.5-dn*.55, 1.));
  float rr = min(r, 1.);
  float men = ss(.955, 1.0, r);
  vec2 rfr = n.xy;
  n = normalize(n+vec3(p/max(r, .001)*-men*1.3, 0.));
  float depth = sqrt(max(1.-rr*rr*.97, 0.));
  vec3 bottom = lin(vec3(.97, .965, .95))*(.90+.12*max(dot(normalize(vec3(-p*.75, 1.)), SUN), 0.));
  float rr0 = length(p+rfr*.042);
  float clear = band*ss(range.x-.0161, range.x+.0099, rr0)*ss(range.y+.022, range.y-.006, rr0);
  float lap = (texture(wave, g+vec2(e*2., 0)).r+texture(wave, g-vec2(e*2., 0)).r+texture(wave, g+vec2(0, e*2.)).r+texture(wave, g-vec2(0, e*2.)).r-4.*w0);
  float ca = clamp(1.-lap*9.*ef, .55, 1.8);
  float th = depth*(.86+.34*c1);
  vec3 tr = exp(-vec3(.13, .60, 3.1)*(th*.72+.16));
  vec3 col = bottom*tr*ca;
  vec3 scat = lin(vec3(.945, .70, .215))*(.90+.22*(c2-.45));
  float tb = .40+.22*ss(.35, .75, c1);
  tb*=1.-.76*clear;
  col = mix(col, scat, tb*ss(0., .5, depth+.12));
  col*=1.03+.16*dot(n.xy, SUN.xy)*2.;
  float sd = dot(p, normalize(SUN.xy));
  col*=1.-.42*ss(.60, 1.02, r)*ss(.1, .95, sd);
  col*=1.+.10*ss(.2, .9, -sd);
  vec3 rf = refl(n);
  float pn = 0.;
  {
    vec3 rq = normalize(vec3(rf.xy+p*.62+vec2(-.10, -.10), rf.z));
    pn = pane(rq, .10);
  }
  col+=pn*vec3(.20, .18, .14)*.9;
  col+=light.x*vec3(.90, .77, .57)*ss(.098, .074, length(.45*rf.xy+p*.7+vec2(.195, .286)));
  col*=1.-light.x*(.49*dot(p, p)+.055);
  vec3 rs = normalize(vec3(rf.xy+p*.16, rf.z));
  col+=pow(max(dot(rs, SUN), 0.), 240.)*1.6*vec3(1., .95, .8);
  col+=ss(.012, .05, length(vec2(wx, wy)))*pow(max(dot(normalize(n+vec3(0., 0., .15)), normalize(SUN+vec3(0, 0, 1))), 0.), 30.)*.10;
  col*=mix(vec3(1.), vec3(1.13, 1.14, 1.38), clear);
  float ring = ss(.985, 1., r)*ss(1.018, 1.004, r);
  col = mix(col, lin(vec3(1., .93, .66)), ring*(.30+.5*max(-sd, 0.)));
  col*=1.-.35*ss(.004, .0, abs(r-1.006));
  if (drop.z>.001&&length(dp)<2.) {
    float px = .76/(R*drop.y);
    float edge = ss(.62, 1., dr);
    float side = dot(normalize(dp+.001), normalize(SUN.xy));
    float shadow = ss(1.3, .65, length(dp-vec2(.16, .32)));
    float caustic = length((dp-vec2(.26, .42))*vec2(.94, 1.));
    col*=1.-shadow*drop.z*.46;
    col+=drop.z*vec3(.38, .30, .11)*ss(.28, .0, abs(caustic-.89))*ss(.62, 1.19, dp.y);
    float see = ss(1.12, .14, length(dp-vec2(-.11, .12)));
    vec3 glass = mix(vec3(.024, .23, .57), col*vec3(1.22, 1.47, 1.41)+vec3(.02, .085, .26), see);
    glass = mix(glass, vec3(.008, .061, .22), (.05+.88*edge)*(.8+.18*side));
    glass+=vec3(.58, .82, .88)*ss(.175, .0, abs(dr-.78))*ss(.0, .85, -side);
    vec2 l = dp*vec2(.68, .54);
    vec3 normal = normalize(vec3(l, sqrt(max(.01, 1.-dot(l, l)))));
    glass+=pane(refl(normal), .047)*vec3(1.3, 1.5, 1.7);
    glass+=ss(.123, .05, length(dp-vec2(-.71, -.10)));
    glass+=vec3(.45, .72, .92)*ss(.105, .0, abs(dr-.92))*ss(.17, .87, side);
    col = mix(col, glass, drop.z*ss(1.+px, 1.-px, dr));
  }
  float a = ss(1.008+1./R, 1.008-1./R, r);
  o = vec4(mix(b.rgb, srgb(col), a), 1.);
}
