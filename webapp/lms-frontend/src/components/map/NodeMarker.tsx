import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { MapNode } from '../../types/map';
import { STATE_COLORS, LINK_COLORS } from '../../types/map';
import { formatTimeAgo } from '../../utils/formatTime';

interface NodeMarkerProps {
  node: MapNode;
  onPing?: (ip: string) => void;
  onClick?: (node: MapNode) => void;
}

// Create node icon based on state and link type (larger for mobile)
function createNodeIcon(state: 0 | 1 | 2, linktype: number): L.DivIcon {
  const stateColor = STATE_COLORS[state];
  const linkColor = LINK_COLORS[linktype as 0 | 1 | 2] || '#888';

  return L.divIcon({
    className: 'node-marker',
    html: `
      <div style="
        width: 22px;
        height: 22px;
        background: ${stateColor};
        border: 3px solid ${linkColor};
        border-radius: 50%;
        box-shadow: 0 2px 6px rgba(0,0,0,0.4);
      "></div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11],
  });
}

export function NodeMarker({ node, onPing, onClick }: NodeMarkerProps) {
  const icon = createNodeIcon(node.state, node.linktype);

  const handleClick = () => {
    if (onClick) {
      onClick(node);
    }
  };

  const stateLabel = node.state === 1 ? 'Online' : node.state === 2 ? 'Offline' : 'Nieznany';
  const stateColor = STATE_COLORS[node.state];

  return (
    <Marker
      position={[node.lat, node.lon]}
      icon={icon}
      eventHandlers={{
        click: handleClick,
      }}
    >
      <Popup maxWidth={260} minWidth={220}>
        <div style={{ padding: '4px' }}>
          <h6 style={{
            margin: '0 0 10px 0',
            borderBottom: '2px solid #eee',
            paddingBottom: '6px',
            fontSize: '14px',
            fontWeight: '600'
          }}>
            {node.name}
          </h6>

          <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{
                display: 'inline-block',
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: stateColor,
              }}></span>
              <strong>{stateLabel}</strong>
            </div>

            {node.lastonline && (
              <div style={{ color: '#666', fontSize: '12px', marginBottom: '6px' }}>
                Ostatnio: {formatTimeAgo(node.lastonline)}
              </div>
            )}

            {node.ipaddr && (
              <div style={{ marginBottom: '2px' }}>
                <strong>IP:</strong> {node.ipaddr}
              </div>
            )}

            {node.location && (
              <div style={{ marginBottom: '2px', fontSize: '12px', color: '#666' }}>
                📍 {node.location}
              </div>
            )}

            {node.linktypename && (
              <div style={{ marginTop: '6px', fontSize: '12px', background: '#f5f5f5', padding: '4px 6px', borderRadius: '3px' }}>
                🔗 {node.linktypename}
              </div>
            )}
          </div>

          <div style={{ marginTop: '12px', display: 'flex', gap: '6px' }}>
            {node.ipaddr && onPing && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onPing(node.ipaddr);
                }}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  fontSize: '13px',
                  background: '#2196f3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '500',
                }}
              >
                🔍 Ping
              </button>
            )}

            <a
              href={`/nodes/${node.id}`}
              style={{
                flex: 1,
                padding: '8px 12px',
                fontSize: '13px',
                background: '#ff9800',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                textDecoration: 'none',
                textAlign: 'center',
                fontWeight: '500',
              }}
            >
              📄 Szczegóły
            </a>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export default NodeMarker;
