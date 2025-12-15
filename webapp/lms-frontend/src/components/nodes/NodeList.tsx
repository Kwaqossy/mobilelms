import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Link } from 'react-router-dom';
import { Card, CardBody, Badge, Input } from '../ui';
import { FaServer, FaMapMarkerAlt, FaNetworkWired } from 'react-icons/fa';

interface Node {
  id: number;
  name: string;
  ipaddr: string;
  mac: string;
  owner: string;
  location: string;
  status: number;
}

const NodeList: React.FC = () => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Debounce search
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    const timeout = setTimeout(() => {
      loadNodes();
    }, 300);
    
    setSearchTimeout(timeout);
    
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [search]);

  const loadNodes = async () => {
    setLoading(true);
    try {
      const data = await api.getNodes({ search });
      setNodes(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <h1 className="page-title">Węzły</h1>
        <p style={{ color: 'var(--color-text-secondary)', margin: 'var(--spacing-1) 0 0 0' }}>
          {nodes.length} {nodes.length === 1 ? 'węzeł' : 'węzłów'}
        </p>
      </div>

      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <Input
          type="text"
          placeholder="Szukaj węzła (nazwa, IP, MAC)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
          <div className="spinner spinner-lg"></div>
          <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
            Ładowanie węzłów...
          </p>
        </div>
      ) : (
        <>
          {nodes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <FaServer />
              </div>
              <h3 className="empty-state-title">Brak węzłów</h3>
              <p className="empty-state-description">
                {search ? 'Nie znaleziono węzłów pasujących do wyszukiwania.' : 'Nie ma jeszcze żadnych węzłów.'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
              {nodes.map((node) => (
                <Link
                  key={node.id}
                  to={`/nodes/${node.id}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <Card clickable>
                    <CardBody>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                        <div
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: 'var(--border-radius-full)',
                            backgroundColor: node.status === 1 ? 'var(--color-success)' : 'var(--color-error)',
                            color: 'var(--color-text-inverse)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 'var(--font-size-xl)',
                            flexShrink: 0,
                          }}
                        >
                          <FaServer />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: 'var(--spacing-2)',
                            marginBottom: 'var(--spacing-2)',
                            flexWrap: 'wrap'
                          }}>
                            <h3 style={{
                              margin: 0,
                              fontSize: 'var(--font-size-lg)',
                              fontWeight: 'var(--font-weight-semibold)',
                              color: 'var(--color-text-primary)',
                              flex: 1,
                              minWidth: 0
                            }}>
                              {node.name}
                            </h3>
                            <Badge variant={node.status === 1 ? 'success' : 'error'}>
                              {node.status === 1 ? 'Aktywny' : 'Nieaktywny'}
                            </Badge>
                          </div>
                          <div style={{ 
                            fontSize: 'var(--font-size-sm)',
                            color: 'var(--color-text-secondary)',
                            marginBottom: 'var(--spacing-1)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--spacing-2)'
                          }}>
                            <FaNetworkWired />
                            <span>IP: {node.ipaddr}</span>
                          </div>
                          {node.mac && (
                            <div style={{ 
                              fontSize: 'var(--font-size-sm)',
                              color: 'var(--color-text-secondary)',
                              marginBottom: 'var(--spacing-1)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 'var(--spacing-2)'
                            }}>
                              <FaNetworkWired />
                              <span>MAC: {node.mac}</span>
                            </div>
                          )}
                          {node.location && (
                            <div style={{ 
                              fontSize: 'var(--font-size-sm)',
                              color: 'var(--color-text-secondary)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 'var(--spacing-2)'
                            }}>
                              <FaMapMarkerAlt />
                              <span>{node.location}</span>
                            </div>
                          )}
                          {node.owner && (
                            <div style={{ 
                              fontSize: 'var(--font-size-xs)',
                              color: 'var(--color-text-secondary)',
                              marginTop: 'var(--spacing-1)'
                            }}>
                              Klient: {node.owner}
                            </div>
                          )}
                        </div>
                        <Badge variant="neutral" style={{ alignSelf: 'flex-start' }}>
                          ID: {node.id}
                        </Badge>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NodeList;
