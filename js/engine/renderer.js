// src/js/engine/renderer.js
import { fetchText, compileShader, createProgram, resizeCanvasToDisplaySize } from "../gl.js";

const { mat4, mat3, vec3 } = window.glMatrix;
const rad = (deg) => (deg * Math.PI) / 180;

function sanitizeDir(dir) {
  // Normalizuje kierunek swiatla; fallback gdy wektor jest zerowy.
  const x = Number(dir?.[0] ?? 0);
  const y = Number(dir?.[1] ?? -1);
  const z = Number(dir?.[2] ?? 0);
  const len = Math.hypot(x, y, z);
  if (len < 1e-5) return [0, -1, 0];
  return [x / len, y / len, z / len];
}

function sanitizeCone(cone) {
  // Pilnuje poprawnego zakresu [0..1] i relacji inner >= outer dla reflektora.
  const innerRaw = Number(cone?.[0] ?? 0.95);
  const outerRaw = Number(cone?.[1] ?? 0.85);
  const inner = Math.max(0, Math.min(1, innerRaw));
  const outer = Math.max(0, Math.min(1, outerRaw));
  // Dla reflektora stożek powinien spełniać warunek: inner >= outer.
  return inner >= outer ? [inner, outer] : [outer, inner];
}

export class Renderer {
  constructor(gl, canvas) {
    // Renderer odpowiada za shadery, uniformy i rysowanie calej sceny.
    this.gl = gl;
    this.canvas = canvas;

    this.proj = mat4.create();
    this.view = mat4.create();
    this.model = mat4.create();
    this.mvp = mat4.create();
    this.sceneModel = mat4.create();

    this.normalMat = mat3.create();
    this.cameraPos = vec3.create();

    this.mode = "solid";
    this.textures = {};

    this.scenePos = vec3.fromValues(0, 0, 0);
    this.sceneRot = vec3.fromValues(0, 0, 0);
    this.sceneScale = 1.0;

    this.lights = [
      // Light #1 (default) kierunkowe
      {
        enabled: 1, type: 0, pos: [0, 0, 0], dir: [-0.4, -1.0, -0.3],
        ambient: [0.15, 0.15, 0.15], diffuse: [1, 1, 1], specular: [1, 1, 1],
        att: [1, 0, 0], cone: [0.95, 0.85],
      },
      // Light #2 (default) punktowe OFF
      {
        enabled: 0, type: 1, pos: [2, 2, 2], dir: [0, -1, 0],
        ambient: [0, 0, 0], diffuse: [1, 1, 1], specular: [1, 1, 1],
        att: [1, 0.2, 0.05], cone: [0.95, 0.85],
      },
      // Light #3 (default) spot OFF
      {
        enabled: 0, type: 2, pos: [-2, 3, 2], dir: [0, -1, 0],
        ambient: [0, 0, 0], diffuse: [1, 1, 1], specular: [1, 1, 1],
        att: [1, 0.2, 0.08], cone: [0.95, 0.8],
      },
    ];
  }

  setLight(index, patch) {
    // Aktualizuje parametry jednego z 3 zrodel swiatla.
    const i = Math.max(0, Math.min(2, index | 0));
    const curr = this.lights[i];
    const nextDir = patch?.dir ? sanitizeDir(patch.dir) : curr.dir;
    const nextCone = patch?.cone ? sanitizeCone(patch.cone) : curr.cone;
    this.lights[i] = {
      ...curr,
      ...patch,
      pos: patch?.pos ? [...patch.pos] : curr.pos,
      dir: nextDir,
      ambient: patch?.ambient ? [...patch.ambient] : curr.ambient,
      diffuse: patch?.diffuse ? [...patch.diffuse] : curr.diffuse,
      specular: patch?.specular ? [...patch.specular] : curr.specular,
      att: patch?.att ? [...patch.att] : curr.att,
      cone: nextCone,
    };
  }

