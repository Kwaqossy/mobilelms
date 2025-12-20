import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { MapDevice } from '../../types/map';
import { STATE_COLORS } from '../../types/map';
import { formatTimeAgo } from '../../utils/formatTime';

interface DeviceMarkerProps {
  device: MapDevice;
  onPing?: (ip: string) => void;
  onClick?: (device: MapDevice) => void;
}

// Create device icon based on state (larger for mobile)
function createDeviceIcon(state: 0 | 1 | 2): L.DivIcon {
  const color = STATE_COLORS[state];
  const bgColor = state === 1 ? '#e8f5e9' : state === 2 ? '#ffebee' : '#f5f5f5';

  return L.divIcon({
    className: 'device-marker',
    html: `
      <div style="
        width: 32px;
        height: 32px;
        background: ${bgColor};
        border: 4px solid ${color};
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 3px 8px rgba(0,0,0,0.4);
      ">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="${color}">
          <path d="M21 2H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h7v2H8v2h8v-2h-2v-2h7c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H3V4h18v12z"/>
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

export function DeviceMarker({ device, onPing, onClick }: DeviceMarkerProps) {
  const icon = createDeviceIcon(device.state);

  const handleClick = () => {
    if (onClick) {
      onClick(device);
    }
  };

  const stateLabel = device.state === 1 ? 'Online' : device.state === 2 ? 'Offline' : 'Nieznany';
  const stateColor = STATE_COLORS[device.state];

  return (
    <Marker
      position={[device.lat, device.lon]}
      icon={icon}
      eventHandlers={{
        click: handleClick,
      }}
    >
      <Popup maxWidth={280} minWidth={240}>
        <div style={{ padding: '4px' }}>
          <h6 style={{
            margin: '0 0 10px 0',
            borderBottom: '2px solid #eee',
            paddingBottom: '6px',
            fontSize: '15px',
            fontWeight: '600'
          }}>
            {device.name}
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

            {device.lastonline && (
              <div style={{ color: '#666', fontSize: '12px', marginBottom: '6px' }}>
                Ostatnio: {formatTimeAgo(device.lastonline)}
              </div>
            )}

            {device.ipaddr && (
              <div style={{ marginBottom: '2px' }}>
                <strong>IP:</strong> {device.ipaddr}
              </div>
            )}

            {device.location && (
              <div style={{ marginBottom: '2px', fontSize: '12px', color: '#666' }}>
                📍 {device.location}
              </div>
            )}

            {device.radiosectors && device.radiosectors.length > 0 && (
              <div style={{ marginTop: '6px', fontSize: '12px', background: '#f5f5f5', padding: '4px 6px', borderRadius: '3px' }}>
                📡 {device.radiosectors.length} sektorów radiowych
              </div>
            )}
          </div>

          <div style={{ marginTop: '12px', display: 'flex', gap: '6px' }}>
            {device.ipaddr && onPing && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onPing(device.ipaddr!.split(',')[0]);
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

            {device.url && (
              <a
                href={device.url.split(',')[0]}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  fontSize: '13px',
                  background: '#4caf50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  textDecoration: 'none',
                  textAlign: 'center',
                  fontWeight: '500',
                }}
              >
                ⚙️ Panel
              </a>
            )}
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export default DeviceMarker;
