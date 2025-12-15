import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Link } from 'react-router-dom';
import { Card, CardBody, Badge } from '../ui';
import { FaTicketAlt, FaClock, FaUser } from 'react-icons/fa';

interface Ticket {
  id: number;
  subject: string;
  requestor: string;
  customername: string;
  state: number;
  createtime: number;
  deadline: number;
  ownername: string;
}

const TicketList: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<number>(-1);

  useEffect(() => {
    loadTickets();
  }, [status]);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const data = await api.getTickets({ status });
      setTickets(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (state: number) => {
    switch (state) {
      case 0: return { label: 'Nowe', variant: 'error' as const };
      case 1: return { label: 'Otwarte', variant: 'warning' as const };
      case 2: return { label: 'Rozwiązane', variant: 'success' as const };
      case 3: return { label: 'Odrzucone', variant: 'neutral' as const };
      case 4: return { label: 'Zamknięte', variant: 'neutral' as const };
      case 5: return { label: 'Weryfikacja', variant: 'info' as const };
      default: return { label: 'Inne', variant: 'neutral' as const };
    }
  };

  const formatTime = (timestamp: number) => {
    if (!timestamp) return '-';
    return new Date(timestamp * 1000).toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDeadline = (deadline: number) => {
    if (!deadline) return null;
    const now = Math.floor(Date.now() / 1000);
    const diff = deadline - now;
    
    if (diff < 0) {
      return { text: 'Przeterminowane', urgent: true };
    }
    
    const hours = Math.floor(diff / 3600);
    if (hours < 24) {
      return { text: `Za ${hours}h`, urgent: true };
    }
    return { text: `Za ${Math.floor(hours / 24)}d`, urgent: false };
  };

  return (
    <div className="container">
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: 'var(--spacing-4)',
        flexWrap: 'wrap',
        gap: 'var(--spacing-3)'
      }}>
        <h1 className="page-title" style={{ margin: 0 }}>Zgłoszenia</h1>
        <select 
          className="form-select"
          style={{
            minWidth: '150px',
            padding: 'var(--spacing-2) var(--spacing-3)',
            fontSize: 'var(--font-size-base)',
            border: 'var(--border-width-thin) solid var(--color-border)',
            borderRadius: 'var(--border-radius)',
            backgroundColor: 'var(--color-surface)',
            color: 'var(--color-text-primary)'
          }}
          value={status} 
          onChange={(e) => setStatus(Number(e.target.value))}
        >
          <option value="-1">Aktywne</option>
          <option value="0">Nowe</option>
          <option value="1">Otwarte</option>
          <option value="2">Rozwiązane</option>
          <option value="4">Zamknięte</option>
          <option value="-2">Wszystkie</option>
        </select>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
          <div className="spinner spinner-lg"></div>
          <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
            Ładowanie zgłoszeń...
          </p>
        </div>
      ) : (
        <>
          {tickets.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <FaTicketAlt />
              </div>
              <h3 className="empty-state-title">Brak zgłoszeń</h3>
              <p className="empty-state-description">
                Nie ma zgłoszeń w wybranym filtrze.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
              {tickets.map((ticket) => {
                const statusInfo = getStatusLabel(ticket.state);
                const deadlineInfo = formatDeadline(ticket.deadline);
                
                return (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.id}`}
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
                              backgroundColor: statusInfo.variant === 'error' ? 'var(--color-error)' :
                                              statusInfo.variant === 'warning' ? 'var(--color-warning)' :
                                              statusInfo.variant === 'success' ? 'var(--color-success)' :
                                              'var(--color-primary)',
                              color: 'var(--color-text-inverse)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 'var(--font-size-xl)',
                              flexShrink: 0,
                            }}
                          >
                            <FaTicketAlt />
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
                                {ticket.subject}
                              </h3>
                              <Badge variant={statusInfo.variant}>
                                {statusInfo.label}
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
                              <FaUser />
                              <span>{ticket.customername || ticket.requestor}</span>
                            </div>
                            <div style={{ 
                              fontSize: 'var(--font-size-xs)',
                              color: 'var(--color-text-secondary)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 'var(--spacing-3)',
                              flexWrap: 'wrap'
                            }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
                                <FaClock />
                                {formatTime(ticket.createtime)}
                              </span>
                              {ticket.ownername && (
                                <span>Przypisane: {ticket.ownername}</span>
                              )}
                              {deadlineInfo && (
                                <Badge 
                                  variant={deadlineInfo.urgent ? 'error' : 'warning'}
                                  style={{ fontSize: 'var(--font-size-xs)' }}
                                >
                                  {deadlineInfo.text}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <Badge variant="neutral" style={{ alignSelf: 'flex-start' }}>
                            #{ticket.id}
                          </Badge>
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

export default TicketList;
