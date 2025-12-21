import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import DashboardHeader from './dashboard/DashboardHeader';
import QuickActions from './dashboard/QuickActions';
import UrgentTasks from './dashboard/UrgentTasks';
import NetworkStatus from './dashboard/NetworkStatus';
import MyWork from './dashboard/MyWork';
import GlobalSearch from './GlobalSearch';

interface DashboardStats {
  tickets: {
    new: number;
    open: number;
    resolved: number;
  };
  my_tickets: {
    new: number;
    open: number;
  };
  nodes: {
    online: number;
    total: number;
  };
  customers: {
    total: number;
    active: number;
  };
  urgent: Array<{
    type: 'ticket' | 'node' | 'event';
    id: number;
    subject?: string;
    name?: string;
    title?: string;
    deadline?: number;
    begintime?: number;
    eventtype?: number;
    state?: number;
    customername?: string;
  }>;
  events_today: Array<{
    type: 'event';
    id: number;
    title: string;
    begintime: number;
    eventtype: number;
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

  const handleLogout = () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');
    navigate('/login');
  };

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
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: 'var(--spacing-3) var(--spacing-4)',
            background: 'var(--color-primary)',
            color: 'white',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            cursor: 'pointer'
          }}
        >
          Odśwież
        </button>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  // Combine urgent tickets and events_today for UrgentTasks component
  const allUrgent = [...stats.urgent, ...stats.events_today];

  return (
    <div className="container">
      {/* SEKCJA: Header (Mobile-First) */}
      <DashboardHeader userName={userName} onLogout={handleLogout} />

      {/* Globalne wyszukiwanie */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <GlobalSearch />
      </div>

      {/* SEKCJA 1: Quick Actions (2x2 Grid) */}
      <QuickActions />

      {/* SEKCJA 2: Pilne (Urgent + Events Today) */}
      {allUrgent.length > 0 && (
        <div style={{ marginBottom: 'var(--spacing-4)' }}>
          <UrgentTasks tasks={allUrgent} />
        </div>
      )}

      {/* SEKCJA 3: Network Status (Online/Total) */}
      <NetworkStatus online={stats.nodes.online} total={stats.nodes.total} />

      {/* SEKCJA 4: My Work */}
      <MyWork
        myTickets={stats.my_tickets}
        queueTickets={stats.tickets.new}
      />
    </div>
  );
};

export default Dashboard;
