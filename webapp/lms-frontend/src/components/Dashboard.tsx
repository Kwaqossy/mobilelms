import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTicketAlt, FaServer, FaUsers, FaWifi } from 'react-icons/fa';
import { Card, CardBody, Button } from './ui';
import { api } from '../services/api';
import StatsWidget from './dashboard/StatsWidget';
import QuickActions from './dashboard/QuickActions';
import UrgentTasks from './dashboard/UrgentTasks';
import GlobalSearch from './GlobalSearch';

interface DashboardStats {
  tickets: {
    new: number;
    open: number;
    resolved: number;
    total: number;
  };
  nodes: {
    total: number;
    active: number;
    inactive: number;
    online: number;
    with_warning: number;
  };
  customers: {
    total: number;
    active: number;
  };
  urgent: Array<{
    type: 'ticket' | 'node';
    id: number;
    subject?: string;
    name?: string;
    deadline?: number;
    state?: number;
    customername?: string;
  }>;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('jwt_token');
    if (!token) {
      navigate('/login');
      return;
    }

    // Pobierz nazwę użytkownika z tokena (jeśli dostępna)
    try {
      const userData = localStorage.getItem('user_data');
      if (userData) {
        const user = JSON.parse(userData);
        setUserName(user.name || user.login || '');
      }
    } catch {
      // Ignoruj błąd parsowania
    }

    const fetchStats = async () => {
      try {
        const data = await api.getDashboardStats();
        setStats(data);
      } catch (err) {
        if (err instanceof Error && err.message.includes('Unauthorized')) {
          localStorage.removeItem('jwt_token');
          navigate('/login');
          return;
        }
        setError(err instanceof Error ? err.message : 'Nie udało się pobrać statystyk.');
        console.error('Fetch dashboard stats error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [navigate]);

  if (loading) {
    return (
      <div className="container" style={{ marginTop: 'var(--spacing-12)', textAlign: 'center' }}>
        <div className="spinner spinner-lg"></div>
        <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
          Ładowanie dashboardu...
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
        <Button variant="primary" onClick={() => window.location.reload()}>
          Odśwież
        </Button>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <div className="container">
      {/* Sekcja powitalna */}
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <h1 className="page-title">
          {userName ? `Witaj, ${userName}` : 'Dashboard'}
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', margin: 'var(--spacing-1) 0 0 0' }}>
          Przegląd sytuacji
        </p>
      </div>

      {/* Globalne wyszukiwanie */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <GlobalSearch />
      </div>

      {/* Quick Actions */}
      <QuickActions />

      {/* Widgety statystyk */}
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <h3 
          style={{ 
            fontSize: 'var(--font-size-lg)',
            fontWeight: 'var(--font-weight-semibold)',
            marginBottom: 'var(--spacing-3)',
            color: 'var(--color-text-primary)'
          }}
        >
          Statystyki
        </h3>
        <div 
          style={{ 
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 'var(--spacing-3)'
          }}
        >
          <StatsWidget
            value={stats.tickets.new}
            label="Nowe zgłoszenia"
            icon={FaTicketAlt}
            color="error"
            onClick={() => navigate('/tickets?status=0')}
          />
          <StatsWidget
            value={stats.tickets.open}
            label="Otwarte zgłoszenia"
            icon={FaTicketAlt}
            color="warning"
            onClick={() => navigate('/tickets?status=1')}
          />
          <StatsWidget
            value={stats.nodes.total}
            label="Komputery"
            icon={FaServer}
            color="info"
            onClick={() => navigate('/nodes')}
          />
          <StatsWidget
            value={stats.customers.total}
            label="Klienci"
            icon={FaUsers}
            color="primary"
            onClick={() => navigate('/clients')}
          />
        </div>
      </div>

      {/* Pilne zadania */}
      {stats.urgent && stats.urgent.length > 0 && (
        <UrgentTasks tasks={stats.urgent} />
      )}

      {/* Dodatkowe informacje */}
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <Card>
          <CardBody>
            <div 
              style={{ 
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 'var(--spacing-4)',
                textAlign: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-success)' }}>
                  {stats.nodes.online}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  Komputery online
                </div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-warning)' }}>
                  {stats.nodes.with_warning}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  Komputery z ostrzeżeniem
                </div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-primary)' }}>
                  {stats.tickets.resolved}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  Rozwiązane zgłoszenia
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Szybki dostęp do sekcji */}
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <h3 
          style={{ 
            fontSize: 'var(--font-size-lg)',
            fontWeight: 'var(--font-weight-semibold)',
            marginBottom: 'var(--spacing-3)',
            color: 'var(--color-text-primary)'
          }}
        >
          Szybki dostęp
        </h3>
        <div 
          style={{ 
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 'var(--spacing-3)'
          }}
        >
          <Button 
            variant="primary" 
            block
            onClick={() => navigate('/clients')}
            style={{ padding: 'var(--spacing-4)' }}
          >
            <span style={{ marginRight: 'var(--spacing-2)' }}><FaUsers /></span>
            Wszyscy klienci
          </Button>
          <Button 
            variant="error" 
            block
            onClick={() => navigate('/tickets')}
            style={{ padding: 'var(--spacing-4)' }}
          >
            <span style={{ marginRight: 'var(--spacing-2)' }}><FaTicketAlt /></span>
            Wszystkie zgłoszenia
          </Button>
          <Button
            variant="primary"
            block
            onClick={() => navigate('/nodes')}
            style={{ padding: 'var(--spacing-4)' }}
          >
            <span style={{ marginRight: 'var(--spacing-2)' }}><FaServer /></span>
            Wszystkie komputery
          </Button>
          <Button 
            variant="success" 
            block
            onClick={() => navigate('/map')}
            style={{ padding: 'var(--spacing-4)' }}
          >
            <span style={{ marginRight: 'var(--spacing-2)' }}><FaWifi /></span>
            Mapa
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
