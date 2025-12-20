import { useState, useEffect } from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { MapNode } from '../../types/map';
import { STATE_COLORS, LINK_COLORS } from '../../types/map';
import { MarkerPopup } from './MarkerPopup';
import { api } from '../../services/api';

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
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [loadingPhone, setLoadingPhone] = useState(false);

  // Fetch customer phone when popup opens
  useEffect(() => {
    if (!node.ownerid) return;

    const fetchPhone = async () => {
      setLoadingPhone(true);
      try {
        const client = await api.getClient(node.ownerid!);
        // Priority: mobile (type=1) > landline (type=4)
        const mobile = client.contacts?.find((c: any) => c.type === 1);
        const landline = client.contacts?.find((c: any) => c.type === 4);
        const phone = mobile?.contact || landline?.contact || null;
        setCustomerPhone(phone);
      } catch (err) {
        console.error('Failed to fetch customer phone:', err);
        setCustomerPhone(null);
      } finally {
        setLoadingPhone(false);
      }
    };

    fetchPhone();
  }, [node.ownerid]);

  const handleClick = () => {
    if (onClick) {
      onClick(node);
    }
  };

  return (
    <Marker
      position={[node.lat, node.lon]}
      icon={icon}
      eventHandlers={{
        click: handleClick,
      }}
    >
      <Popup maxWidth={320} minWidth={300}>
        <MarkerPopup
          type="node"
          name={node.name}
          state={node.state}
          lastonline={node.lastonline}
          location={node.location}
          ipaddr={node.ipaddr}
          lat={node.lat}
          lon={node.lon}
          linktypename={node.linktypename}
          customerPhone={loadingPhone ? undefined : customerPhone}
          onPing={onPing}
        />
      </Popup>
    </Marker>
  );
}

export default NodeMarker;
