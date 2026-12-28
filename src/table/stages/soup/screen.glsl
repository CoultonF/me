#version 300 es
// Full-screen quad.
in vec2 a;
out vec2 uv;
void main() {
  uv = a*.5+.5;
  gl_Position = vec4(a, 0, 1);
}
