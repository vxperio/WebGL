// src/js/engine/sceneObject.js
const { mat4, vec3 } = window.glMatrix;

const rad = (deg) => deg * Math.PI / 180;

export class SceneObject {
  constructor({ id, name, type, mesh, material }) {
    // Pojedynczy obiekt sceny: geometria + material + transformacja.
    this.id = id;
    this.name = name;
    this.type = type;
    this.mesh = mesh;

    this.material = material; 

    this.position = vec3.fromValues(0, 0, 0);
    this.rotation = vec3.fromValues(0, 0, 0);
    this.scale = 1;
  }

  getModelMatrix(out) {
    // Budowa macierzy modelu z pozycji, rotacji i skali obiektu.
    mat4.identity(out);
    mat4.translate(out, out, this.position);
    mat4.rotateX(out, out, rad(this.rotation[0]));
    mat4.rotateY(out, out, rad(this.rotation[1]));
    mat4.rotateZ(out, out, rad(this.rotation[2]));
    mat4.scale(out, out, [this.scale, this.scale, this.scale]);
    return out;
  }
}
