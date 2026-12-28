#version 300 es
// Soft shadows where each object touches the wood.
precision highp float;
in vec3 a;
uniform vec2 uR;
uniform vec4 uC, uE, uP;
out vec2 vU;

void main() {
  vec2 k = a.xy*2.-1.;
  vec3 P = vec3(uE.x+k.x*uE.z*1.7, uP.y, uE.y+k.y*uE.w*1.7);
  vU = k*1.7;
  vec2 s = vec2(uC.x+uC.z*P.x/P.z, uC.y-uC.z*P.y/P.z);
  gl_Position = vec4((s.x/uR.x*2.-1.)*P.z, (1.-s.y/uR.y*2.)*P.z, 0., P.z);
}
