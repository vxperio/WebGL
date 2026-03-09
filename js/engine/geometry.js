// src/js/engine/geometry.js
export class Geometry {
 // Każda metoda zwraca surowe dane geometrii gotowe do utworzenia Mesh (pozycje, normalne, UV, indeksy).
 static cube() {
  const positions = new Float32Array([
    // front
    -1,-1, 1,  1,-1, 1,  1, 1, 1,
    -1,-1, 1,  1, 1, 1, -1, 1, 1,
    // back
    -1,-1,-1, -1, 1,-1,  1, 1,-1,
    -1,-1,-1,  1, 1,-1,  1,-1,-1,
    // left
    -1,-1,-1, -1,-1, 1, -1, 1, 1,
    -1,-1,-1, -1, 1, 1, -1, 1,-1,
    // right
     1,-1,-1,  1, 1,-1,  1, 1, 1,
     1,-1,-1,  1, 1, 1,  1,-1, 1,
    // top
    -1, 1,-1, -1, 1, 1,  1, 1, 1,
    -1, 1,-1,  1, 1, 1,  1, 1,-1,
    // bottom
    -1,-1,-1,  1,-1,-1,  1,-1, 1,
    -1,-1,-1,  1,-1, 1, -1,-1, 1,
  ]);

  const n = [];
  const pushN = (x,y,z, times) => { for (let i=0;i<times;i++) n.push(x,y,z); };
  pushN( 0, 0, 1, 6);
  pushN( 0, 0,-1, 6);
  pushN(-1, 0, 0, 6);
  pushN( 1, 0, 0, 6);
  pushN( 0, 1, 0, 6);
  pushN( 0,-1, 0, 6);

  // UV per-face (2 tri = 6 verts)
  const uvFace = [ 0,0,  1,0,  1,1,   0,0,  1,1,  0,1 ];
  const uvs = new Float32Array([
    ...uvFace, ...uvFace, ...uvFace, ...uvFace, ...uvFace, ...uvFace
  ]);

  return { positions, normals: new Float32Array(n), uvs, indices: null };
}

  static cone(segments = 28, radius = 1, height = 2, capped = true) {
    // Stożek: jeden wierzchołek + pierścień podstawy; opcjonalnie zamknięcie podstawy.
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    // apex
    positions.push(0, height / 2, 0);
    normals.push(0, 1, 0);
    uvs.push(0.5, 1.0);
    const apex = 0;

    // base ring + normal na bok: (x, slope, z)
    // slope ~ radius/height 
    const slope = radius / height;

    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const x = Math.cos(t) * radius;
      const z = Math.sin(t) * radius;

      positions.push(x, -height / 2, z);
      uvs.push(i / segments, 0.0);

      // normal boków (przybliżenie)
      let nx = Math.cos(t);
      let ny = slope;
      let nz = Math.sin(t);
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      normals.push(nx, ny, nz);
    }

    // sides
    for (let i = 1; i <= segments; i++) indices.push(apex, i, i + 1);

    if (capped) {
      const c = positions.length / 3;
      positions.push(0, -height / 2, 0);
      normals.push(0, -1, 0);
      uvs.push(0.5, 0.5);

      // base cap – normalne w dół
      for (let i = 1; i <= segments; i++) indices.push(c, i + 1, i);
    }

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  }

  static sphere(latBands = 20, lonBands = 24, radius = 1) {
  // Sfera parametryczna: siatka pasów szerokości i długości geograficznej.
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let lat = 0; lat <= latBands; lat++) {
    const v = lat / latBands;
    const theta = v * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    for (let lon = 0; lon <= lonBands; lon++) {
      const u = lon / lonBands;
      const phi = u * Math.PI * 2;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      const x = sinT * cosP;
      const y = cosT;
      const z = sinT * sinP;

      positions.push(radius * x, radius * y, radius * z);
      normals.push(x, y, z);
      uvs.push(u, 1.0 - v);
    }
  }

  const row = lonBands + 1;
  for (let lat = 0; lat < latBands; lat++) {
    for (let lon = 0; lon < lonBands; lon++) {
      const a = lat * row + lon;
      const b = a + row;
      indices.push(a, b, a + 1);
      indices.push(b, b + 1, a + 1);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}
static cylinder(segments = 28, radius = 1, height = 2, capped = true) {
  // Walec: płaszcz boczny + dwie zakrywki (góra/dół).
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  // side rings (bottom/top)
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const t = u * Math.PI * 2;
    const x = Math.cos(t) * radius;
    const z = Math.sin(t) * radius;

    // normal side
    const nx = Math.cos(t);
    const nz = Math.sin(t);

    // bottom
    positions.push(x, -height / 2, z);
    normals.push(nx, 0, nz);
    uvs.push(u, 0);

    // top
    positions.push(x, height / 2, z);
    normals.push(nx, 0, nz);
    uvs.push(u, 1);
  }

  for (let i = 0; i < segments; i++) {
    const i0 = i * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    indices.push(i0, i1, i2);
    indices.push(i1, i3, i2);
  }

  if (capped) {
    const baseIndex = positions.length / 3;

    // centers
    const cBot = baseIndex;
    positions.push(0, -height / 2, 0);
    normals.push(0, -1, 0);
    uvs.push(0.5, 0.5);

    const cTop = baseIndex + 1;
    positions.push(0, height / 2, 0);
    normals.push(0, 1, 0);
    uvs.push(0.5, 0.5);

    // cap rings 
    const ringStart = positions.length / 3;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const t = u * Math.PI * 2;
      const x = Math.cos(t) * radius;
      const z = Math.sin(t) * radius;

      // bottom cap
      positions.push(x, -height / 2, z);
      normals.push(0, -1, 0);
      uvs.push(0.5 + (x / (2 * radius)), 0.5 + (z / (2 * radius)));

      // top cap
      positions.push(x, height / 2, z);
      normals.push(0, 1, 0);
      uvs.push(0.5 + (x / (2 * radius)), 0.5 + (z / (2 * radius)));
    }

    for (let i = 0; i < segments; i++) {
      const b0 = ringStart + i * 2;
      const b1 = b0 + 2;
      indices.push(cBot, b1, b0);

      const t0 = ringStart + i * 2 + 1;
      const t1 = t0 + 2;
      indices.push(cTop, t0, t1);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}
}
