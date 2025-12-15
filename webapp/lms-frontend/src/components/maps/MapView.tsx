import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { api } from '../../services/api';
import L from 'leaflet';

// Fix Leaflet default icon issue in React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapView: React.FC = () => {
  const [nodes, setNodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [position, setPosition] = useState<[number, number]>([52.2297, 21.0122]); // Default Warsaw

  useEffect(() => {
    loadData();
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
            setPosition([pos.coords.latitude, pos.coords.longitude]);
        });
    }
  }, []);

  const loadData = async () => {
      try {
          const data = await api.getNodes({ limit: 500 });
          // Filter nodes with valid coordinates (simple check)
          const validNodes = data.filter((n: any) => 
              n.latitude && n.longitude && 
              !isNaN(parseFloat(n.latitude)) && !isNaN(parseFloat(n.longitude)) &&
              parseFloat(n.latitude) !== 0 && parseFloat(n.longitude) !== 0
          );
          setNodes(validNodes);
      } catch (e) {
          console.error(e);
      } finally {
          setLoading(false);
      }
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border" /></div>;

  return (
      <div style={{ height: '100%', width: '100%', minHeight: '80vh' }}>
          <MapContainer center={position} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            {nodes.map(node => (
                <Marker key={node.id} position={[parseFloat(node.latitude), parseFloat(node.longitude)]}>
                    <Popup>
                        <strong>{node.name}</strong><br/>
                        IP: {node.ipaddr}<br/>
                        {node.location}
                    </Popup>
                </Marker>
            ))}
          </MapContainer>
      </div>
  );
}

export default MapView;

