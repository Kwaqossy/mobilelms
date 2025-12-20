import { Polyline, Tooltip } from 'react-leaflet';
import type { NodeLink, LinkType } from '../../types/map';
import { LINK_COLORS } from '../../types/map';

interface NodeLinkLineProps {
  link: NodeLink;
}

export function NodeLinkLine({ link }: NodeLinkLineProps) {
  // Ensure type is a number (API may return string)
  const linkType = Number(link.type) as LinkType;
  const color = LINK_COLORS[linkType] || '#0066ff';

  const positions: [number, number][] = [
    [Number(link.nodelat), Number(link.nodelon)],
    [Number(link.netdevlat), Number(link.netdevlon)],
  ];

  return (
    <Polyline
      positions={positions}
      pathOptions={{
        color,
        weight: 1,
        opacity: 0.6,
        dashArray: '3, 6',
      }}
    >
      <Tooltip sticky>
        <div style={{ fontSize: '11px' }}>
          <div>{link.typename}</div>
          {link.speedname && <div>{link.speedname}</div>}
        </div>
      </Tooltip>
    </Polyline>
  );
}

export default NodeLinkLine;
