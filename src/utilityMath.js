import * as THREE from 'three';

// Scale: 1 scene unit = 1 ft for super clean subsurface depth accuracy
export const SCENE_UNITS_PER_FT = 1.0;

// Reusable scratch vectors (zero per-frame GC allocation)
const _ab = new THREE.Vector3();
const _ap = new THREE.Vector3();
const _cand = new THREE.Vector3();

/**
 * Closest point on segment (a -> b) to point p. Writes into out.
 */
function closestPointOnSegment(p, a, b, out) {
  _ab.subVectors(b, a);
  _ap.subVectors(p, a);
  const lenSq = _ab.lengthSq();
  if (lenSq < 1e-8) {
    out.copy(a);
    return out;
  }
  const t = Math.max(0, Math.min(1, _ap.dot(_ab) / lenSq));
  return out.copy(a).addScaledVector(_ab, t);
}

/**
 * Evaluates live 3D edge-to-edge gap from the excavator bucket cutting edge
 * to every APWA utility pipe OD (subtracting pipe outer radius).
 */
export function evaluateUtilityClashes(bucketPoint, bucketHalfWidth, utilities, outResult) {
  let minGapFt = Infinity;
  let nearestUtil = utilities[0];
  let bestBucketPt = outResult.closestBucketPt;
  let bestUtilPt = outResult.closestUtilPt;

  // Test 3 sample points across bucket width (left tooth, center, right tooth)
  for (let u = 0; u < utilities.length; u++) {
    const util = utilities[u];
    const r = util.radiusUnits;

    for (let s = -1; s <= 1; s++) {
      const sampleX = bucketPoint.x + s * bucketHalfWidth * 0.45;
      const sampleZ = bucketPoint.z;
      const sampleY = bucketPoint.y;

      _cand.set(sampleX, sampleY, sampleZ);
      closestPointOnSegment(_cand, util.start, util.end, outResult._tmpPt);

      const centerDist = _cand.distanceTo(outResult._tmpPt);
      const surfaceGap = Math.max(0, centerDist - r);

      if (surfaceGap < minGapFt) {
        minGapFt = surfaceGap;
        nearestUtil = util;
        bestBucketPt.copy(_cand);
        // Point on pipe surface facing the bucket
        outResult._dir.subVectors(_cand, outResult._tmpPt);
        if (outResult._dir.lengthSq() > 1e-6) {
          outResult._dir.normalize();
          bestUtilPt.copy(outResult._tmpPt).addScaledVector(outResult._dir, r);
        } else {
          bestUtilPt.copy(outResult._tmpPt);
        }
      }
    }
  }

  outResult.minGapFt = minGapFt;
  outResult.nearest = nearestUtil;
  return outResult;
}
