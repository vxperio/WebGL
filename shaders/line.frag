#version 300 es
precision highp float;

out vec4 outColor;
uniform vec4 u_color;

void main() {
  // Kolor linii ustawiany uniformem z renderera.
  outColor = u_color;
}
