// One painted object lit by the window and the lamp.
in vec3 a;
uniform vec4 uP, uD, uRc;
uniform vec2 uAt;
uniform float uFlip;
out vec2 vU, vM;

void main() {
  vec2 m = vec2((a.x-.5)*uD.x, mix(-uD.z, uD.y, a.y))*uP.w;
  float s = uC.z/uP.z;
  vec2 q = vec2(uC.x+(uP.x+m.x)*s, uC.y-(uP.y+m.y)*s);
  vM = m;
  float ux = uFlip>.5 ? 1.-a.x : a.x;
  vU = (uRc.xy+vec2(ux, 1.-a.y)*uRc.zw)/uAt;
  gl_Position = vec4(q.x/uR.x*2.-1., 1.-q.y/uR.y*2., 0., 1.);
}
