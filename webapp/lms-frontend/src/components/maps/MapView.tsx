import { NetworkMap } from '../map/NetworkMap';
import 'leaflet/dist/leaflet.css';

const MapView: React.FC = () => {
  return (
    <div style={{ height: 'calc(100vh - 120px)', width: '100%' }}>
      <NetworkMap
        height="100%"
        showFilters={true}
        showLegend={false}
        autoRefresh={true}
      />
    </div>
  );
};

export default MapView;
