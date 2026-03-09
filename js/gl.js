export async function fetchText(url) {
  // Wczytanie pliku tekstowego (np. shadera) z kontrola bledu HTTP.
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed ${res.status} for ${url}`);
  return await res.text();
}

export function compileShader(gl, type, source, label = "shader") {
  // Kompilacja pojedynczego shadera GLSL.
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);

  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) || "(no log)";
    gl.deleteShader(sh);
    throw new Error(`❌ ${label} compile error:\n${log}\n--- source ---\n${source}`);
  }
  return sh;
}

export function createProgram(gl, vs, fs) {
  // Linkowanie shadera vertex + fragment w gotowy program GPU.
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || "(no log)";
    gl.deleteProgram(prog);
    throw new Error(`❌ program link error:\n${log}`);
  }
  return prog;
}

export function resizeCanvasToDisplaySize(gl, canvas) {
  // Synchronizacja rozmiaru bufora rysowania z rozmiarem CSS i DPR.
  const dpr = window.devicePixelRatio || 1;
  const w = Math.floor(canvas.clientWidth * dpr);
  const h = Math.floor(canvas.clientHeight * dpr);

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    return true;
  }
  return false;
}
