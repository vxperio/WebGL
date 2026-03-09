#version 300 es
precision highp float;

layout(location=0) in vec3 a_pos;
uniform mat4 u_mvp;

void main() {
  // Prosty shader dla trybu siatki: tylko transformacja pozycji.
  gl_Position = u_mvp * vec4(a_pos, 1.0);
}
