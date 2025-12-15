import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaUser, FaMapMarkerAlt, FaIdCard, FaEnvelope, FaPhone, FaServer, FaArrowLeft, FaMap } from 'react-icons/fa';
import { Card, CardBody, CardHeader, Button, Badge } from './ui';
import { api } from '../services/api';

interface Node {
  id: number;
  name: string;
  type: string;
  ip: string;
  mac: string;
}

interface Client {
  id: number;
  name: string;
  address: string;
  taxid: string;
  email: string;
  phone: string;
  nodes: Node[];
}

const ClientDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchClientDetail = async () => {
      const token = localStorage.getItem('jwt_token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const data = await api.getClient(id!);
        setClient(data);
      } catch (err) {
        if (err instanceof Error && err.message.includes('Unauthorized')) {
          localStorage.removeItem('jwt_token');
          navigate('/login');
          return;
        }
        setError(err instanceof Error ? err.message : 'Wystąpił nieoczekiwany błąd.');
        console.error('Fetch client detail error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchClientDetail();
    }
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="container" style={{ marginTop: 'var(--spacing-12)', textAlign: 'center' }}>
        <div className="spinner spinner-lg"></div>
        <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
          Ładowanie szczegółów klienta...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container" style={{ marginTop: 'var(--spacing-6)' }}>
        <div className="alert alert-error">
          <strong>Błąd:</strong> {error}
        </div>
        <Button variant="primary" onClick={() => navigate('/clients')}>
          Wróć do listy klientów
        </Button>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="container" style={{ marginTop: 'var(--spacing-6)' }}>
        <div className="alert alert-warning">
          Nie znaleziono klienta.
        </div>
        <Button variant="primary" onClick={() => navigate('/clients')}>
          Wróć do listy klientów
        </Button>
      </div>
    );
  }

  const clientName = client.name || 'Brak nazwy';

  return (
    <div className="container">
      {/* Breadcrumb */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <Button 
          variant="ghost" 
          onClick={() => navigate('/clients')}
          style={{ 
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--spacing-2)',
            padding: 'var(--spacing-2)'
          }}
        >
          <FaArrowLeft />
          Wróć do listy
        </Button>
      </div>

      {/* Header */}
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-2)' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: 'var(--border-radius-full)',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-inverse)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 'var(--font-size-2xl)',
              flexShrink: 0,
            }}
          >
            <FaUser />
          </div>
          <div style={{ flex: 1 }}>
            <h1 className="page-title" style={{ margin: 0 }}>{clientName}</h1>
            <Badge variant="neutral" style={{ marginTop: 'var(--spacing-1)' }}>
              ID: {client.id}
            </Badge>
          </div>
        </div>
      </div>

      {/* Informacje podstawowe */}
      <Card style={{ marginBottom: 'var(--spacing-4)' }}>
        <CardHeader>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>Informacje podstawowe</h3>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
            {client.address && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                <div style={{ color: 'var(--color-text-secondary)', marginTop: '4px', flexShrink: 0 }}>
                  <FaMapMarkerAlt />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                    Adres
                  </div>
                  <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>
                    {client.address}
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(client.address)}`, '_blank')}
                  style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}
                >
                  <FaMap />
                  Nawiguj
                </Button>
              </div>
            )}
            
            {client.taxid && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                <div style={{ color: 'var(--color-text-secondary)', marginTop: '4px', flexShrink: 0 }}>
                  <FaIdCard />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                    NIP
                  </div>
                  <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>
                    {client.taxid}
                  </div>
                </div>
              </div>
            )}

            {client.email && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                <div style={{ color: 'var(--color-text-secondary)', marginTop: '4px', flexShrink: 0 }}>
                  <FaEnvelope />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                    Email
                  </div>
                  <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>
                    <a href={`mailto:${client.email}`} style={{ color: 'var(--color-primary)', textDecoration: 'none' }}>
                      {client.email}
                    </a>
                  </div>
                </div>
              </div>
            )}

            {client.phone && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                <div style={{ color: 'var(--color-text-secondary)', marginTop: '4px', flexShrink: 0 }}>
                  <FaPhone />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                    Telefon
                  </div>
                  <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>
                    <a href={`tel:${client.phone}`} style={{ color: 'var(--color-primary)', textDecoration: 'none' }}>
                      {client.phone}
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Węzły klienta */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-3)' }}>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
            Węzły klienta ({client.nodes?.length || 0})
          </h3>
          <Button 
            variant="success" 
            size="sm"
            onClick={() => navigate(`/clients/${id}/add-node`)}
          >
            Dodaj węzeł
          </Button>
        </div>

        {!client.nodes || client.nodes.length === 0 ? (
          <Card>
            <CardBody style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
              <div style={{ fontSize: 'var(--font-size-3xl)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-3)' }}>
                <FaServer />
              </div>
              <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
                Brak węzłów dla tego klienta.
              </p>
              <Button 
                variant="primary" 
                onClick={() => navigate(`/clients/${id}/add-node`)}
                style={{ marginTop: 'var(--spacing-4)' }}
              >
                Dodaj pierwszy węzeł
              </Button>
            </CardBody>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
            {client.nodes.map((node) => (
              <Card key={node.id} clickable onClick={() => navigate(`/nodes/${node.id}`)}>
                <CardBody>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: 'var(--border-radius-full)',
                        backgroundColor: 'var(--color-info)',
                        color: 'var(--color-text-inverse)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 'var(--font-size-lg)',
                        flexShrink: 0,
                      }}
                    >
                      <FaServer />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ 
                        margin: '0 0 var(--spacing-1) 0',
                        fontSize: 'var(--font-size-base)',
                        fontWeight: 'var(--font-weight-semibold)',
                        color: 'var(--color-text-primary)'
                      }}>
                        {node.name}
                      </h4>
                      <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                        <div>IP: {node.ip}</div>
                        {node.mac && <div>MAC: {node.mac}</div>}
                        {node.type && <div>Typ: {node.type}</div>}
                      </div>
                    </div>
                    <Badge variant="neutral">#{node.id}</Badge>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Akcje */}
      <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-4)' }}>
        <Button 
          variant="primary" 
          block
          onClick={() => navigate(`/clients/${id}/add-node`)}
        >
          Dodaj nowy węzeł
        </Button>
        <Button 
          variant="secondary" 
          block
          onClick={() => navigate('/clients')}
        >
          Wróć do listy
        </Button>
      </div>
    </div>
  );
};

export default ClientDetail;
