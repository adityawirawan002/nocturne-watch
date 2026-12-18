export function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(target, current) {
  return normalizeAngle(target - current);
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function rectToSegments(rect) {
  const x1 = rect.x;
  const y1 = rect.y;
  const x2 = rect.x + rect.w;
  const y2 = rect.y + rect.h;
  return [
    { ax: x1, ay: y1, bx: x2, by: y1 },
    { ax: x2, ay: y1, bx: x2, by: y2 },
    { ax: x2, ay: y2, bx: x1, by: y2 },
    { ax: x1, ay: y2, bx: x1, by: y1 },
  ];
}

export function collectBlockerSegments(rects) {
  const segments = [];
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    const x1 = r.x;
    const y1 = r.y;
    const x2 = r.x + r.w;
    const y2 = r.y + r.h;
    segments.push(
      { ax: x1, ay: y1, bx: x2, by: y1 },
      { ax: x2, ay: y1, bx: x2, by: y2 },
      { ax: x2, ay: y2, bx: x1, by: y2 },
      { ax: x1, ay: y2, bx: x1, by: y1 }
    );
  }
  return segments;
}

export function raySegmentDistance(ox, oy, dx, dy, seg, maxDist) {
  const sx = seg.bx - seg.ax;
  const sy = seg.by - seg.ay;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-8) return maxDist;

  const qpx = seg.ax - ox;
  const qpy = seg.ay - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  if (t < 0 || t > maxDist) return maxDist;

  const u = (qpx * dy - qpy * dx) / denom;
  if (u < -1e-6 || u > 1 + 1e-6) return maxDist;

  return t;
}

export function segmentIntersectsSegment(ax, ay, bx, by, cx, cy, dx, dy) {
  const rX = bx - ax;
  const rY = by - ay;
  const sX = dx - cx;
  const sY = dy - cy;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-8) return false;

  const qpx = cx - ax;
  const qpy = cy - ay;
  const t = (qpx * sY - qpy * sX) / denom;
  const u = (qpx * rY - qpy * rX) / denom;
  return t > 0.0001 && t < 0.9999 && u >= 0 && u <= 1;
}

export function hasLineOfSight(ax, ay, bx, by, segments) {
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (segmentIntersectsSegment(ax, ay, bx, by, s.ax, s.ay, s.bx, s.by)) {
      return false;
    }
  }
  return true;
}

export function castVisionPolygon(ox, oy, facing, halfFov, range, segments, arcSteps = 40) {
  const nearby = [];
  const pad = range + 140;
  const minX = ox - pad;
  const maxX = ox + pad;
  const minY = oy - pad;
  const maxY = oy + pad;

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (
      (s.ax < minX && s.bx < minX) ||
      (s.ax > maxX && s.bx > maxX) ||
      (s.ay < minY && s.by < minY) ||
      (s.ay > maxY && s.by > maxY)
    ) {
      continue;
    }
    nearby.push(s);
  }

  const relAngles = [];
  for (let i = 0; i <= arcSteps; i++) {
    const frac = i / arcSteps;
    relAngles.push(-halfFov + frac * halfFov * 2);
  }

  const eps = 0.0008;
  for (let i = 0; i < nearby.length; i++) {
    const s = nearby[i];
    const pts = [
      [s.ax, s.ay],
      [s.bx, s.by],
    ];
    for (let k = 0; k < 2; k++) {
      const px = pts[k][0];
      const py = pts[k][1];
      if (Math.hypot(px - ox, py - oy) > range + 24) continue;
      const a = Math.atan2(py - oy, px - ox);
      const rel = angleDiff(a, facing);
      if (rel >= -halfFov - eps && rel <= halfFov + eps) {
        relAngles.push(clamp(rel - eps, -halfFov, halfFov));
        relAngles.push(clamp(rel, -halfFov, halfFov));
        relAngles.push(clamp(rel + eps, -halfFov, halfFov));
      }
    }
  }

  relAngles.sort((a, b) => a - b);

  const polygon = [{ x: ox, y: oy }];
  let lastRel = -999;
  for (let i = 0; i < relAngles.length; i++) {
    const rel = relAngles[i];
    if (rel - lastRel < 0.0002) continue;
    lastRel = rel;
    const worldAngle = facing + rel;
    const dx = Math.cos(worldAngle);
    const dy = Math.sin(worldAngle);
    let best = range;
    for (let j = 0; j < nearby.length; j++) {
      const hit = raySegmentDistance(ox, oy, dx, dy, nearby[j], best);
      if (hit < best) best = hit;
    }
    polygon.push({
      x: ox + dx * best,
      y: oy + dy * best,
    });
  }

  return polygon;
}

export function resolveCircleWalls(pos, radius, blockers) {
  let x = pos.x;
  let y = pos.y;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < blockers.length; i++) {
      const r = blockers[i];
      const cx = clamp(x, r.x, r.x + r.w);
      const cy = clamp(y, r.y, r.y + r.h);
      const dx = x - cx;
      const dy = y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < radius * radius) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = radius - d;
          x += (dx / d) * push;
          y += (dy / d) * push;
        } else {
          const left = x - r.x;
          const right = r.x + r.w - x;
          const top = y - r.y;
          const bottom = r.y + r.h - y;
          const minPen = Math.min(left, right, top, bottom);
          if (minPen === left) x = r.x - radius;
          else if (minPen === right) x = r.x + r.w + radius;
          else if (minPen === top) y = r.y - radius;
          else y = r.y + r.h + radius;
        }
      }
    }
  }
  pos.x = x;
  pos.y = y;
}

export function pointInRect(x, y, rect, pad = 0) {
  return (
    x >= rect.x - pad &&
    x <= rect.x + rect.w + pad &&
    y >= rect.y - pad &&
    y <= rect.y + rect.h + pad
  );
}

export function isNearCover(x, y, covers, margin = 24) {
  for (let i = 0; i < covers.length; i++) {
    if (pointInRect(x, y, covers[i], margin)) {
      return covers[i];
    }
  }
  return null;
}

export function computeLightExposure(x, y, lanterns, wallSegments) {
  let maxLight = 0;
  for (let i = 0; i < lanterns.length; i++) {
    const l = lanterns[i];
    if (!l.lit) continue;
    const d = dist(x, y, l.x, l.y);
    if (d >= l.radius) continue;
    if (!hasLineOfSight(l.x, l.y, x, y, wallSegments)) continue;
    const intensity = clamp(1 - d / l.radius, 0, 1);
    const smooth = intensity * intensity * (3 - 2 * intensity);
    if (smooth > maxLight) maxLight = smooth;
  }
  return maxLight;
}

export function pointInShadow(x, y, lanterns, wallSegments) {
  return computeLightExposure(x, y, lanterns, wallSegments) < 0.24;
}
