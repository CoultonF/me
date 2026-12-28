// The warm halo around the flame.
in vec2 vU;
out vec4 O;
uniform float uAl;

void main() {
  vec2 q = vec2(vU.x, vU.y*2.-1.);
  float d = dot(q, q);
  O = vec4(WARM*exp(-d*3.2)*(1.-ss(.7, 1., d))*uAl, 0.);
}
