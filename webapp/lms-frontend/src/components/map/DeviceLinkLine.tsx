import { Polyline, Tooltip } from 'react-leaflet';
import type { DeviceLink, LinkType } from '../../types/map';
import { LINK_COLORS, SPEED_WIDTHS } from '../../types/map';

interface DeviceLinkLineProps {
  link: DeviceLink;
}

function getLinkWidth(speed: number): number {
  // Find the closest speed tier
  const speeds = Object.keys(SPEED_WIDTHS).map(Number).sort((a, b) => a - b);
  for (const s of speeds) {
    if (speed <= s) {
      return SPEED_WIDTHS[s as keyof typeof SPEED_WIDTHS];
    }
  }
  return SPEED_WIDTHS[10000000]; // Max width for speeds above 10G
}

export function DeviceLinkLine({ link }: DeviceLinkLineProps) {
  // Ensure type is a number (API may return string)
  const linkType = Number(link.type) as LinkType;
  const color = LINK_COLORS[linkType] || '#0066ff'; // Default to blue if unknown
  const weight = getLinkWidth(Number(link.speed));

  // Convert points object to array of LatLng, sorted by key
  const positions: [number, number][] = Object.entries(link.points)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, p]) => [p.lat, p.lon] as [number, number]);

  return (
    <Polyline
      positions={positions}
      pathOptions={{
        color,
        weight,
        opacity: 0.7,
      }}
    >
      <Tooltip sticky>
        <div style={{ fontSize: '12px' }}>
          <div><strong>{link.typename}</strong></div>
          <div>{link.speedname}</div>
          {link.technologyname && <div>{link.technologyname}</div>}
        </div>
      </Tooltip>
    </Polyline>
  );
}

export default DeviceLinkLine;
