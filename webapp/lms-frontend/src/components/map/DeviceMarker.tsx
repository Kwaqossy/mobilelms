import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { MapDevice, MapNode } from '../../types/map';
import { STATE_COLORS } from '../../types/map';
import { MarkerPopup } from './MarkerPopup';

interface DeviceMarkerProps {
  device: MapDevice;
  onPing?: (ip: string) => void;
  onClick?: (device: MapDevice) => void;
  allNodes?: Record<number, MapNode>;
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

export function DeviceMarker({ device, onPing, onClick, allNodes }: DeviceMarkerProps) {
  const icon = createDeviceIcon(device.state);

  const handleClick = () => {
    if (onClick) {
      onClick(device);
    }
  };

  return (
    <Marker
      position={[device.lat, device.lon]}
      icon={icon}
      eventHandlers={{
        click: handleClick,
      }}
    >
      <Popup maxWidth={320} minWidth={300}>
        <MarkerPopup
          type="device"
          name={device.name}
          state={device.state}
          lastonline={device.lastonline}
          location={device.location}
          ipaddr={device.ipaddr?.split(',')[0] || null}
          lat={device.lat}
          lon={device.lon}
          ownerid={device.ownerid}
          nodeid={device.nodeid}
          radiosectorCount={device.radiosectors?.length}
          url={device.url?.split(',')[0]}
          onPing={onPing}
          allNodes={allNodes}
        />
      </Popup>
    </Marker>
  );
}

export default DeviceMarker;
