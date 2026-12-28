// The wire and its winter lights.
in vec4 a;
in vec4 b;
uniform float uOn;
flat out vec4 vK;
flat out float vS;

void main() {
  float on = uOn*(.88+.12*sin(uT*(.6+a.w*1.1)+a.w*40.));
  vK = vec4(a.z, b.x, on, a.w);
  vS = b.x<.5 ? a.z*2.+1.4 : a.z*(uOn>.01 ? 15. : 5.);
  vS = min(vS*uS, 240.)/uS;
  gl_PointSize = vS*uS;
  gl_Position = vec4(a.x/uR.x*2.-1., 1.-a.y/uR.y*2., 0., 1.);
}
