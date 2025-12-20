import { Polygon, Tooltip } from 'react-leaflet';
import * as turf from '@turf/turf';
import type { RadioSector } from '../../types/map';

interface RadioSectorPolygonProps {
  sector: RadioSector;
  centerLat: number;
  centerLon: number;
}

// Create sector polygon using turf.js
function createSectorPolygon(
  centerLat: number,
  centerLon: number,
  azimuth: number,
  width: number,
  range: number // in meters
): [number, number][] {
  const center = turf.point([centerLon, centerLat]);

  // Calculate start and end angles
  const startAngle = azimuth - width / 2;
  const endAngle = azimuth + width / 2;

  // Create arc points
  const steps = Math.max(8, Math.ceil(width / 5)); // More points for wider sectors
  const points: [number, number][] = [[centerLat, centerLon]];

  for (let i = 0; i <= steps; i++) {
    const angle = startAngle + (endAngle - startAngle) * (i / steps);
    // turf.destination uses bearing (0 = north, clockwise)
    const destination = turf.destination(center, range / 1000, angle, { units: 'kilometers' });
    const coords = destination.geometry.coordinates;
    points.push([coords[1], coords[0]]);
  }

  // Close the polygon
  points.push([centerLat, centerLon]);

  return points;
}

// Get color based on frequency
function getFrequencyColor(frequency?: number): string {
  if (!frequency) return 'rgba(100, 100, 255, 0.3)';

  // Different colors for different frequency bands
  if (frequency < 1000) return 'rgba(0, 150, 255, 0.3)'; // Sub-1GHz - blue
  if (frequency < 3000) return 'rgba(0, 200, 100, 0.3)'; // 1-3GHz - green
  if (frequency < 6000) return 'rgba(255, 200, 0, 0.3)'; // 3-6GHz - yellow
  if (frequency < 25000) return 'rgba(255, 100, 0, 0.3)'; // 6-25GHz - orange
  return 'rgba(255, 50, 50, 0.3)'; // 25GHz+ - red
}

export function RadioSectorPolygon({ sector, centerLat, centerLon }: RadioSectorPolygonProps) {
  // Skip if no valid data
  if (!sector.azimuth || !sector.width || !sector.rsrange) {
    return null;
  }

  const positions = createSectorPolygon(
    centerLat,
    centerLon,
    sector.azimuth,
    sector.width,
    sector.rsrange
  );

  const fillColor = getFrequencyColor(sector.frequency);
  const strokeColor = fillColor.replace('0.3', '0.8');

  return (
    <Polygon
      positions={positions}
      pathOptions={{
        color: strokeColor,
        fillColor,
        fillOpacity: 0.3,
        weight: 1,
      }}
    >
      <Tooltip sticky>
        <div style={{ fontSize: '11px' }}>
          <div><strong>{sector.name}</strong></div>
          <div>Azymut: {sector.azimuth}°</div>
          <div>Szerokość: {sector.width}°</div>
          <div>Zasięg: {(sector.rsrange / 1000).toFixed(1)} km</div>
          {sector.frequency && <div>Częstotliwość: {sector.frequency} MHz</div>}
          {sector.bandwidth && <div>Pasmo: {sector.bandwidth} MHz</div>}
        </div>
      </Tooltip>
    </Polygon>
  );
}

export default RadioSectorPolygon;
