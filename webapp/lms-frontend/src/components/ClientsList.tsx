import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FaPlus, FaUser, FaMapMarkerAlt, FaIdCard } from 'react-icons/fa';
import { Card, CardBody, Badge, FAB, Button } from './ui';
import { api } from '../services/api';

interface Client {
  id: number;
  name: string;
  address: string;
  taxid: string;
}

const ClientsList: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchClients = async () => {
      const token = localStorage.getItem('jwt_token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const data = await api.getClients();
        setClients(data);
      } catch (err) {
        if (err instanceof Error && err.message.includes('Unauthorized')) {
          localStorage.removeItem('jwt_token');
          navigate('/login');
          return;
        }
        setError(err instanceof Error ? err.message : 'Wystąpił nieoczekiwany błąd.');
        console.error('Fetch clients error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchClients();
  }, [navigate]);

  if (loading) {
    return (
      <div className="container" style={{ marginTop: 'var(--spacing-12)', textAlign: 'center' }}>
        <div className="spinner spinner-lg"></div>
        <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
          Ładowanie klientów...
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
        <Button variant="primary" onClick={() => navigate('/login')}>
          Przejdź do logowania
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="container">
        <div style={{ marginBottom: 'var(--spacing-6)' }}>
          <h1 className="page-title">Klienci</h1>
          <p style={{ color: 'var(--color-text-secondary)', margin: '0' }}>
            {clients.length} {clients.length === 1 ? 'klient' : 'klientów'}
          </p>
        </div>

        {clients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <FaUser />
            </div>
            <h3 className="empty-state-title">Brak klientów</h3>
            <p className="empty-state-description">
              Nie masz jeszcze żadnych klientów. Dodaj pierwszego klienta, aby zacząć.
            </p>
            <Button variant="primary" onClick={() => navigate('/clients/add')}>
              <FaPlus /> Dodaj pierwszego klienta
            </Button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
            {clients.map((client) => (
              <Link
                key={client.id}
                to={`/clients/${client.id}`}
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
                          backgroundColor: 'var(--color-primary)',
                          color: 'var(--color-text-inverse)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 'var(--font-size-xl)',
                          flexShrink: 0,
                        }}
                      >
                        <FaUser />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3
                          style={{
                            margin: '0 0 var(--spacing-1) 0',
                            fontSize: 'var(--font-size-lg)',
                            fontWeight: 'var(--font-weight-semibold)',
                            color: 'var(--color-text-primary)',
                          }}
                        >
                          {client.name}
                        </h3>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--spacing-2)',
                            marginBottom: 'var(--spacing-1)',
                            color: 'var(--color-text-secondary)',
                            fontSize: 'var(--font-size-sm)',
                          }}
                        >
                          <FaMapMarkerAlt />
                          <span>{client.address}</span>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--spacing-2)',
                            color: 'var(--color-text-secondary)',
                            fontSize: 'var(--font-size-sm)',
                          }}
                        >
                          <FaIdCard />
                          <span>NIP: {client.taxid}</span>
                        </div>
                      </div>
                      <Badge variant="neutral" style={{ alignSelf: 'flex-start' }}>
                        ID: {client.id}
                      </Badge>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      <FAB onClick={() => navigate('/clients/add')} title="Dodaj klienta">
        <FaPlus size={24} />
      </FAB>
    </>
  );
};

export default ClientsList;




