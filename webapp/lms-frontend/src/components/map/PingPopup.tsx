import { useState } from 'react';
import { api } from '../../services/api';

interface PingPopupProps {
  host: string;
  onClose: () => void;
}

interface PingResult {
  host: string;
  success: boolean;
  time: number | null;
  packetLoss: number | null;
  output: string;
}

export function PingPopup({ host, onClose }: PingPopupProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runPing = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.ping(host, 4);
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blad wykonania ping');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '8px',
          padding: '16px',
          minWidth: '320px',
          maxWidth: '90%',
          maxHeight: '80vh',
          overflow: 'auto',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h5 style={{ margin: 0 }}>Ping: {host}</h5>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '0 4px',
            }}
          >
            x
          </button>
        </div>

        {!result && !loading && !error && (
          <div style={{ textAlign: 'center' }}>
            <button
              onClick={runPing}
              style={{
                padding: '10px 24px',
                fontSize: '14px',
                background: '#2196f3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              Wykonaj Ping
            </button>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <div style={{ marginBottom: '10px' }}>Trwa pingowanie...</div>
            <div className="spinner-border spinner-border-sm" role="status"></div>
          </div>
        )}

        {error && (
          <div style={{ color: '#d32f2f', padding: '10px', background: '#ffebee', borderRadius: '4px' }}>
            {error}
          </div>
        )}

        {result && (
          <div>
            <div
              style={{
                padding: '12px',
                marginBottom: '12px',
                borderRadius: '4px',
                background: result.success ? '#e8f5e9' : '#ffebee',
                color: result.success ? '#2e7d32' : '#c62828',
              }}
            >
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }}>
                {result.success ? 'Host dostepny' : 'Host niedostepny'}
              </div>
              {result.time !== null && (
                <div>Sredni czas: <strong>{result.time.toFixed(1)} ms</strong></div>
              )}
              {result.packetLoss !== null && (
                <div>Utracone pakiety: <strong>{result.packetLoss}%</strong></div>
              )}
            </div>

            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Szczegoly:</div>
              <pre
                style={{
                  background: '#263238',
                  color: '#b0bec5',
                  padding: '10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  overflow: 'auto',
                  maxHeight: '200px',
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {result.output}
              </pre>
            </div>

            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={runPing}
                style={{
                  padding: '8px 16px',
                  fontSize: '12px',
                  background: '#2196f3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Ponow
              </button>
              <button
                onClick={onClose}
                style={{
                  padding: '8px 16px',
                  fontSize: '12px',
                  background: '#757575',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Zamknij
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PingPopup;
