import type { MapFilters as MapFiltersType } from '../../types/map';
import { LINKTYPE_WIRE, LINKTYPE_WIRELESS, LINKTYPE_FIBER } from '../../types/map';

interface MapFiltersProps {
  filters: MapFiltersType;
  onChange: (filters: MapFiltersType) => void;
  onClose?: () => void;
}

export function MapFilters({ filters, onChange, onClose }: MapFiltersProps) {
  const handleChange = (key: keyof MapFiltersType, value: boolean) => {
    onChange({ ...filters, [key]: value });
  };

  const handleLinkTypeChange = (linkType: 0 | 1 | 2, checked: boolean) => {
    const newTypes = checked
      ? [...filters.linkTypes, linkType]
      : filters.linkTypes.filter(t => t !== linkType);
    onChange({ ...filters, linkTypes: newTypes });
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: '8px',
        right: '8px',
        background: 'white',
        padding: '14px',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        zIndex: 1001,
        fontSize: '14px',
        minWidth: '200px',
        maxHeight: 'calc(100vh - 140px)',
        overflowY: 'auto',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '8px', borderBottom: '2px solid #e0e0e0' }}>
        <span style={{ fontWeight: 'bold', fontSize: '16px' }}>⚙️ Filtry</span>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              background: '#f5f5f5',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '18px',
              padding: '4px 10px',
              minWidth: '36px',
              minHeight: '36px',
              fontWeight: 'bold',
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Show/Hide elements */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontWeight: '600', marginBottom: '8px', fontSize: '13px', color: '#666' }}>Widoczność:</div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.showDevices}
            onChange={(e) => handleChange('showDevices', e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span>Urządzenia</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.showNodes}
            onChange={(e) => handleChange('showNodes', e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span>Węzły</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.showDeviceLinks}
            onChange={(e) => handleChange('showDeviceLinks', e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span>Łącza urządzeń</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.showNodeLinks}
            onChange={(e) => handleChange('showNodeLinks', e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span>Łącza węzłów</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.showRadioSectors}
            onChange={(e) => handleChange('showRadioSectors', e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span>Sektory radiowe</span>
        </label>
      </div>

      {/* Link type filter */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontWeight: '600', marginBottom: '8px', fontSize: '13px', color: '#666' }}>Typ łącza:</div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.linkTypes.includes(LINKTYPE_WIRE)}
            onChange={(e) => handleLinkTypeChange(LINKTYPE_WIRE, e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span style={{ color: '#00cc00', fontWeight: '500' }}>🟢 Przewodowe</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.linkTypes.includes(LINKTYPE_WIRELESS)}
            onChange={(e) => handleLinkTypeChange(LINKTYPE_WIRELESS, e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span style={{ color: '#0066ff', fontWeight: '500' }}>🔵 Bezprzewodowe</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '6px 0' }}>
          <input
            type="checkbox"
            checked={filters.linkTypes.includes(LINKTYPE_FIBER)}
            onChange={(e) => handleLinkTypeChange(LINKTYPE_FIBER, e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <span style={{ color: '#ff0000', fontWeight: '500' }}>🔴 Światłowód</span>
        </label>
      </div>
    </div>
  );
}

export default MapFilters;
