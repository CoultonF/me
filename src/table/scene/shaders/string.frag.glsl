// The wire and its winter lights.
flat in vec4 vK;
flat in float vS;
out vec4 O;
uniform float uAl;

void main() {
  vec2 q = (gl_PointCoord-.5)*vS;
  float r = vK.x, day = 1.-uF.y;
  vec3 wire = vec3(.10, .17, .12)*(room*1.5+hor*.25*day);
  if (vK.y<.5) {
    O = vec4(wire, 1.)*ss(r+.6, r-.4, length(q))*.92*uAl;
    return;
  }
  vec2 e = (q-vec2(0., r*.55))/vec2(r, r*1.34);
  float d = length(e), al = ss(1.14, .86, d), sk = ss(r*.72, r*.46, abs(q.x))*ss(r*.62, r*.40, abs(q.y+r*.95));
  vec3 glass = mix(room, hor, .45)*vec3(1.04, .90, .66)*(1.05-.35*e.y)+
    ss(.40, .18, length(e-vec2(-.32, -.38)))*.35*day,
    hot = mix(vec3(1., .62, .24), vec3(1., .94, .76), ss(1., .15, d)), c = mix(glass, hot, min(1., vK.z*1.1));
  c = mix(c, wire, sk);
  al = max(al, sk);
  float g = exp(-dot(q, q)/(r*r*7.))*.34+exp(-dot(q, q)/(r*r*26.))*.13;
  g *= ss(.5, .40, length(q)/vS)*vK.z;
  O = vec4(c*al+WARM*g*(1.-al), al)*uAl;
}
