// Leaves and glints of fat.
in vec2 q;
flat in vec4 v0, v1;
out vec4 o;
uniform float R, dpr;
void main() {
  float px = 1./(v0.z*R*dpr);
  if (v1.x<.5) {
    float r = length(q);
    float a = ss(1.+px, 1.-px, r);
    float s = dot(q/max(r, .01), normalize(SUN.xy));
    float ed = ss(.62, 1., r);
    vec3 k = mix(vec3(1., .82, .30), vec3(.80, .47, .06), ed*(.25+.55*max(s, 0.)));
    k = mix(k, vec3(1., .955, .68), ed*.95*ss(.05, .9, -s));
    float al = a*(.16+.62*ed);
    vec2 hp = q-normalize(SUN.xy)*.48;
    float sp = ss(.20, .06, length(hp*vec2(1., 1.)));
    k = mix(k, vec3(1., 1., .96), sp);
    al = max(al, sp*a);
    float sh = ss(1.3, 1., length(q-vec2(.1, .12)))*(1.-a)*.20;
    o = vec4(k*al+vec3(.45, .22, .02)*sh, al+sh);
  }
  else {
    vec2 p = q;
    float an = atan(p.y, p.x), r = length(p);
    float lf = .52+.30*pow(abs(cos(an*1.5+v1.y)), 1.6)+.12*sin(an*9.+v1.y*7.);
    float d = r-lf*.82;
    float a = ss(px*1.2, -px*1.2, d);
    float vein = ss(.05, .0, abs(sin(an*1.5+v1.y+1.57)))*step(r, lf);
    vec3 k = mix(vec3(.23, .40, .10), vec3(.42, .58, .18), vn(p*4.+v1.y)*.8+vein*.2);
    k*=.9+.35*dot(normalize(p+.001), SUN.xy)*r;
    float sh = ss(.18, -.05, length(p-vec2(.10, .14))-lf*.82)*(1.-a)*.38;
    o = vec4(k*a+vec3(.4, .18, .01)*sh, a+sh);
  }
}
