// src/js/ui/UIController.js
function hexToRgb01(hex) {
  const h = (hex ?? "#ffffff").replace("#", "");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function rgb01ToHex(rgb) {
  const to255 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const r = to255(rgb[0]).toString(16).padStart(2, "0");
  const g = to255(rgb[1]).toString(16).padStart(2, "0");
  const b = to255(rgb[2]).toString(16).padStart(2, "0");
  return `#${r}${g}${b}`;
}

const idOf = (i, name) => `l${i}_${name}`;

export class UIController {
  constructor(scene, meshes) {
    // Warstwa posrednia miedzy HTML a obiektami Scene/Renderer.
    this.scene = scene;
    this.meshes = meshes;
    this.$ = (id) => document.getElementById(id);

    this.addType = this.$("addType");
    this.btnAdd = this.$("btnAdd");
    this.btnDel = this.$("btnDel");
    this.objectList = this.$("objectList");
    this.renderMode = this.$("renderMode");
    this.lightEditorSelect = this.$("lightEditorSelect");
    this.lightSections = [0, 1, 2].map((i) => this.$(`lightSec${i}`));
    this.quickLightEnabled = [0, 1, 2].map((i) => this.$(`quick_l${i}_enabled`));

    this.obj = {
      px: this.$("obj_px"), py: this.$("obj_py"), pz: this.$("obj_pz"),
      rx: this.$("obj_rx"), ry: this.$("obj_ry"), rz: this.$("obj_rz"),
      s: this.$("obj_s"),
    };

    this.sceneTr = {
      px: this.$("scene_px"), py: this.$("scene_py"), pz: this.$("scene_pz"),
      rx: this.$("scene_rx"), ry: this.$("scene_ry"), rz: this.$("scene_rz"),
      s: this.$("scene_s"),
    };

    this.matAmbient = this.$("matAmbient");
    this.matDiffuse = this.$("matDiffuse");
    this.matSpecular = this.$("matSpecular");
    this.matShiny = this.$("matShiny");
    this.matShinyVal = this.$("matShinyVal");
    this.texSelect = this.$("texSelect");

    this.light = [0, 1, 2].map((i) => ({
      enabled: this.$(idOf(i, "enabled")),
      type: this.$(idOf(i, "type")),
      px: this.$(idOf(i, "px")),
      py: this.$(idOf(i, "py")),
      pz: this.$(idOf(i, "pz")),
      dx: this.$(idOf(i, "dx")),
      dy: this.$(idOf(i, "dy")),
      dz: this.$(idOf(i, "dz")),
      amb: this.$(idOf(i, "amb")),
      diff: this.$(idOf(i, "diff")),
      spec: this.$(idOf(i, "spec")),
      attC: this.$(idOf(i, "attc")),
      attL: this.$(idOf(i, "attl")),
      attQ: this.$(idOf(i, "attq")),
      coneInner: this.$(idOf(i, "cone_inner")),
      coneOuter: this.$(idOf(i, "cone_outer")),
    }));
  }

  bind({
    onAdd, onDelete, onSelect, onTransformChange, onModeChange,
    onMaterialChange, onLightChange, onTextureChange, onSceneChange,
  }) {
    // Rejestracja obslugi wszystkich kontrolek panelu.
    this.btnAdd?.addEventListener("click", () => onAdd(this.addType?.value ?? "cube"));
    this.btnDel?.addEventListener("click", () => onDelete());
    this.texSelect?.addEventListener("change", () => onTextureChange?.());
    this.renderMode?.addEventListener("change", () => onModeChange(this.renderMode.value));

    this.objectList?.addEventListener("change", () => {
      const i = parseInt(this.objectList.value, 10);
      onSelect(i);
    });

    Object.values(this.obj).forEach((el) => el?.addEventListener("input", () => onTransformChange()));
    Object.values(this.sceneTr).forEach((el) => el?.addEventListener("input", () => onSceneChange?.()));

    [this.matAmbient, this.matDiffuse, this.matSpecular, this.matShiny].forEach((el) => {
      el?.addEventListener("input", () => {
        if (this.matShinyVal && this.matShiny) this.matShinyVal.textContent = this.matShiny.value;
        onMaterialChange();
      });
    });

    this.light.forEach((L) => {
      Object.values(L).forEach((el) => el?.addEventListener("input", () => onLightChange?.()));
      L.enabled?.addEventListener("change", () => onLightChange?.());
      L.type?.addEventListener("change", () => onLightChange?.());
    });

    this.lightEditorSelect?.addEventListener("change", () => {
      const i = parseInt(this.lightEditorSelect.value ?? "0", 10);
      this.showLightEditor(i);
    });

    this.quickLightEnabled.forEach((el, i) => {
      el?.addEventListener("change", () => {
        const real = this.light[i];
        if (real?.enabled) real.enabled.checked = !!el.checked;
        onLightChange?.();
      });
    });

    this.light.forEach((L, i) => {
      L.enabled?.addEventListener("change", () => this.syncQuickLightEnabled(i));
    });

    this.showLightEditor(parseInt(this.lightEditorSelect?.value ?? "0", 10));
    this.syncQuickLightEnabled();
  }

  showLightEditor(index) {
    // Pokazuje panel konfiguracji tylko dla wybranego swiatla.
    const iSel = Number.isFinite(index) ? Math.max(0, Math.min(2, index | 0)) : 0;
    this.lightSections.forEach((sec, i) => {
      if (!sec) return;
      sec.classList.toggle("active", i === iSel);
    });
    if (this.lightEditorSelect) this.lightEditorSelect.value = String(iSel);
  }

  syncQuickLightEnabled(index = null) {
    // Synchronizacja szybkich checkboxow L1/L2/L3 z glownymi kontrolkami.
    if (index == null) {
      for (let i = 0; i < 3; i++) this.syncQuickLightEnabled(i);
      return;
    }
    const real = this.light[index];
    const quick = this.quickLightEnabled[index];
    if (!real?.enabled || !quick) return;
    quick.checked = !!real.enabled.checked;
  }

  rebuildObjectList() {
    // Odtwarza liste obiektow po dodaniu/usunieciu.
    if (!this.objectList) return;
    this.objectList.innerHTML = "";
    for (let i = 0; i < this.scene.objects.length; i++) {
      const o = this.scene.objects[i];
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = o.name;
      this.objectList.appendChild(opt);
    }
    if (this.scene.selectedIndex >= 0) this.objectList.value = String(this.scene.selectedIndex);
  }

  syncSlidersFromSelected() {
    // Przepisuje dane aktywnego obiektu do kontrolek UI.
    const obj = this.scene.selected;
    if (!obj) return;

    this.obj.px.value = obj.position[0];
    this.obj.py.value = obj.position[1];
    this.obj.pz.value = obj.position[2];
    this.obj.rx.value = obj.rotation[0];
    this.obj.ry.value = obj.rotation[1];
    this.obj.rz.value = obj.rotation[2];
    this.obj.s.value = obj.scale;

    if (obj.material) {
      if (this.matAmbient) this.matAmbient.value = rgb01ToHex(obj.material.ambient);
      if (this.matDiffuse) this.matDiffuse.value = rgb01ToHex(obj.material.diffuse);
      if (this.matSpecular) this.matSpecular.value = rgb01ToHex(obj.material.specular);
      if (this.matShiny) this.matShiny.value = String(obj.material.shininess ?? 64);
      if (this.matShinyVal && this.matShiny) this.matShinyVal.textContent = this.matShiny.value;
      if (this.texSelect) this.texSelect.value = obj.material.textureKey ?? "none";
    }
  }

  applySlidersToSelected() {
    // Przepisuje wartosci suwakow do aktywnego obiektu.
    const obj = this.scene.selected;
    if (!obj) return;

    obj.position[0] = parseFloat(this.obj.px.value);
    obj.position[1] = parseFloat(this.obj.py.value);
    obj.position[2] = parseFloat(this.obj.pz.value);
    obj.rotation[0] = parseFloat(this.obj.rx.value);
    obj.rotation[1] = parseFloat(this.obj.ry.value);
    obj.rotation[2] = parseFloat(this.obj.rz.value);
    obj.scale = parseFloat(this.obj.s.value);
  }

  applyMaterialToSelected() {
    // Aktualizacja materialu aktywnego obiektu.
    const obj = this.scene.selected;
    if (!obj || !obj.material) return;

    if (this.matAmbient) obj.material.ambient = hexToRgb01(this.matAmbient.value);
    if (this.matDiffuse) obj.material.diffuse = hexToRgb01(this.matDiffuse.value);
    if (this.matSpecular) obj.material.specular = hexToRgb01(this.matSpecular.value);
    if (this.matShiny) obj.material.shininess = parseFloat(this.matShiny.value);
  }

  applyTextureToSelected() {
    // Zmiana typu tekstury dla aktywnego obiektu.
    const obj = this.scene.selected;
    if (!obj || !obj.material || !this.texSelect) return;
    const key = this.texSelect.value;
    obj.material.textureKey = key;
    obj.material.useTexture = key !== "none";
  }

  applySceneToRenderer(renderer) {
    // Zmiana globalnej transformacji sceny.
    if (!renderer) return;
    renderer.setSceneTransform({
      pos: [
        parseFloat(this.sceneTr.px.value),
        parseFloat(this.sceneTr.py.value),
        parseFloat(this.sceneTr.pz.value),
      ],
      rot: [
        parseFloat(this.sceneTr.rx.value),
        parseFloat(this.sceneTr.ry.value),
        parseFloat(this.sceneTr.rz.value),
      ],
      scale: parseFloat(this.sceneTr.s.value),
    });
  }

  syncSceneFromRenderer(renderer) {
    if (!renderer) return;
    this.sceneTr.px.value = String(renderer.scenePos[0]);
    this.sceneTr.py.value = String(renderer.scenePos[1]);
    this.sceneTr.pz.value = String(renderer.scenePos[2]);
    this.sceneTr.rx.value = String(renderer.sceneRot[0]);
    this.sceneTr.ry.value = String(renderer.sceneRot[1]);
    this.sceneTr.rz.value = String(renderer.sceneRot[2]);
    this.sceneTr.s.value = String(renderer.sceneScale);
  }

  applyLightToRenderer(renderer) {
    // Aktualizacja parametrow wszystkich zrodel swiatla.
    if (!renderer) return;
    for (let i = 0; i < 3; i++) {
      const L = this.light[i];
      renderer.setLight(i, {
        enabled: L.enabled?.checked ? 1 : 0,
        type: parseInt(L.type?.value ?? "0", 10),
        pos: [parseFloat(L.px.value), parseFloat(L.py.value), parseFloat(L.pz.value)],
        dir: [parseFloat(L.dx.value), parseFloat(L.dy.value), parseFloat(L.dz.value)],
        ambient: hexToRgb01(L.amb.value),
        diffuse: hexToRgb01(L.diff.value),
        specular: hexToRgb01(L.spec.value),
        att: [parseFloat(L.attC.value), parseFloat(L.attL.value), parseFloat(L.attQ.value)],
        cone: [parseFloat(L.coneInner?.value ?? "0.95"), parseFloat(L.coneOuter?.value ?? "0.85")],
      });
    }
  }

  syncLightFromRenderer(renderer) {
    // Przepisuje aktualne parametry swiatel do formularza.
    if (!renderer) return;
    for (let i = 0; i < 3; i++) {
      const src = renderer.lights[i];
      const L = this.light[i];
      if (!src || !L) continue;

      if (L.enabled) L.enabled.checked = !!src.enabled;
      if (L.type) L.type.value = String(src.type ?? 0);
      if (L.px) L.px.value = String(src.pos?.[0] ?? 0);
      if (L.py) L.py.value = String(src.pos?.[1] ?? 0);
      if (L.pz) L.pz.value = String(src.pos?.[2] ?? 0);
      if (L.dx) L.dx.value = String(src.dir?.[0] ?? 0);
      if (L.dy) L.dy.value = String(src.dir?.[1] ?? -1);
      if (L.dz) L.dz.value = String(src.dir?.[2] ?? 0);
      if (L.amb) L.amb.value = rgb01ToHex(src.ambient ?? [0, 0, 0]);
      if (L.diff) L.diff.value = rgb01ToHex(src.diffuse ?? [1, 1, 1]);
      if (L.spec) L.spec.value = rgb01ToHex(src.specular ?? [1, 1, 1]);
      if (L.attC) L.attC.value = String(src.att?.[0] ?? 1);
      if (L.attL) L.attL.value = String(src.att?.[1] ?? 0);
      if (L.attQ) L.attQ.value = String(src.att?.[2] ?? 0);
      if (L.coneInner) L.coneInner.value = String(src.cone?.[0] ?? 0.95);
      if (L.coneOuter) L.coneOuter.value = String(src.cone?.[1] ?? 0.85);
    }
    this.syncQuickLightEnabled();
    this.showLightEditor(parseInt(this.lightEditorSelect?.value ?? "0", 10));
  }
}
