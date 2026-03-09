#version 300 es
precision highp float;

in vec3 v_worldPos;
in vec3 v_normal;
in vec2 v_uv;

out vec4 outColor;

uniform vec3 u_viewPos;

// materiał
uniform vec3  u_matAmbient;
uniform vec3  u_matDiffuse;
uniform vec3  u_matSpecular;
uniform float u_shininess;

// tekstura
uniform bool u_useTex;
uniform sampler2D u_tex;

// --- LIGHTS (MAX 3)
#define MAX_LIGHTS 3
// typ: 0-dir, 1-point, 2-spot
uniform int  u_lightType[MAX_LIGHTS];
uniform int  u_lightEnabled[MAX_LIGHTS];

uniform vec3 u_lightPos[MAX_LIGHTS];     // point/spot
uniform vec3 u_lightDir[MAX_LIGHTS];     // dir/spot (kierunek “gdzie świeci”)
uniform vec3 u_lightAmbient[MAX_LIGHTS];
uniform vec3 u_lightDiffuse[MAX_LIGHTS];
uniform vec3 u_lightSpecular[MAX_LIGHTS];

// tłumienie: (constant, linear, quadratic) - używane dla point/spot
uniform vec3 u_lightAtt[MAX_LIGHTS];

// spot: (cosInner, cosOuter) — inner > outer (np. 0.95 / 0.85)
uniform vec2 u_lightCone[MAX_LIGHTS];

void main() {
  // Kolor bazowy powierzchni (material + opcjonalnie tekstura).
  vec3 baseDiffuse = u_matDiffuse;
  if (u_useTex) {
    baseDiffuse *= texture(u_tex, v_uv).rgb;
  }

  vec3 N = normalize(v_normal);
  vec3 V = normalize(u_viewPos - v_worldPos);

  vec3 ambientSum  = vec3(0.0);
  vec3 diffuseSum  = vec3(0.0);
  vec3 specularSum = vec3(0.0);

  for (int i = 0; i < MAX_LIGHTS; i++) {
    // Sumowanie wkladu kazdego aktywnego zrodla swiatla.
    if (u_lightEnabled[i] == 0) continue;

    int type = u_lightType[i];

    vec3 L;
    float atten = 1.0;
    float spotFactor = 1.0;

    if (type == 0) {
      // kierunkowe: L = kierunek DO światła (czyli przeciwny do dir “gdzie świeci”)
      L = normalize(-u_lightDir[i]);
    } else {
      // point/spot
      vec3 toLight = u_lightPos[i] - v_worldPos;
      float dist = length(toLight);
      L = (dist > 0.0001) ? (toLight / dist) : vec3(0.0, 1.0, 0.0);

      vec3 att = u_lightAtt[i];
      atten = 1.0 / (att.x + att.y * dist + att.z * dist * dist);

      if (type == 2) {
        // spot: sprawdzamy kąt względem osi reflektora
        vec3 spotDir = normalize(-u_lightDir[i]);      // oś świecenia “do przodu”
        float cosA = dot(spotDir, L);                  // L jest od punktu do światła? nie — L jest od punktu do światła,
                                                       // chcemy kierunek “od światła do punktu”, więc używamy -L:
        cosA = dot(spotDir, normalize(-L));

        float ci = u_lightCone[i].x;
        float co = u_lightCone[i].y;
        float t = clamp((cosA - co) / max(ci - co, 0.0001), 0.0, 1.0);
        spotFactor = t;
      }
    }

    float NdotL = max(dot(N, L), 0.0);

    // Blinn-Phong
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);

    vec3 a = u_matAmbient  * u_lightAmbient[i];
    vec3 d = baseDiffuse   * u_lightDiffuse[i]  * NdotL;
    vec3 s = u_matSpecular * u_lightSpecular[i] * pow(NdotH, u_shininess);

    ambientSum  += a * atten * spotFactor;
    diffuseSum  += d * atten * spotFactor;
    specularSum += s * atten * spotFactor;
  }

  outColor = vec4(ambientSum + diffuseSum + specularSum, 1.0);
}
