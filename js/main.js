// src/js/main.js
import { Geometry } from "./engine/geometry.js";
import { Mesh } from "./engine/mesh.js";
import { Scene } from "./engine/scene.js";
import { SceneObject } from "./engine/sceneObject.js";
import { OrbitController } from "./engine/orbitController.js";
import { Renderer } from "./engine/renderer.js";
import { UIController } from "./ui/UIController.js";
import { Material } from "./engine/material.js";

function makeTexFromCanvas(gl, drawFn, size = 256) {
  // Tworzy teksture z pomocniczego canvas 2D.
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  drawFn(ctx, size);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return tex;
}

function buildTextures(gl) {
  // Biblioteka tekstur proceduralnych dostepnych z listy w UI.
  const checker = makeTexFromCanvas(gl, (ctx, s) => {
    const n = 8;
    const step = s / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#000000";
        ctx.fillRect(x * step, y * step, step, step);
      }
    }
  });

  const stripes = makeTexFromCanvas(gl, (ctx, s) => {
    ctx.fillStyle = "#101010";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#d9d9d9" : "#3a3a3a";
      ctx.fillRect((i * s) / 12, 0, s / 12, s);
    }
  });

  const gradient = makeTexFromCanvas(gl, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, "#ff7a7a");
    g.addColorStop(0.5, "#7affb0");
    g.addColorStop(1, "#7aa7ff");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  return { checker, stripes, gradient };
}

function randSpread(s) {
  return (Math.random() - 0.5) * s;
}

function objectNamePl(type) {
  switch (type) {
    case "cube": return "Sześcian";
    case "sphere": return "Sfera";
    case "cone": return "Stożek";
    case "cylinder": return "Walec";
    default: return "Obiekt";
  }
}

async function main() {
  // Inicjalizacja WebGL i glownych modulow aplikacji.
  const canvas = document.getElementById("c");
  const gl = canvas.getContext("webgl2");
  if (!gl) throw new Error("WebGL2 not supported");

  const meshes = {
    cube: new Mesh(gl, Geometry.cube()),
    sphere: new Mesh(gl, Geometry.sphere(20, 24, 1)),
    cone: new Mesh(gl, Geometry.cone(28, 1, 2, true)),
    cylinder: new Mesh(gl, Geometry.cylinder(28, 1, 2, true)),
  };

  const scene = new Scene();
  const orbit = new OrbitController(canvas);
  const renderer = new Renderer(gl, canvas);
  await renderer.init();
  renderer.setTextureLibrary(buildTextures(gl));

  const ui = new UIController(scene, meshes);

  const addObject = (type) => {
    // Dodanie nowego obiektu na scene z domyslnym materialem.
    const mesh = meshes[type] ?? meshes.cube;
    const id = scene.nextId++;
    const material = Material.default();
    material.useTexture = false;
    material.textureKey = "none";

    const obj = new SceneObject({
      id,
      name: `${objectNamePl(type)} #${id}`,
      type,
      mesh,
      material,
    });
    obj.position[0] = randSpread(4);
    obj.position[2] = randSpread(4);

    scene.addObject(obj);
    ui.rebuildObjectList();
    ui.syncSlidersFromSelected();
  };

  ui.bind({
    // Polaczenie kontrolek interfejsu z logika sceny i renderera.
    onAdd: (type) => addObject(type),
    onDelete: () => {
      scene.deleteSelected();
      ui.rebuildObjectList();
      ui.syncSlidersFromSelected();
    },
    onSelect: (i) => {
      scene.selectedIndex = i;
      ui.syncSlidersFromSelected();
    },
    onTransformChange: () => ui.applySlidersToSelected(),
    onModeChange: (mode) => { renderer.mode = mode; },
    onMaterialChange: () => ui.applyMaterialToSelected(),
    onLightChange: () => ui.applyLightToRenderer(renderer),
    onTextureChange: () => ui.applyTextureToSelected(),
    onSceneChange: () => ui.applySceneToRenderer(renderer),
  });

  addObject("cube");
  ui.applyTextureToSelected();
  ui.syncLightFromRenderer(renderer);
  ui.syncSceneFromRenderer(renderer);
  ui.applyLightToRenderer(renderer);
  ui.applySceneToRenderer(renderer);

  function frame() {
    // Glowna petla rysowania.
    renderer.render(scene, orbit);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main().catch((e) => {
  console.error(e);
  alert(e.message);
});
