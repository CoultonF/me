// Steam above a dish or a flame above the candle.
in vec2 vU;
out vec4 O;
uniform float uKind, uAl;

void main() {
  vec2 q = vU;
  if (uKind<.5) {
    float t = uT*.055, y = q.y, a = 0.;
    for (int i = 0; i<3; i++) {
      float k = float(i), x = q.x-(k-1.)*.30-(N0(vec2(y*.22-t*1.1+k*.37, k*.21+.1)).r-.5)*1.25*
        y-(N0(vec2(y*.7-t*2.2, k*.4)).g-.5)*.30*y;
      float w = .05+.13*y;
      a += exp(-x*x/w/w)*(.75-.15*k)*ss(.18, .72, N0(vec2(x*.25+k*.3, y*.42-t*1.9+k*.5)).g+.16);
    }
    a *= ss(0., .12, y)*ss(1., .35, y)*ss(1., .6, abs(q.x));
    vec3 c = mix(room*1.1, vec3(1.), .35)+key*.35+WARM*uLamp*.35;
    O = vec4(c, 1.)*clamp(a*.34*uAl, 0., 1.);
  } else {
    float y = q.y, x = q.x+sin(uT*3.1+y*4.)*.05*y;
    float w = .46*pow(max(sin(3.14159*pow(max(y, 0.), .62)), 0.), .9);
    float d = abs(x)/max(w, .001);
    float a = ss(1., .72, d)*ss(0., .04, y)*ss(1., .97, y);
    vec3 c = mix(vec3(1., .56, .16), vec3(1., .93, .66), ss(.9, .15, d)*ss(.9, .25, y));
    c = mix(c, vec3(.35, .45, .9), ss(.16, .0, y)*.5);
    O = vec4(c*a, a*.9)*uAl;
  }
}
