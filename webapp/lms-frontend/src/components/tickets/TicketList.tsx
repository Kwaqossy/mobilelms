import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardBody, Badge, Button } from '../ui';
import { FaTicketAlt, FaClock, FaUser, FaPlus, FaFilter, FaFire } from 'react-icons/fa';
import type { Ticket } from '../../types/tickets';
import { TicketState, TICKET_STATE_LABELS, TICKET_STATE_COLORS } from '../../types/tickets';

const TicketList: React.FC = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<number>(-1);
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadTickets();
  }, [status, ownerFilter]);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { status };
      if (ownerFilter === 'me') {
        params.owner = 'me';
      } else if (ownerFilter === 'unassigned') {
        params.owner = 'unassigned';
      }
      params.limit = 50;
      const data = await api.getTickets(params);
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (state: number) => {
    const label = TICKET_STATE_LABELS[state as TicketState] || 'Inne';
    const color = TICKET_STATE_COLORS[state as TicketState] || 'neutral';
    return { label, variant: color as 'error' | 'warning' | 'success' | 'info' | 'neutral' };
  };

  const formatTime = (timestamp: number) => {
    if (!timestamp) return '-';
    return new Date(timestamp * 1000).toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDeadline = (deadline: number | null | undefined) => {
    if (!deadline) return null;
    const now = Math.floor(Date.now() / 1000);
    const diff = deadline - now;

    if (diff < 0) {
      return { text: 'Przeterminowane', urgent: true };
    }

    const hours = Math.floor(diff / 3600);
    if (hours < 24) {
      return { text: `${hours}h`, urgent: true };
    }
    return { text: `${Math.floor(hours / 24)}d`, urgent: false };
  };

  const getPriorityIcon = (priority: number) => {
    if (priority >= 2) return <span style={{ color: 'var(--color-error)' }}><FaFire /></span>;
    if (priority === 1) return <span style={{ color: 'var(--color-warning)' }}><FaFire /></span>;
    return null;
  };

  return (
    <div className="container" style={{ paddingBottom: '80px' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 'var(--spacing-3)',
        gap: 'var(--spacing-2)'
      }}>
        <h1 className="page-title" style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>
          Zgłoszenia
        </h1>
        <Button
          variant="ghost"
          icon
          onClick={() => setShowFilters(!showFilters)}
          style={{ position: 'relative' }}
        >
          <FaFilter />
          {(status !== -1 || ownerFilter !== 'all') && (
            <span style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-primary)'
            }} />
          )}
        </Button>
      </div>

      {/* Filtry */}
      {showFilters && (
        <Card style={{ marginBottom: 'var(--spacing-3)' }}>
          <CardBody style={{ padding: 'var(--spacing-3)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
              <div>
                <label style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)', display: 'block' }}>
                  Status
                </label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(Number(e.target.value))}
                  style={{ width: '100%', padding: 'var(--spacing-2)', borderRadius: 'var(--border-radius)' }}
                >
                  <option value="-1">Aktywne (nowe + otwarte)</option>
                  <option value="0">Nowe</option>
                  <option value="1">Otwarte</option>
                  <option value="2">Rozwiązane</option>
                  <option value="4">Zaplanowane</option>
                  <option value="-2">Wszystkie</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)', display: 'block' }}>
                  Przypisanie
                </label>
                <select
                  className="form-select"
                  value={ownerFilter}
                  onChange={(e) => setOwnerFilter(e.target.value)}
                  style={{ width: '100%', padding: 'var(--spacing-2)', borderRadius: 'var(--border-radius)' }}
                >
                  <option value="all">Wszystkie</option>
                  <option value="me">Moje zgłoszenia</option>
                  <option value="unassigned">Nieprzypisane</option>
                </select>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Quick filter chips */}
      <div style={{ display: 'flex', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-3)', flexWrap: 'wrap' }}>
        <Badge
          variant={ownerFilter === 'me' ? 'primary' : 'neutral'}
          style={{ cursor: 'pointer', padding: 'var(--spacing-2) var(--spacing-3)' }}
          onClick={() => setOwnerFilter(ownerFilter === 'me' ? 'all' : 'me')}
        >
          Moje
        </Badge>
        <Badge
          variant={status === 0 ? 'error' : 'neutral'}
          style={{ cursor: 'pointer', padding: 'var(--spacing-2) var(--spacing-3)' }}
          onClick={() => setStatus(status === 0 ? -1 : 0)}
        >
          Nowe
        </Badge>
        <Badge
          variant={ownerFilter === 'unassigned' ? 'warning' : 'neutral'}
          style={{ cursor: 'pointer', padding: 'var(--spacing-2) var(--spacing-3)' }}
          onClick={() => setOwnerFilter(ownerFilter === 'unassigned' ? 'all' : 'unassigned')}
        >
          Nieprzypisane
        </Badge>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
          <div className="spinner spinner-lg"></div>
          <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
            Ładowanie...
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
              {tickets.map((ticket) => {
                const statusInfo = getStatusInfo(ticket.state);
                const deadlineInfo = formatDeadline(ticket.deadline);
                const ticketId = ticket.id || ticket.ticketid;

                return (
                  <Link
                    key={ticketId}
                    to={`/tickets/${ticketId}`}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <Card clickable>
                      <CardBody style={{ padding: 'var(--spacing-3)' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)' }}>
                          <div
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: 'var(--border-radius)',
                              backgroundColor: `var(--color-${statusInfo.variant === 'neutral' ? 'surface-secondary' : statusInfo.variant})`,
                              color: statusInfo.variant === 'neutral' ? 'var(--color-text-secondary)' : 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 'var(--font-size-lg)',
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
                              marginBottom: 'var(--spacing-1)'
                            }}>
                              <span style={{
                                fontSize: 'var(--font-size-xs)',
                                color: 'var(--color-text-secondary)'
                              }}>
                                #{ticketId}
                              </span>
                              <Badge variant={statusInfo.variant} style={{ fontSize: '10px' }}>
                                {statusInfo.label}
                              </Badge>
                              {getPriorityIcon(ticket.priority)}
                            </div>
                            <h3 style={{
                              margin: 0,
                              fontSize: 'var(--font-size-base)',
                              fontWeight: 'var(--font-weight-medium)',
                              color: 'var(--color-text-primary)',
                              marginBottom: 'var(--spacing-1)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {ticket.subject}
                            </h3>
                            <div style={{
                              fontSize: 'var(--font-size-sm)',
                              color: 'var(--color-text-secondary)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 'var(--spacing-2)',
                              flexWrap: 'wrap'
                            }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <span style={{ fontSize: '10px' }}><FaUser /></span>
                                {ticket.customername || ticket.requestor || '-'}
                              </span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <span style={{ fontSize: '10px' }}><FaClock /></span>
                                {formatTime(ticket.createtime)}
                              </span>
                            </div>
                          </div>
                          {deadlineInfo && (
                            <Badge
                              variant={deadlineInfo.urgent ? 'error' : 'warning'}
                              style={{ fontSize: '10px', alignSelf: 'center' }}
                            >
                              {deadlineInfo.text}
                            </Badge>
                          )}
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

      {/* FAB - Nowe zgłoszenie */}
      <button
        onClick={() => navigate('/tickets/create')}
        style={{
          position: 'fixed',
          bottom: 'calc(var(--spacing-4) + 60px)',
          right: 'var(--spacing-4)',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-primary)',
          color: 'white',
          border: 'none',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 'var(--font-size-xl)',
          cursor: 'pointer',
          zIndex: 100
        }}
      >
        <FaPlus />
      </button>
    </div>
  );
};

export default TicketList;
