// Steam above a dish or a flame above the candle.
in vec3 a;
uniform vec4 uQd;
out vec2 vU;

void main() {
  vU = vec2(a.x*2.-1., a.y);
  vec2 q = uQd.xy+vec2((a.x-.5)*uQd.z, -a.y*uQd.w);
  gl_Position = vec4(q.x/uR.x*2.-1., 1.-q.y/uR.y*2., 0., 1.);
}
