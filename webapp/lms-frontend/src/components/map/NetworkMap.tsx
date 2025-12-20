import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

import { useMapData, useFilteredMapData } from '../../hooks/useMapData';
import type { MapFilters as MapFiltersType, MapDevice, MapNode } from '../../types/map';
import { defaultMapFilters } from '../../types/map';

import DeviceMarker from './DeviceMarker';
import NodeMarker from './NodeMarker';
import DeviceLinkLine from './DeviceLinkLine';
import NodeLinkLine from './NodeLinkLine';
import RadioSectorPolygon from './RadioSectorPolygon';
import MapLegend from './MapLegend';
import MapFilters from './MapFilters';
import PingPopup from './PingPopup';

// Fix for default marker icons in Leaflet + Webpack/Vite
import L from 'leaflet';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

// @ts-expect-error Leaflet default icon fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

interface NetworkMapProps {
  height?: string;
  showFilters?: boolean;
  showLegend?: boolean;
  autoRefresh?: boolean;
}

// Component to fit bounds to all markers
function FitBounds({ devices, nodes }: { devices: MapDevice[]; nodes: MapNode[] }) {
  const map = useMap();

  useEffect(() => {
    const allPoints: [number, number][] = [
      ...devices.map(d => [d.lat, d.lon] as [number, number]),
      ...nodes.map(n => [n.lat, n.lon] as [number, number]),
    ];

    if (allPoints.length > 0) {
      const bounds = L.latLngBounds(allPoints);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, devices, nodes]);

  return null;
}

export function NetworkMap({
  height = '600px',
  showFilters = true,
  showLegend = true,
  autoRefresh = true,
}: NetworkMapProps) {
  const { data, loading, error, refresh } = useMapData({ autoRefresh });
  const [filters, setFilters] = useState<MapFiltersType>(defaultMapFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pingHost, setPingHost] = useState<string | null>(null);

  const filtered = useFilteredMapData(data, filters);

  // Count problems (offline devices + nodes)
  const problemsCount = useMemo(() => {
    if (!data) return 0;
    const offlineDevices = Object.values(data.devices).filter(d => d.state === 2).length;
    const offlineNodes = Object.values(data.nodes).filter(n => n.state === 2).length;
    return offlineDevices + offlineNodes;
  }, [data]);

  // Get devices with radio sectors
  const devicesWithSectors = useMemo(() => {
    if (!data || !filters.showRadioSectors) return [];
    return Object.values(data.devices).filter(
      d => d.radiosectors && d.radiosectors.length > 0
    );
  }, [data, filters.showRadioSectors]);

  const handlePing = (ip: string) => {
    setPingHost(ip);
  };

  const handleDeviceClick = (device: MapDevice) => {
    console.log('Device clicked:', device);
  };

  const handleNodeClick = (node: MapNode) => {
    console.log('Node clicked:', node);
  };

  if (loading && !data) {
    return (
      <div
        style={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f5f5f5',
        }}
      >
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Ladowanie mapy...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#ffebee',
          color: '#c62828',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: '10px' }}>{error}</div>
          <button
            onClick={refresh}
            style={{
              padding: '8px 16px',
              background: '#c62828',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Sprobuj ponownie
          </button>
        </div>
      </div>
    );
  }

  // Default center (Poland)
  const defaultCenter: [number, number] = [52.0, 19.0];
  const defaultZoom = 6;

  return (
    <div style={{ height, position: 'relative' }}>
      <MapContainer
        center={defaultCenter}
        zoom={defaultZoom}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="topright" />

        {/* Fit bounds to markers */}
        {filtered.devices.length > 0 || filtered.nodes.length > 0 ? (
          <FitBounds devices={filtered.devices} nodes={filtered.nodes} />
        ) : null}

        {/* Radio sectors (render first, so they're behind markers) */}
        {devicesWithSectors.map(device =>
          device.radiosectors?.map(sector => (
            <RadioSectorPolygon
              key={`sector-${device.id}-${sector.id}`}
              sector={sector}
              centerLat={device.lat}
              centerLon={device.lon}
            />
          ))
        )}

        {/* Device links */}
        {filtered.devlinks.map(link => (
          <DeviceLinkLine
            key={`devlink-${link.id}`}
            link={link}
          />
        ))}

        {/* Node links */}
        {filtered.nodelinks.map(link => (
          <NodeLinkLine
            key={`nodelink-${link.nodeid}-${link.netdev}`}
            link={link}
          />
        ))}

        {/* Device markers */}
        {filtered.devices.map(device => (
          <DeviceMarker
            key={`device-${device.id}`}
            device={device}
            onPing={handlePing}
            onClick={handleDeviceClick}
            allNodes={data?.nodes}
          />
        ))}

        {/* Node markers */}
        {filtered.nodes.map(node => (
          <NodeMarker
            key={`node-${node.id}`}
            node={node}
            onPing={handlePing}
            onClick={handleNodeClick}
          />
        ))}
      </MapContainer>

      {/* Controls - minimalistic mobile design */}
      <div
        style={{
          position: 'absolute',
          top: '8px',
          left: '8px',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={refresh}
            disabled={loading}
            style={{
              padding: '10px 16px',
              background: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: loading ? 'wait' : 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              minWidth: '44px',
              minHeight: '44px',
            }}
            title="Odśwież mapę"
          >
            {loading ? '🔄' : '🔄'}
          </button>

          {showFilters && (
            <button
              onClick={() => setFiltersOpen(!filtersOpen)}
              style={{
                padding: '10px 16px',
                background: filtersOpen ? '#2196f3' : 'white',
                color: filtersOpen ? 'white' : '#333',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                minWidth: '44px',
                minHeight: '44px',
              }}
              title="Filtry"
            >
              ⚙️
            </button>
          )}
        </div>

        {/* Quick problem filter button */}
        {problemsCount > 0 && (
          <button
            onClick={() => setFilters(prev => ({
              ...prev,
              showOnlyProblems: !prev.showOnlyProblems,
              showOnlyOnline: false,
              showOnlyOffline: false,
            }))}
            style={{
              padding: '10px 16px',
              background: filters.showOnlyProblems ? '#f44336' : 'white',
              color: filters.showOnlyProblems ? 'white' : '#f44336',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '700',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              minWidth: '44px',
              minHeight: '44px',
            }}
            title={`Problemy: ${problemsCount}`}
          >
            ⚠️ {problemsCount}
          </button>
        )}
      </div>

      {/* Compact stats - only visible count */}
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          left: '8px',
          background: 'rgba(255,255,255,0.95)',
          padding: '6px 10px',
          borderRadius: '6px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          zIndex: 1000,
          fontSize: '12px',
          color: '#666',
          fontWeight: '500',
        }}
      >
        {filtered.devices.length + filtered.nodes.length} elementów
      </div>

      {/* Legend */}
      {showLegend && <MapLegend />}

      {/* Filters panel */}
      {showFilters && filtersOpen && (
        <MapFilters
          filters={filters}
          onChange={setFilters}
          onClose={() => setFiltersOpen(false)}
        />
      )}

      {/* Ping popup */}
      {pingHost && (
        <PingPopup host={pingHost} onClose={() => setPingHost(null)} />
      )}
    </div>
  );
}

export default NetworkMap;
