import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { Card, CardBody, Input, Button } from './ui';
import { FaArrowLeft, FaPlus, FaNetworkWired } from 'react-icons/fa';

interface Network {
  id: number;
  name: string;
}

const AddNodeForm: React.FC = () => {
  const { id } = useParams<{ id: string }>(); // Client ID
  const navigate = useNavigate();

  const [name, setName] = useState<string>('');
  const [type, setType] = useState<string>('');
  const [ip, setIp] = useState<string>('');
  const [mac, setMac] = useState<string>('');
  const [networkId, setNetworkId] = useState<string>('');
  const [networks, setNetworks] = useState<Network[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchNetworks = async () => {
      const token = localStorage.getItem('jwt_token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const data = await api.getNetworks();
        setNetworks(data);
        if (data.length > 0) {
          setNetworkId(String(data[0].id)); // Set default network if available
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Unauthorized')) {
          localStorage.removeItem('jwt_token');
          navigate('/login');
          return;
        }
        setError(err instanceof Error ? err.message : 'Wystąpił nieoczekiwany błąd podczas ładowania sieci.');
        console.error('Fetch networks error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNetworks();
  }, [navigate]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const token = localStorage.getItem('jwt_token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      await api.createNode(id!, {
        name,
        type,
        ip_address: ip,
        mac_address: mac,
        network_id: parseInt(networkId),
      });

      setSuccess('Węzeł został pomyślnie dodany.');
      // Optionally clear form or redirect
      navigate(`/clients/${id}`); // Redirect back to client details
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Wystąpił błąd podczas dodawania węzła. Spróbuj ponownie.';
      setError(errorMessage);
      console.error('Add node error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ marginTop: '2rem', textAlign: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (error && !success) { // Display error if fetching networks failed
    return (
      <div className="container" style={{ marginTop: '2rem' }}>
        <div className="alert alert-error" role="alert">
          Błąd: {error}
        </div>
        <Button variant="secondary" onClick={() => navigate(`/clients/${id}`)} style={{ marginTop: '1rem' }}>
          <FaArrowLeft /> Wróć do szczegółów klienta
        </Button>
      </div>
    );
  }

  return (
    <div className="container fade-in" style={{ marginTop: '2rem', maxWidth: '800px' }}>
      <nav aria-label="breadcrumb" style={{ marginBottom: '1.5rem' }}>
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/">Klienci</Link></li>
          <li className="breadcrumb-item"><Link to={`/clients/${id}`}>Szczegóły klienta</Link></li>
          <li className="breadcrumb-item active" aria-current="page">Dodaj węzeł</li>
        </ol>
      </nav>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <div style={{
          backgroundColor: 'rgba(33, 150, 243, 0.1)',
          color: 'var(--color-primary)',
          padding: '0.75rem',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <FaNetworkWired size={24} />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>Dodaj nowy węzeł</h2>
          <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>Klient ID: {id}</div>
        </div>
      </div>

      <Card>
        <CardBody>
          {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}
          {success && <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>{success}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.5rem' }}>
            <Input
              label="Nazwa węzła"
              type="text"
              id="nodeName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={submitting}
              placeholder="np. Komputer domowy"
            />

            <Input
              label="Typ"
              type="text"
              id="nodeType"
              value={type}
              onChange={(e) => setType(e.target.value)}
              required
              disabled={submitting}
              placeholder="np. Standard"
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <Input
                label="Adres IP"
                type="text"
                id="nodeIp"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                pattern="^([0-9]{1,3}\.){3}[0-9]{1,3}$"
                title="Wprowadź prawidłowy adres IP (np. 192.168.1.1)"
                required
                disabled={submitting}
                placeholder="192.168.1.1"
              />

              <Input
                label="Adres MAC"
                type="text"
                id="nodeMac"
                value={mac}
                onChange={(e) => setMac(e.target.value)}
                pattern="^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$"
                title="Wprowadź prawidłowy adres MAC (np. AA:BB:CC:DD:EE:FF)"
                required
                disabled={submitting}
                placeholder="AA:BB:CC:DD:EE:FF"
                style={{ fontFamily: 'var(--font-family-mono)' }}
              />
            </div>

            <div>
              <label htmlFor="networkSelect" style={{
                display: 'block',
                marginBottom: '0.5rem',
                fontSize: '0.75rem',
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--color-text-secondary)'
              }}>Sieć</label>
              <select
                className="form-select"
                id="networkSelect"
                value={networkId}
                onChange={(e) => setNetworkId(e.target.value)}
                required
                disabled={submitting || networks.length === 0}
              >
                {networks.length === 0 ? (
                  <option value="">Brak dostępnych sieci</option>
                ) : (
                  networks.map((net) => (
                    <option key={net.id} value={net.id}>
                      {net.name} (ID: {net.id})
                    </option>
                  ))
                )}
              </select>
              {networks.length === 0 && <div style={{ color: 'var(--color-error)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Brak sieci do przypisania.</div>}
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <Button type="submit" variant="primary" icon disabled={submitting}>
                {submitting ? 'Dodawanie...' : <><FaPlus /> Dodaj węzeł</>}
              </Button>
              <Button type="button" variant="ghost" onClick={() => navigate(`/clients/${id}`)}>
                Anuluj
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export default AddNodeForm;
