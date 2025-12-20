import { useState, useMemo } from 'react';
import type { MapNode, DeviceState } from '../../types/map';
import { formatOfflineDuration } from '../../utils/formatTime';

interface MarkerPopupProps {
  type: 'device' | 'node';
  name: string;
  state: DeviceState;
  lastonline: number | null;
  location: string;
  ipaddr?: string | null;
  lat: number;
  lon: number;
  ownerid?: number;
  nodeid?: string | null;
  radiosectorCount?: number;
  url?: string;
  linktypename?: string;
  customerPhone?: string | null;
  onPing?: (ip: string) => void;
  allNodes?: Record<number, MapNode>;
}

const STATUS_COLORS = {
  0: { bg: '#f5f5f5', border: '#808080', text: 'NIEZNANY' },
  1: { bg: '#e8f5e9', border: '#00cc00', text: 'ONLINE' },
  2: { bg: '#ffebee', border: '#ff0000', text: 'OFFLINE' },
};

export function MarkerPopup(props: MarkerPopupProps) {
  const [pingStatus, setPingStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const statusConfig = STATUS_COLORS[props.state];

  // Calculate time information
  const timeInfo = useMemo(() => {
    if (!props.lastonline) return 'Nigdy online';

    if (props.state === 1) {
      // Online - show last seen
      return `Ostatnio: ${formatOfflineDuration(props.lastonline)}`;
    } else {
      // Offline - show full duration
      const now = Math.floor(Date.now() / 1000);
      const diff = now - props.lastonline;

      const days = Math.floor(diff / 86400);
      const hours = Math.floor((diff % 86400) / 3600);

      if (days > 0) {
        return `Offline przez ${days}d ${hours}h`;
      } else if (hours > 0) {
        return `Offline przez ${hours}h`;
      } else {
        const minutes = Math.floor(diff / 60);
        return `Offline przez ${minutes} min`;
      }
    }
  }, [props.state, props.lastonline]);

  // Calculate node stats (for devices)
  const nodeStats = useMemo(() => {
    if (props.type !== 'device' || !props.nodeid || !props.allNodes) return null;

    const nodeIds = props.nodeid
      .split(',')
      .map(id => parseInt(id.trim()))
      .filter(Boolean);

    const connectedNodes = nodeIds
      .map(id => props.allNodes![id])
      .filter(Boolean);

    const active = connectedNodes.filter(n => n.state === 1).length;
    const offline = connectedNodes.filter(n => n.state === 2).length;

    return { active, offline, total: connectedNodes.length };
  }, [props.type, props.nodeid, props.allNodes]);

  // Handle quick ping
  const handleQuickPing = async () => {
    if (!props.ipaddr || !props.onPing) return;

    setPingStatus('loading');
    props.onPing(props.ipaddr);

    // Reset after 3 seconds (actual status should come from parent)
    setTimeout(() => setPingStatus('idle'), 3000);
  };

  // Navigation URL
  const navigationUrl = `https://www.google.com/maps/search/?api=1&query=${props.lat},${props.lon}`;

  return (
    <div style={{
      width: '100%',
      maxWidth: '320px',
      padding: '0',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        borderBottom: '2px solid #eee',
        paddingBottom: '8px',
        marginBottom: '10px'
      }}>
        <h6 style={{
          margin: 0,
          fontSize: '16px',
          fontWeight: '600',
          color: '#333',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          {props.name}
        </h6>
      </div>

      {/* Status - PROMINENT */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px',
        marginBottom: '12px',
        background: statusConfig.bg,
        border: `3px solid ${statusConfig.border}`,
        borderRadius: '8px'
      }}>
        <div style={{
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          background: statusConfig.border,
          flexShrink: 0
        }} />
        <div style={{ flex: 1 }}>
          <div style={{
            fontWeight: '700',
            fontSize: '15px',
            color: statusConfig.border
          }}>
            {statusConfig.text}
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {timeInfo}
          </div>
        </div>
      </div>

      {/* Critical Info */}
      <div style={{ fontSize: '13px', lineHeight: '1.8', marginBottom: '12px' }}>
        {props.location && (
          <div style={{
            display: 'flex',
            gap: '6px',
            marginBottom: '4px',
            alignItems: 'flex-start'
          }}>
            <span style={{ fontSize: '14px', flexShrink: 0 }}>📍</span>
            <span style={{ color: '#333' }}>{props.location}</span>
          </div>
        )}

        {props.ipaddr && (
          <div style={{ display: 'flex', gap: '6px', marginBottom: '4px' }}>
            <span style={{ fontSize: '14px' }}>🌐</span>
            <span style={{ fontFamily: 'monospace', color: '#555' }}>
              {props.ipaddr}
            </span>
          </div>
        )}

        {/* Node Stats (Devices only) */}
        {nodeStats && nodeStats.total > 0 && (
          <div style={{
            display: 'flex',
            gap: '6px',
            marginTop: '8px',
            padding: '8px',
            background: '#f8f9fa',
            borderRadius: '6px'
          }}>
            <span style={{ fontSize: '14px' }}>📊</span>
            <span style={{ fontSize: '13px', color: '#555' }}>
              {nodeStats.active} aktywnych, {nodeStats.offline} offline
              <span style={{ color: '#999' }}> ({nodeStats.total} total)</span>
            </span>
          </div>
        )}

        {/* Link Type (Nodes only) */}
        {props.type === 'node' && props.linktypename && (
          <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
            <span style={{ fontSize: '14px' }}>🔗</span>
            <span style={{ fontSize: '12px', color: '#666' }}>
              {props.linktypename}
            </span>
          </div>
        )}
      </div>

      {/* Action Buttons - Thumb Zone */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: props.type === 'node' && props.customerPhone ? '1fr 1fr 1fr' : '1fr 1fr',
        gap: '8px',
        marginTop: '16px'
      }}>
        {/* Call Button (Nodes only, if phone available) */}
        {props.type === 'node' && props.customerPhone && (
          <a
            href={`tel:${props.customerPhone}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '12px 8px',
              minHeight: '64px',
              background: '#4caf50',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: '600',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
            onClick={(e) => {
              // Prevent popup close
              e.stopPropagation();
            }}
          >
            <span style={{ fontSize: '20px', marginBottom: '4px' }}>📞</span>
            <span>Zadzwoń</span>
          </a>
        )}

        {/* Navigate Button */}
        <a
          href={navigationUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px 8px',
            minHeight: '64px',
            background: '#2196f3',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: '600',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'background 0.2s'
          }}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <span style={{ fontSize: '20px', marginBottom: '4px' }}>🗺️</span>
          <span>Nawiguj</span>
        </a>

        {/* Ping Button */}
        {props.ipaddr && props.onPing && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleQuickPing();
            }}
            disabled={pingStatus === 'loading'}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '12px 8px',
              minHeight: '64px',
              background:
                pingStatus === 'loading' ? '#999' :
                pingStatus === 'success' ? '#4caf50' :
                pingStatus === 'error' ? '#f44336' : '#ff9800',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: pingStatus === 'loading' ? 'wait' : 'pointer',
              transition: 'background 0.2s'
            }}
          >
            <span style={{ fontSize: '20px', marginBottom: '4px' }}>
              {pingStatus === 'loading' ? '⏳' :
               pingStatus === 'success' ? '✅' :
               pingStatus === 'error' ? '❌' : '🔍'}
            </span>
            <span>
              {pingStatus === 'loading' ? 'Pinguje...' : 'Ping'}
            </span>
          </button>
        )}
      </div>

      {/* Optional: Panel/Details link */}
      {props.url && (
        <a
          href={props.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'block',
            marginTop: '8px',
            padding: '8px',
            textAlign: 'center',
            fontSize: '12px',
            color: '#666',
            textDecoration: 'none',
            borderTop: '1px solid #eee'
          }}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          ⚙️ Panel zarządzania
        </a>
      )}
    </div>
  );
}

export default MarkerPopup;
