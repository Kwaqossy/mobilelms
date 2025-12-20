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
        top: '10px',
        right: '10px',
        background: 'white',
        padding: '12px',
        borderRadius: '4px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
        zIndex: 1000,
        fontSize: '12px',
        minWidth: '180px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', borderBottom: '1px solid #eee', paddingBottom: '6px' }}>
        <span style={{ fontWeight: 'bold' }}>Filtry</span>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '16px',
              padding: '0 4px',
            }}
          >
            x
          </button>
        )}
      </div>

      {/* Show/Hide elements */}
      <div style={{ marginBottom: '10px' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Elementy:</div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showDevices}
            onChange={(e) => handleChange('showDevices', e.target.checked)}
          />
          <span>Urzadzenia sieciowe</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showNodes}
            onChange={(e) => handleChange('showNodes', e.target.checked)}
          />
          <span>Wezly klienckie</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showDeviceLinks}
            onChange={(e) => handleChange('showDeviceLinks', e.target.checked)}
          />
          <span>Lacza urzadzen</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showNodeLinks}
            onChange={(e) => handleChange('showNodeLinks', e.target.checked)}
          />
          <span>Lacza klientow</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showRadioSectors}
            onChange={(e) => handleChange('showRadioSectors', e.target.checked)}
          />
          <span>Sektory radiowe</span>
        </label>
      </div>

      {/* Quick filter for problems */}
      <div style={{ marginBottom: '10px', background: '#fff3cd', padding: '8px', borderRadius: '4px', border: '1px solid #ffc107' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showOnlyProblems}
            onChange={(e) => {
              handleChange('showOnlyProblems', e.target.checked);
              if (e.target.checked) {
                handleChange('showOnlyOnline', false);
                handleChange('showOnlyOffline', false);
              }
            }}
          />
          <span style={{ fontWeight: 'bold', color: '#856404' }}>⚠️ Tylko problemy (offline)</span>
        </label>
      </div>

      {/* Status filter */}
      <div style={{ marginBottom: '10px' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Status:</div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showOnlyOnline}
            onChange={(e) => {
              handleChange('showOnlyOnline', e.target.checked);
              if (e.target.checked) {
                handleChange('showOnlyOffline', false);
                handleChange('showOnlyProblems', false);
              }
            }}
          />
          <span>Tylko online</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.showOnlyOffline}
            onChange={(e) => {
              handleChange('showOnlyOffline', e.target.checked);
              if (e.target.checked) {
                handleChange('showOnlyOnline', false);
                handleChange('showOnlyProblems', false);
              }
            }}
          />
          <span>Tylko offline</span>
        </label>
      </div>

      {/* Link type filter */}
      <div>
        <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Typ lacza:</div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.linkTypes.includes(LINKTYPE_WIRE)}
            onChange={(e) => handleLinkTypeChange(LINKTYPE_WIRE, e.target.checked)}
          />
          <span style={{ color: '#00cc00' }}>Przewodowe</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.linkTypes.includes(LINKTYPE_WIRELESS)}
            onChange={(e) => handleLinkTypeChange(LINKTYPE_WIRELESS, e.target.checked)}
          />
          <span style={{ color: '#0066ff' }}>Bezprzewodowe</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.linkTypes.includes(LINKTYPE_FIBER)}
            onChange={(e) => handleLinkTypeChange(LINKTYPE_FIBER, e.target.checked)}
          />
          <span style={{ color: '#ff0000' }}>Swiatlowod</span>
        </label>
      </div>
    </div>
  );
}

export default MapFilters;
