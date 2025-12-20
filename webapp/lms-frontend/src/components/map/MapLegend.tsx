import { LINK_COLORS, STATE_COLORS } from '../../types/map';

interface MapLegendProps {
  style?: React.CSSProperties;
}

export function MapLegend({ style }: MapLegendProps) {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '20px',
        left: '10px',
        background: 'white',
        padding: '10px',
        borderRadius: '4px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
        zIndex: 1000,
        fontSize: '11px',
        ...style,
      }}
    >
      <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
        Legenda
      </div>

      {/* Status */}
      <div style={{ marginBottom: '8px' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Status:</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
          <span style={{ width: '12px', height: '12px', background: STATE_COLORS[1], borderRadius: '50%', display: 'inline-block' }}></span>
          <span>Online</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
          <span style={{ width: '12px', height: '12px', background: STATE_COLORS[2], borderRadius: '50%', display: 'inline-block' }}></span>
          <span>Offline</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: '12px', height: '12px', background: STATE_COLORS[0], borderRadius: '50%', display: 'inline-block' }}></span>
          <span>Nieznany</span>
        </div>
      </div>

      {/* Link types */}
      <div>
        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Typ połączenia:</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
          <span style={{ width: '20px', height: '3px', background: LINK_COLORS[0], display: 'inline-block' }}></span>
          <span>Przewodowe</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
          <span style={{ width: '20px', height: '3px', background: LINK_COLORS[1], display: 'inline-block' }}></span>
          <span>Bezprzewodowe</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: '20px', height: '3px', background: LINK_COLORS[2], display: 'inline-block' }}></span>
          <span>Światłowód</span>
        </div>
      </div>
    </div>
  );
}

export default MapLegend;