  setSceneTransform({ pos, rot, scale }) {
    // Globalna transformacja calej sceny (przed transformacja obiektow).
    if (pos) {
      this.scenePos[0] = pos[0] ?? this.scenePos[0];
      this.scenePos[1] = pos[1] ?? this.scenePos[1];
      this.scenePos[2] = pos[2] ?? this.scenePos[2];
    }
    if (rot) {
      this.sceneRot[0] = rot[0] ?? this.sceneRot[0];
      this.sceneRot[1] = rot[1] ?? this.sceneRot[1];
      this.sceneRot[2] = rot[2] ?? this.sceneRot[2];
    }
    if (Number.isFinite(scale)) this.sceneScale = Math.max(0.01, scale);
  }

  setTextureLibrary(texLib) {
    this.textures = texLib ?? {};
  }

  async init() {
    // Kompilacja shaderow i pobranie lokalizacji uniformow.
    const gl = this.gl;

    const pvsSrc = await fetchText("./shaders/phong.vert");
    const pfsSrc = await fetchText("./shaders/phong.frag");
    this.progPhong = createProgram(
      gl,
      compileShader(gl, gl.VERTEX_SHADER, pvsSrc, "phong.vert"),
      compileShader(gl, gl.FRAGMENT_SHADER, pfsSrc, "phong.frag")
    );

    this.uMvp = gl.getUniformLocation(this.progPhong, "u_mvp");
    this.uModel = gl.getUniformLocation(this.progPhong, "u_model");
    this.uNormalMat = gl.getUniformLocation(this.progPhong, "u_normalMat");
    this.uViewPos = gl.getUniformLocation(this.progPhong, "u_viewPos");

    this.uLightType = gl.getUniformLocation(this.progPhong, "u_lightType[0]");
    this.uLightEnabledArr = gl.getUniformLocation(this.progPhong, "u_lightEnabled[0]");
    this.uLightPos = gl.getUniformLocation(this.progPhong, "u_lightPos[0]");
    this.uLightDirArr = gl.getUniformLocation(this.progPhong, "u_lightDir[0]");
    this.uLightAmbientArr = gl.getUniformLocation(this.progPhong, "u_lightAmbient[0]");
    this.uLightDiffuseArr = gl.getUniformLocation(this.progPhong, "u_lightDiffuse[0]");
    this.uLightSpecularArr = gl.getUniformLocation(this.progPhong, "u_lightSpecular[0]");
    this.uLightAttArr = gl.getUniformLocation(this.progPhong, "u_lightAtt[0]");
    this.uLightConeArr = gl.getUniformLocation(this.progPhong, "u_lightCone[0]");

    this.uMatAmbient = gl.getUniformLocation(this.progPhong, "u_matAmbient");
    this.uMatDiffuse = gl.getUniformLocation(this.progPhong, "u_matDiffuse");
    this.uMatSpecular = gl.getUniformLocation(this.progPhong, "u_matSpecular");
    this.uShininess = gl.getUniformLocation(this.progPhong, "u_shininess");
    this.uUseTex = gl.getUniformLocation(this.progPhong, "u_useTex");
    this.uTex = gl.getUniformLocation(this.progPhong, "u_tex");

    gl.useProgram(this.progPhong);
    if (this.uTex) gl.uniform1i(this.uTex, 0);

    const lvsSrc = await fetchText("./shaders/line.vert");
    const lfsSrc = await fetchText("./shaders/line.frag");
    this.progLine = createProgram(
      gl,
      compileShader(gl, gl.VERTEX_SHADER, lvsSrc, "line.vert"),
      compileShader(gl, gl.FRAGMENT_SHADER, lfsSrc, "line.frag")
    );

    this.uMvpLine = gl.getUniformLocation(this.progLine, "u_mvp");
    this.uColorLine = gl.getUniformLocation(this.progLine, "u_color");
    gl.enable(gl.DEPTH_TEST);
  }

