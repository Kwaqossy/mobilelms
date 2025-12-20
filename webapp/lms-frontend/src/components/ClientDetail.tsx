import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaUser, FaMapMarkerAlt, FaIdCard, FaPhone, FaArrowLeft, FaMap, FaEdit } from 'react-icons/fa';
import { Card, CardBody, CardHeader, Button, Badge } from './ui';
import { api } from '../services/api';
import ClientNodeList from './ClientNodeList';
import type { Node } from './NodeItem';

interface Client {
  id: number;
  name: string;
  lastname: string;
  status: number; // 3 = connected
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
        // Map backend response to frontend interface if needed
        // API returns fields like 'fullname', 'nodes' etc. 
        // Ensure 'nodes' has the 'online' property as added in backend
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

  const clientName = client.name && client.lastname ? `${client.lastname} ${client.name}` : (client.name || 'Brak nazwy');
  const isConnected = client.status === 3;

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
      <div style={{ marginBottom: 'var(--spacing-6)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-2)' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: 'var(--border-radius-full)',
              backgroundColor: isConnected ? 'var(--color-success)' : 'var(--color-text-secondary)',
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
            <div style={{ display: 'flex', gap: 'var(--spacing-2)', marginTop: 'var(--spacing-1)' }}>
              <Badge variant={isConnected ? "success" : "neutral"}>
                {isConnected ? 'Podłączony' : 'Rozłączony / Inny'}
              </Badge>
              <Badge variant="neutral">ID: {client.id}</Badge>
            </div>
          </div>
        </div>
        <Button
          variant="secondary"
          onClick={() => navigate(`/clients/${id}/edit`)}
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}
        >
          <FaEdit /> <span className="hidden-mobile">Edytuj</span>
        </Button>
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
                  Mapa
                </Button>
              </div>
            )}

            {(client.taxid || client.name) && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                <div style={{ color: 'var(--color-text-secondary)', marginTop: '4px', flexShrink: 0 }}>
                  <FaIdCard />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                    Dane
                  </div>
                  <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>
                    {client.taxid && <div>NIP: {client.taxid}</div>}
                  </div>
                </div>
              </div>
            )}

            {(client.email || client.phone) && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                <div style={{ color: 'var(--color-text-secondary)', marginTop: '4px', flexShrink: 0 }}>
                  <FaPhone />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                    Kontakt
                  </div>
                  {client.phone && (
                    <div style={{ marginBottom: '4px' }}>
                      <a href={`tel:${client.phone}`} style={{ color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 'bold' }}>
                        {client.phone}
                      </a>
                    </div>
                  )}
                  {client.email && (
                    <div>
                      <a href={`mailto:${client.email}`} style={{ color: 'var(--color-text-primary)', textDecoration: 'none', fontSize: 'var(--font-size-sm)' }}>
                        {client.email}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Lists of Nodes */}
      <ClientNodeList
        nodes={client.nodes || []}
        onAddNode={() => navigate(`/clients/${id}/add-node`)}
        onNodeClick={(nodeId) => navigate(`/nodes/${nodeId}`)}
      />

      {/* Akcje */}
      <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-6)', marginBottom: 'var(--spacing-6)' }}>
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
