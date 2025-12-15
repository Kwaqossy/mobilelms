import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';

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
      <div className="container mt-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Ładowanie sieci...</span>
        </div>
      </div>
    );
  }

  if (error && !success) { // Display error if fetching networks failed
    return (
      <div className="container mt-5">
        <div className="alert alert-danger" role="alert">
          Błąd: {error}
        </div>
        <Link to={`/clients/${id}`} className="btn btn-secondary">Wróć do szczegółów klienta</Link>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/">Klienci</Link></li>
          <li className="breadcrumb-item"><Link to={`/clients/${id}`}>Szczegóły klienta</Link></li>
          <li className="breadcrumb-item active" aria-current="page">Dodaj węzeł</li>
        </ol>
      </nav>

      <h2 className="mb-4">Dodaj nowy węzeł dla klienta ID: {id}</h2>
      <div className="card">
        <div className="card-body">
          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="nodeName" className="form-label">Nazwa węzła</label>
              <input
                type="text"
                className="form-control"
                id="nodeName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={submitting}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="nodeType" className="form-label">Typ</label>
              <input
                type="text"
                className="form-control"
                id="nodeType"
                value={type}
                onChange={(e) => setType(e.target.value)}
                required
                disabled={submitting}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="nodeIp" className="form-label">Adres IP</label>
              <input
                type="text"
                className="form-control"
                id="nodeIp"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                pattern="^([0-9]{1,3}\.){3}[0-9]{1,3}$"
                title="Wprowadź prawidłowy adres IP (np. 192.168.1.1)"
                required
                disabled={submitting}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="nodeMac" className="form-label">Adres MAC</label>
              <input
                type="text"
                className="form-control"
                id="nodeMac"
                value={mac}
                onChange={(e) => setMac(e.target.value)}
                pattern="^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$"
                title="Wprowadź prawidłowy adres MAC (np. AA:BB:CC:DD:EE:FF)"
                required
                disabled={submitting}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="networkSelect" className="form-label">Sieć</label>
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
              {networks.length === 0 && <div className="form-text text-danger">Brak sieci do przypisania.</div>}
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Dodawanie...' : 'Dodaj węzeł'}
            </button>
            <Link to={`/clients/${id}`} className="btn btn-secondary ms-2">Anuluj</Link>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddNodeForm;