  render(scene, orbit) {
    // Jedna klatka: kamera, transformacje, upload uniformow, rysowanie.
    const gl = this.gl;
    const canvas = this.canvas;
    resizeCanvasToDisplaySize(gl, canvas);

    const aspect = canvas.width / canvas.height;
    mat4.perspective(this.proj, Math.PI / 3, aspect, 0.1, 200.0);
    orbit.getViewMatrix(this.view);
    orbit.getCameraPosition(this.cameraPos);

    mat4.identity(this.sceneModel);
    mat4.translate(this.sceneModel, this.sceneModel, this.scenePos);
    mat4.rotateX(this.sceneModel, this.sceneModel, rad(this.sceneRot[0]));
    mat4.rotateY(this.sceneModel, this.sceneModel, rad(this.sceneRot[1]));
    mat4.rotateZ(this.sceneModel, this.sceneModel, rad(this.sceneRot[2]));
    mat4.scale(this.sceneModel, this.sceneModel, [this.sceneScale, this.sceneScale, this.sceneScale]);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.06, 0.09, 0.14, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    for (const obj of scene.objects) {
      // Finalny model obiektu = transformacja sceny * transformacja obiektu.
      obj.getModelMatrix(this.model);
      mat4.multiply(this.model, this.sceneModel, this.model);
      mat4.multiply(this.mvp, this.view, this.model);
      mat4.multiply(this.mvp, this.proj, this.mvp);

      if (this.mode === "wire") {
        // Tryb siatki: rysujemy tylko krawedzie.
        gl.useProgram(this.progLine);
        gl.uniformMatrix4fv(this.uMvpLine, false, this.mvp);
        gl.uniform4f(this.uColorLine, 1, 1, 1, 1);
        obj.mesh.drawWire();
        continue;
      }

      mat3.fromMat4(this.normalMat, this.model);
      mat3.invert(this.normalMat, this.normalMat);
      mat3.transpose(this.normalMat, this.normalMat);

      const mat = obj.material;
      gl.useProgram(this.progPhong);

      gl.uniformMatrix4fv(this.uMvp, false, this.mvp);
      gl.uniformMatrix4fv(this.uModel, false, this.model);
      gl.uniformMatrix3fv(this.uNormalMat, false, this.normalMat);

      const lt = new Int32Array(3);
      const le = new Int32Array(3);
      const lp = new Float32Array(3 * 3);
      const ld = new Float32Array(3 * 3);
      const la = new Float32Array(3 * 3);
      const ldf = new Float32Array(3 * 3);
      const ls = new Float32Array(3 * 3);
      const latt = new Float32Array(3 * 3);
      const lcone = new Float32Array(3 * 2);

      for (let i = 0; i < 3; i++) {
        // Pakowanie parametrow swiatel do tablic uniformow.
        const L = this.lights[i];
        lt[i] = L.type | 0;
        le[i] = L.enabled ? 1 : 0;
        lp.set(L.pos, i * 3);
        ld.set(L.dir, i * 3);
        la.set(L.ambient, i * 3);
        ldf.set(L.diffuse, i * 3);
        ls.set(L.specular, i * 3);
        latt.set(L.att, i * 3);
        lcone.set(L.cone, i * 2);
      }

      gl.uniform1iv(this.uLightType, lt);
      gl.uniform1iv(this.uLightEnabledArr, le);
      gl.uniform3fv(this.uLightPos, lp);
      gl.uniform3fv(this.uLightDirArr, ld);
      gl.uniform3fv(this.uLightAmbientArr, la);
      gl.uniform3fv(this.uLightDiffuseArr, ldf);
      gl.uniform3fv(this.uLightSpecularArr, ls);
      gl.uniform3fv(this.uLightAttArr, latt);
      gl.uniform2fv(this.uLightConeArr, lcone);
      gl.uniform3fv(this.uViewPos, this.cameraPos);

      gl.uniform3fv(this.uMatAmbient, mat.ambient);
      gl.uniform3fv(this.uMatDiffuse, mat.diffuse);
      gl.uniform3fv(this.uMatSpecular, mat.specular);
      gl.uniform1f(this.uShininess, mat.shininess);

      const wantTex = !!mat.useTexture && mat.textureKey && mat.textureKey !== "none";
      const tex = wantTex ? this.textures?.[mat.textureKey] : null;
      if (this.uUseTex) gl.uniform1i(this.uUseTex, tex ? 1 : 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex ?? null);
      obj.mesh.drawSolid();
    }

    gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
}
