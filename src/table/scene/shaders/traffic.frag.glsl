// Lights, road traffic and people on the ski hill.
in vec4 vC;
in float vR;
out vec4 O;

void main() {
  if (vR<-.5) {
    vec2 q = (gl_PointCoord-.5)*2.;
    float k = vR<-1.5 ? ss(1., .6, length(q*vec2(1.25, 1.))) : ss(1., .75, abs(q.x))*ss(.56, .36, abs(q.y));
    O = vC*k;
    return;
  }
  float d = length(gl_PointCoord-.5)*2.;
  float k = ss(.42, .22, d)*.95+exp(-d*d*5.)*.34*(1.-ss(.8, 1., d));
  O = vec4(vC.rgb*k, 0.);
}
