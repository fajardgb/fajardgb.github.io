// Small geometry helpers for tools/make-map.mjs (build-time only; the site never loads this).

/**
 * Equirectangular projection of a lon/lat box onto a canvas `width` px wide,
 * horizontally scaled by cos(mid-latitude) so shapes are not stretched.
 */
export function makeProjection(box, width) {
  const { lonMin, lonMax, latMin, latMax } = box;
  const midLat = ((latMin + latMax) / 2) * (Math.PI / 180);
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
