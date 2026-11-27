/**
 * Computes a GeoJSON Polygon representing the Earth's night-side hemisphere
 * (Solar Terminator) for the given UTC Date.
 */
export function buildNightTerminatorGeoJson(date: Date = new Date()): GeoJSON.FeatureCollection {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;

  // Julian day / solar declination approximation
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const dayOfYear = (date.getTime() - startOfYear.getTime()) / 86400000 + 1;
  const decl = 23.44 * Math.sin(rad * ((360 / 365) * (dayOfYear - 81)));

  // Subsolar longitude from UTC hours
  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const sunLng = (12 - utcHours) * 15;

  const coords: [number, number][] = [];
  const tanDecl = Math.tan(decl * rad);

  for (let lng = -180; lng <= 180; lng += 3) {
    const hourAngle = (lng - sunLng) * rad;
    let lat = Math.atan(-Math.cos(hourAngle) / (tanDecl || 1e-6)) * deg;
    lat = Math.max(-85, Math.min(85, lat));
    coords.push([lng, lat]);
  }

  // Close polygon towards the night pole (South if decl > 0, North if decl < 0)
  const nightPoleLat = decl >= 0 ? -85 : 85;
  coords.push([180, nightPoleLat]);
  coords.push([-180, nightPoleLat]);
  coords.push(coords[0]);

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [coords],
        },
      },
    ],
  };
}
