// Small geometry helpers for tools/make-map.mjs (build-time only; the site never loads this).

/**
 * Equirectangular projection of a lon/lat box onto a canvas `width` px wide,
 * horizontally scaled by cos(mid-latitude) so shapes are not stretched. Pass box.refLat to fix
 * that latitude, so growing the box north or south does not rescale what is already placed on it.
 */
export function makeProjection(box, width) {
  const { lonMin, lonMax, latMin, latMax } = box;
  const midLat = (box.refLat ?? (latMin + latMax) / 2) * (Math.PI / 180);
  const lonSpan = lonMax - lonMin;
  const latSpan = latMax - latMin;
  const height = (width * latSpan) / (lonSpan * Math.cos(midLat));
  return {
    height,
    project(lon, lat) {
      return [((lon - lonMin) / lonSpan) * width, ((latMax - lat) / latSpan) * height];
    },
  };
}

function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inPolygon(lon, lat, rings) {
  if (!inRing(lon, lat, rings[0])) return false;
  for (let k = 1; k < rings.length; k++) if (inRing(lon, lat, rings[k])) return false;
  return true;
}

/** True when lon/lat lies inside a GeoJSON Polygon or MultiPolygon (holes excluded). */
export function pointInGeometry(lon, lat, geometry) {
  if (geometry.type === "Polygon") return inPolygon(lon, lat, geometry.coordinates);
  if (geometry.type === "MultiPolygon") return geometry.coordinates.some((poly) => inPolygon(lon, lat, poly));
  return false;
}

/**
 * Point and heading at `t` along the quadratic Bezier p0 -> (control c) -> p1, for placing a
 * direction arrow on a route leg. Angle is in degrees, SVG convention (0 = +x, 90 = +y/down).
 */
export function legArrow(p0, c, p1, t = 0.5) {
  const u = 1 - t;
  const at = (i) => u * u * p0[i] + 2 * u * t * c[i] + t * t * p1[i];
  const slope = (i) => 2 * u * (c[i] - p0[i]) + 2 * t * (p1[i] - c[i]);
  const round = (v) => Math.round(v * 10) / 10 + 0; // + 0 turns -0 into 0
  return { x: round(at(0)), y: round(at(1)), angle: round((Math.atan2(slope(1), slope(0)) * 180) / Math.PI) };
}
