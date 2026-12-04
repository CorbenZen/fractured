import * as THREE from 'three';

export interface MergePartSpec {
  geo: THREE.BufferGeometry;
  pos?: readonly [number, number, number];
  rot?: readonly [number, number, number];
  scale?: readonly [number, number, number];
}

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scl = new THREE.Vector3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();

/**
 * Indexed-Preserving Static BufferGeometry Merger (APEX III Phase 2):
 * Combines indexed and non-indexed geometries into a single compact indexed BufferGeometry
 * with shared vertex offsets (avoiding 2x-3x vertex bloat from `.toNonIndexed()`),
 * while preserving vertex normals, UVs, negative-scale triangle winding, bounding volumes,
 * and leaving caller/cached source geometries completely untouched.
 */
export function mergeBufferGeometries(
  parts: readonly MergePartSpec[],
): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;

  const prepared: Array<{
    geo: THREE.BufferGeometry;
    mat: THREE.Matrix4;
    normMat: THREE.Matrix3;
    vertCount: number;
    idxCount: number;
    flipWinding: boolean;
  }> = [];

  for (let i = 0; i < parts.length; i++) {
    const spec = parts[i];
    const geo = spec.geo;
    const posAttr = geo.getAttribute('position');
    if (!posAttr || posAttr.count === 0) continue;

    if (spec.pos) _pos.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    else _pos.set(0, 0, 0);

    if (spec.rot) _euler.set(spec.rot[0], spec.rot[1], spec.rot[2], 'XYZ');
    else _euler.set(0, 0, 0, 'XYZ');
    _quat.setFromEuler(_euler);

    if (spec.scale) _scl.set(spec.scale[0], spec.scale[1], spec.scale[2]);
    else _scl.set(1, 1, 1);

    const mat = new THREE.Matrix4().compose(_pos, _quat, _scl);
    const normMat = new THREE.Matrix3().getNormalMatrix(mat);
    const idxAttr = geo.index;
    const idxCount = idxAttr ? idxAttr.count : posAttr.count;

    totalVerts += posAttr.count;
    totalIndices += idxCount;
    prepared.push({
      geo,
      mat,
      normMat,
      vertCount: posAttr.count,
      idxCount,
      flipWinding: mat.determinant() < 0,
    });
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices =
    totalVerts > 65535
      ? new Uint32Array(totalIndices)
      : new Uint16Array(totalIndices);

  let vertOffset = 0;
  let idxOffset = 0;

  for (let i = 0; i < prepared.length; i++) {
    const {geo, mat, normMat, vertCount, idxCount, flipWinding} = prepared[i];
    if (!geo.getAttribute('normal')) {
      geo.computeVertexNormals();
    }
    const posAttr = geo.getAttribute('position');
    const normAttr = geo.getAttribute('normal');
    const uvAttr = geo.getAttribute('uv');

    for (let v = 0; v < vertCount; v++) {
      const dst = vertOffset + v;
      _v.fromBufferAttribute(posAttr, v).applyMatrix4(mat);
      positions[dst * 3] = _v.x;
      positions[dst * 3 + 1] = _v.y;
      positions[dst * 3 + 2] = _v.z;

      if (normAttr) {
        _n.fromBufferAttribute(normAttr, v).applyMatrix3(normMat).normalize();
        normals[dst * 3] = _n.x;
        normals[dst * 3 + 1] = _n.y;
        normals[dst * 3 + 2] = _n.z;
      }

      if (uvAttr) {
        uvs[dst * 2] = uvAttr.getX(v);
        uvs[dst * 2 + 1] = uvAttr.getY(v);
      }
    }

    const idxAttr = geo.index;
    if (idxAttr) {
      for (let t = 0; t + 2 < idxCount; t += 3) {
        const a = idxAttr.getX(t) + vertOffset;
        const b = idxAttr.getX(t + 1) + vertOffset;
        const c = idxAttr.getX(t + 2) + vertOffset;
        indices[idxOffset++] = a;
        if (flipWinding) {
          indices[idxOffset++] = c;
          indices[idxOffset++] = b;
        } else {
          indices[idxOffset++] = b;
          indices[idxOffset++] = c;
        }
      }
    } else {
      for (let t = 0; t + 2 < idxCount; t += 3) {
        const a = t + vertOffset;
        const b = t + 1 + vertOffset;
        const c = t + 2 + vertOffset;
        indices[idxOffset++] = a;
        if (flipWinding) {
          indices[idxOffset++] = c;
          indices[idxOffset++] = b;
        } else {
          indices[idxOffset++] = b;
          indices[idxOffset++] = c;
        }
      }
    }

    vertOffset += vertCount;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}
