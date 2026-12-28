#version 300 es
// One triangle covers the whole surface.
in vec2 a;

void main() {
  gl_Position = vec4(a, 0., 1.);
}
