// src/js/engine/material.js
export class Material {
  constructor({
    // Parametry modelu oswietlenia Blinn-Phong.
    ambient = [0.10, 0.10, 0.10],
    diffuse = [0.20, 0.80, 0.40],
    specular = [0.90, 0.90, 0.90],
    shininess = 64.0,

    // Ustawienia teksturowania obiektu.
    useTexture = false,
    textureKey = "none", // none/checker/stripes/gradient
  } = {}) {
    this.ambient = ambient;
    this.diffuse = diffuse;
    this.specular = specular;
    this.shininess = shininess;

    this.useTexture = useTexture;
    this.textureKey = textureKey;
  }

  static default() {
    return new Material();
  }
}
