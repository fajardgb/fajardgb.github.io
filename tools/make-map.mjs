// Build-time script: generates the dotted map SVGs used by the "Path so far" timeline.
// Run from the repo root: node tools/make-map.mjs
// Land data: Natural Earth 1:50m land (public domain), cached in tools/.cache/.
import fs from "node:fs";
import { makeProjection, pointInGeometry } from "./geo.mjs";

const SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson";
const CACHE = new URL("./.cache/ne_50m_land.geojson", import.meta.url);

const MAPS = {
  // Runs down to Cape Horn: the page shows as much of the south as it needs to match the bio's height.
  americas: { box: { lonMin: -100, lonMax: -30, latMin: -56, latMax: 50, refLat: 12.5 }, width: 600, step: 1.25, out: "imgs/web/map-americas.svg" },
  northeast: { box: { lonMin: -76.5, lonMax: -69.5, latMin: 39, latMax: 45 }, width: 360, step: 0.12, out: "imgs/web/map-northeast.svg" },
};

const STOPS = {
  lima: [-77.04, -12.05],
  nj: [-74.5, 40.3],
  bc: [-71.17, 42.34],
  columbia: [-73.96, 40.81],
  dartmouth: [-72.29, 43.7],
};

async function loadLand() {
  if (!fs.existsSync(CACHE)) {
    fs.mkdirSync(new URL("./.cache/", import.meta.url), { recursive: true });
    const res = await fetch(SOURCE);
    if (!res.ok) throw new Error(`download failed: ${res.status}`);
    fs.writeFileSync(CACHE, await res.text());
  }
  const geo = JSON.parse(fs.readFileSync(CACHE, "utf8"));
  // Split into polygons with bounding boxes so the grid test can skip most of them.
  const polys = [];
  for (const f of geo.features) {
    const g = f.geometry;
    const list = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    for (const coords of list) {
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [x, y] of coords[0]) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      polys.push({ bbox: [x0, y0, x1, y1], geometry: { type: "Polygon", coordinates: coords } });
    }
  }
  return polys;
}

const isLand = (polys, lon, lat) =>
  polys.some(({ bbox: [x0, y0, x1, y1], geometry }) => lon >= x0 && lon <= x1 && lat >= y0 && lat <= y1 && pointInGeometry(lon, lat, geometry));

const r1 = (n) => Math.round(n * 10) / 10;

const polys = await loadLand();
const report = {};
for (const [name, m] of Object.entries(MAPS)) {
  const { box, width, step } = m;
  const { height, project } = makeProjection(box, width);
  const radius = r1(0.32 * ((width * step) / (box.lonMax - box.lonMin)));
  const dots = [];
  for (let lat = box.latMax - step / 2; lat > box.latMin; lat -= step) {
    for (let lon = box.lonMin + step / 2; lon < box.lonMax; lon += step) {
      if (isLand(polys, lon, lat)) {
        const [x, y] = project(lon, lat);
        dots.push(`<circle cx="${r1(x)}" cy="${r1(y)}" r="${radius}"/>`);
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${r1(height)}"><g fill="#000">${dots.join("")}</g></svg>\n`;
  fs.writeFileSync(m.out, svg);
  const stops = {};
  for (const [key, [lon, lat]] of Object.entries(STOPS)) {
    if (lon >= box.lonMin && lon <= box.lonMax && lat >= box.latMin && lat <= box.latMax) stops[key] = project(lon, lat).map(r1);
  }
  report[name] = { viewBox: `0 0 ${width} ${r1(height)}`, dots: dots.length, bytes: svg.length, stops };
}
// Where the northeast inset sits on the americas map.
const main = makeProjection(MAPS.americas.box, MAPS.americas.width);
const nb = MAPS.northeast.box;
const [ix0, iy0] = main.project(nb.lonMin, nb.latMax);
const [ix1, iy1] = main.project(nb.lonMax, nb.latMin);
report.insetOnAmericas = { x: r1(ix0), y: r1(iy0), w: r1(ix1 - ix0), h: r1(iy1 - iy0) };
console.log(JSON.stringify(report, null, 2));
