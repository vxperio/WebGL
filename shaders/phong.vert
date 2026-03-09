#version 300 es
precision highp float;

layout(location=0) in vec3 a_pos;
layout(location=1) in vec3 a_normal;
layout(location=2) in vec2 a_uv;

uniform mat4 u_mvp;
uniform mat4 u_model;
uniform mat3 u_normalMat;

out vec3 v_worldPos;
out vec3 v_normal;
out vec2 v_uv;

void main() {
  // Przeniesienie wierzcholka do przestrzeni swiata.
  vec4 wp = u_model * vec4(a_pos, 1.0);
  v_worldPos = wp.xyz;
  v_normal = normalize(u_normalMat * a_normal);
  v_uv = a_uv;
  // Pozycja w przestrzeni klipu (MVP).
  gl_Position = u_mvp * vec4(a_pos, 1.0);
}
