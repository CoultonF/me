// One wisp of steam.
in vec2 p;
out vec4 o;
uniform float tm, amt;
void main() {
  float s = clamp((-.575-p.y)/.85, 0., 1.);
  float t = tm*.16;
  float bend = (fbm(vec2(p.y*2.1+t*1.5, 3.))-.47)*.34*ss(0., .35, s);
  float x = p.x+.505-s*.10-bend;
  float w = .04+.089*s;
  float curl = fbm(vec2(p.x*7.+bend*9., p.y*5.+t*5.2));
  float f1 = exp(-sq((x-.028*sin(p.y*11.+t*9.))/w)), f2 = exp(-sq((x+.040*sin(p.y*8.+t*7.+1.7)*(.4+s))/(w*.62)));
  float d = (f1*.62+f2*.55)*ss(.22, .72, curl);
  d*=ss(-.565, -.68, p.y)*ss(1., .45, s);
  float a = clamp(d*amt*1.35, 0., .74);
  o = vec4(vec3(1., .985, .96)*a, a);
}
