import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Link } from 'react-router-dom';
import { Card, CardBody, Badge, Input } from '../ui';
import { FaServer, FaMapMarkerAlt, FaNetworkWired, FaPlug, FaBell, FaCircle } from 'react-icons/fa';

interface Node {
  id: number;
  name: string;
  ipaddr: string;
  mac: string;
  macs?: string[];
  owner: string;
  ownerid: number;
  location: string;
  access: 0 | 1;
  warning: 0 | 1;
  lastonline: number;
}

const NodeList: React.FC = () => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  useEffect(() => {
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

  const getOnlineStatus = (lastonline: number): 'online' | 'offline' | 'never' => {
    if (!lastonline || lastonline === 0) return 'never';
    const now = Math.floor(Date.now() / 1000);
    const diff = now - lastonline;
    return diff < 900 ? 'online' : 'offline';
  };

  const handleToggleAccess = async (e: React.MouseEvent, nodeId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setActionLoading(nodeId);
    try {
      const result = await api.toggleNodeAccess(nodeId);
      setNodes(nodes.map(n =>
        n.id === nodeId ? { ...n, access: result.access } : n
      ));
    } catch (err) {
      console.error('Error toggling access:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleWarning = async (e: React.MouseEvent, nodeId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setActionLoading(nodeId);
    try {
      const result = await api.toggleNodeWarning(nodeId);
      setNodes(nodes.map(n =>
        n.id === nodeId ? { ...n, warning: result.warning } : n
      ));
    } catch (err) {
      console.error('Error toggling warning:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const formatLastOnline = (timestamp: number): string => {
    if (!timestamp || timestamp === 0) return 'Nigdy';
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 15) return 'Online';
    if (minutes < 60) return `${minutes} min temu`;
    if (hours < 24) return `${hours} godz. temu`;
    if (days < 7) return `${days} dni temu`;
    return date.toLocaleDateString('pl-PL');
  };

  return (
    <div className="container">
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <h1 className="page-title">Komputery</h1>
        <p style={{ color: 'var(--color-text-secondary)', margin: 'var(--spacing-1) 0 0 0' }}>
          {nodes.length} {nodes.length === 1 ? 'komputer' : 'komputerów'}
        </p>
      </div>

      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <Input
          type="text"
          placeholder="Szukaj komputera (nazwa, IP, MAC)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
          <div className="spinner spinner-lg"></div>
          <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
            Ładowanie komputerów...
          </p>
        </div>
      ) : (
        <>
          {nodes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <FaServer />
              </div>
              <h3 className="empty-state-title">Brak komputerów</h3>
              <p className="empty-state-description">
                {search ? 'Nie znaleziono komputerów pasujących do wyszukiwania.' : 'Nie ma jeszcze żadnych komputerów.'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
              {nodes.map((node) => {
                const onlineStatus = getOnlineStatus(node.lastonline);
                const isConnected = node.access === 1;
                const hasWarning = node.warning === 1;
                const chipStyle = {
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 8px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-surface-variant)',
                  color: 'var(--color-text-primary)',
                  fontFamily: 'monospace',
                  fontSize: 'var(--font-size-sm)',
                } as const;
                const labelStyle = {
                  textTransform: 'uppercase',
                  fontSize: '10px',
                  letterSpacing: '0.04em',
                  color: 'var(--color-text-secondary)',
                  fontFamily: 'inherit',
                } as const;

                return (
                  <Link
                    key={node.id}
                    to={`/nodes/${node.id}`}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <Card clickable>
                      <CardBody>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                          {/* Icon with status indicator */}
                          <div style={{ position: 'relative', flexShrink: 0 }}>
                            <div
                              style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: 'var(--border-radius-full)',
                                backgroundColor: isConnected ? 'var(--color-success)' : 'var(--color-error)',
                                color: 'var(--color-text-inverse)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 'var(--font-size-xl)',
                              }}
                            >
                              <FaServer />
                            </div>
                            {/* Online status dot */}
                            <div
                              style={{
                                position: 'absolute',
                                bottom: '0',
                                right: '0',
                                width: '14px',
                                height: '14px',
                                borderRadius: '50%',
                                backgroundColor: onlineStatus === 'online' ? '#22c55e' :
                                                onlineStatus === 'offline' ? '#94a3b8' : '#cbd5e1',
                                border: '2px solid var(--color-background)',
                              }}
                              title={onlineStatus === 'online' ? 'Online' :
                                    onlineStatus === 'offline' ? 'Offline' : 'Nigdy nie widziany'}
                            />
                          </div>

                          {/* Content */}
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
                              }}>
                                {node.name}
                              </h3>
                              <Badge variant={isConnected ? 'success' : 'error'}>
                                {isConnected ? 'Podłączony' : 'Odłączony'}
                              </Badge>
                              {hasWarning && (
                                <Badge variant="warning">
                                  <span style={{ marginRight: '4px', display: 'inline-flex' }}><FaBell /></span>
                                  Notice
                                </Badge>
                              )}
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
                              <span style={{ ...labelStyle, marginTop: '2px' }}>Adres IP</span>
                              <span style={chipStyle}>{node.ipaddr || '-'}</span>
                              <span style={{
                                fontSize: '8px',
                                color: onlineStatus === 'online' ? '#22c55e' : '#94a3b8',
                                display: 'inline-flex'
                              }}><FaCircle /></span>
                              <span>{formatLastOnline(node.lastonline)}</span>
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
                                <span style={{ ...labelStyle, marginTop: '2px' }}>MAC</span>
                                <span style={chipStyle}>{node.mac}</span>
                                {node.macs && node.macs.length > 1 && (
                                  <span style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
                                    (+{node.macs.length - 1})
                                  </span>
                                )}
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

                          {/* Quick Actions */}
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--spacing-2)',
                            alignItems: 'flex-end'
                          }}>
                            <Badge variant="neutral" style={{ marginBottom: 'var(--spacing-2)' }}>
                              ID: {node.id}
                            </Badge>

                            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                              {/* Toggle Access Button */}
                              <button
                                onClick={(e) => handleToggleAccess(e, node.id)}
                                disabled={actionLoading === node.id}
                                style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: 'var(--border-radius-full)',
                                  border: 'none',
                                  backgroundColor: isConnected ? 'var(--color-success)' : 'var(--color-error)',
                                  color: 'white',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 'var(--font-size-base)',
                                  opacity: actionLoading === node.id ? 0.5 : 1,
                                  transition: 'all 0.2s ease',
                                }}
                                title={isConnected ? 'Odłącz' : 'Podłącz'}
                                aria-label={isConnected ? 'Odłącz komputer' : 'Podłącz komputer'}
                              >
                                <FaPlug />
                              </button>

                              {/* Toggle Warning Button */}
                              <button
                                onClick={(e) => handleToggleWarning(e, node.id)}
                                disabled={actionLoading === node.id}
                                style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: 'var(--border-radius-full)',
                                  border: hasWarning ? 'none' : '2px solid var(--color-border)',
                                  backgroundColor: hasWarning ? 'var(--color-warning)' : 'transparent',
                                  color: hasWarning ? 'white' : 'var(--color-text-secondary)',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 'var(--font-size-base)',
                                  opacity: actionLoading === node.id ? 0.5 : 1,
                                  transition: 'all 0.2s ease',
                                }}
                                title={hasWarning ? 'Wyłącz Notice' : 'Włącz Notice'}
                                aria-label={hasWarning ? 'Wyłącz notice' : 'Włącz notice'}
                              >
                                <FaBell />
                              </button>
                            </div>
                          </div>
                        </div>
                      </CardBody>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NodeList;
