// src/js/engine/mesh.js
function buildLineIndicesFromTriangles(triIndices) {
  // Z indeksów trójkątów budujemy unikalne krawędzie do trybu siatki (wireframe).
  const edges = new Set();
  const out = [];

  const addEdge = (i, j) => {
    const a = Math.min(i, j);
    const b = Math.max(i, j);
    const key = a + "," + b;
    if (!edges.has(key)) { edges.add(key); out.push(a, b); }
  };

  for (let i = 0; i < triIndices.length; i += 3) {
    const a = triIndices[i], b = triIndices[i + 1], c = triIndices[i + 2];
    addEdge(a, b); addEdge(b, c); addEdge(c, a);
  }

  return new Uint16Array(out);
}

function buildLineIndicesForNonIndexedTriangles(vertexCount) {
  const out = [];
  for (let i = 0; i < vertexCount; i += 3) out.push(i, i + 1, i + 1, i + 2, i + 2, i);
  return new Uint16Array(out);
}

export class Mesh {
    constructor(gl, { positions, normals, uvs, indices })  {
    this.gl = gl;
    this.vertexCount = positions.length / 3;
    this.indexCount = indices ? indices.length : 0;

    // positions VBO
    this.posVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posVbo);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    // normals VBO
    this.nrmVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.nrmVbo);
    gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);

    // UVs (fallback jeśli brak)
    if (!uvs) {
    const count = positions.length / 3;
    const tmp = new Float32Array(count * 2);
    uvs = tmp; // same zera
    }

    this.uvVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvVbo);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);

    // VAO dla trybu pełnego: pozycja + normalna + UV.
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.nrmVbo);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvVbo);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    if (indices) {
      this.ebo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ebo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    } else {
      this.ebo = null;
    }
    gl.bindVertexArray(null);

    // Osobny VAO do rysowania samych krawędzi.
    const lineIndices = indices
      ? buildLineIndicesFromTriangles(indices)
      : buildLineIndicesForNonIndexedTriangles(this.vertexCount);

    this.lineIndexCount = lineIndices.length;

    this.lineVao = gl.createVertexArray();
    gl.bindVertexArray(this.lineVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    this.lineEbo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.lineEbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, lineIndices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);
  }

  drawSolid() {
    // Rysowanie powierzchni obiektu (TRIANGLES).
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    if (this.indexCount > 0) gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
    else gl.drawArrays(gl.TRIANGLES, 0, this.vertexCount);
  }

  drawWire() {
    // Rysowanie tylko siatki krawędzi (LINES).
    const gl = this.gl;
    gl.bindVertexArray(this.lineVao);
    gl.drawElements(gl.LINES, this.lineIndexCount, gl.UNSIGNED_SHORT, 0);
  }
}
