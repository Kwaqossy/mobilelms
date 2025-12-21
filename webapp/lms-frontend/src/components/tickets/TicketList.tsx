import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardBody, Badge, Button, SkeletonLoader, EmptyState, Select } from '../ui';
import { FaTicketAlt, FaClock, FaUser, FaPlus, FaFilter, FaFire, FaSync } from 'react-icons/fa';
import type { Ticket } from '../../types/tickets';
import { TicketState, TICKET_STATE_LABELS, TICKET_STATE_COLORS } from '../../types/tickets';

const TicketList: React.FC = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<number>(-1);
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(50);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadTickets();
  }, [status, ownerFilter, limit]);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { status };
      if (ownerFilter === 'me') {
        params.owner = 'me';
      } else if (ownerFilter === 'unassigned') {
        params.owner = 'unassigned';
      }
      params.limit = limit;

      const data = await api.getTickets(params);
      const loadedTickets = Array.isArray(data) ? data : [];
      setTickets(loadedTickets);

      setHasMore(loadedTickets.length >= limit);

    } catch (err) {
      console.error(err);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = () => {
    setLimit(prev => prev + 50);
  };

  const handleRefresh = () => {
    loadTickets();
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
    if (priority >= 2) return <span className="text-error"><FaFire /></span>;
    if (priority === 1) return <span className="text-warning"><FaFire /></span>;
    return null;
  };

  return (
    <div className="container pb-20">
      {/* Header */}
      <div className="d-flex justify-between align-center mb-3 gap-2">
        <h1 className="page-title m-0 text-xl">
          Zgłoszenia
        </h1>
        <div className="d-flex gap-2 align-center">
          <Button
            variant="ghost"
            icon
            onClick={handleRefresh}
            disabled={loading}
            className="btn-icon"
          >
            <span className={loading ? 'spin' : ''} style={{ display: 'flex' }}><FaSync /></span>
          </Button>
          <div className="position-relative">
            <Button
              variant="ghost"
              icon
              onClick={() => setShowFilters(!showFilters)}
              className="btn-icon"
            >
              <FaFilter />
            </Button>
            {(status !== -1 || ownerFilter !== 'all') && (
              <span className="position-absolute bg-primary rounded-full p-1 border border-surface" style={{
                top: '4px',
                right: '4px',
                width: '8px',
                height: '8px'
              }} />
            )}
          </div>
        </div>
      </div>

      {/* Filtry */}
      {showFilters && (
        <Card className="mb-3">
          <CardBody className="p-3">
            <div className="d-grid gap-3">
              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(Number(e.target.value))}
              >
                <option value="-1">Aktywne (nowe + otwarte)</option>
                <option value="0">Nowe</option>
                <option value="1">Otwarte</option>
                <option value="2">Rozwiązane</option>
                <option value="4">Zaplanowane</option>
                <option value="-2">Wszystkie</option>
              </Select>

              <Select
                label="Przypisanie"
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
              >
                <option value="all">Wszystkie</option>
                <option value="me">Moje zgłoszenia</option>
                <option value="unassigned">Nieprzypisane</option>
              </Select>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Quick filter chips */}
      <div className="d-flex gap-2 mb-3 flex-wrap">
        <Badge
          variant={ownerFilter === 'me' ? 'primary' : 'neutral'}
          className="cursor-pointer px-3 py-2"
          onClick={() => setOwnerFilter(ownerFilter === 'me' ? 'all' : 'me')}
        >
          Moje
        </Badge>
        <Badge
          variant={status === 0 ? 'error' : 'neutral'}
          className="cursor-pointer px-3 py-2"
          onClick={() => setStatus(status === 0 ? -1 : 0)}
        >
          Nowe
        </Badge>
        <Badge
          variant={ownerFilter === 'unassigned' ? 'warning' : 'neutral'}
          className="cursor-pointer px-3 py-2"
          onClick={() => setOwnerFilter(ownerFilter === 'unassigned' ? 'all' : 'unassigned')}
        >
          Nieprzypisane
        </Badge>
      </div>

      {loading && tickets.length === 0 ? (
        <div className="d-flex flex-column gap-2">
          <Card><CardBody className="p-3"><SkeletonLoader lines={3} /></CardBody></Card>
          <Card><CardBody className="p-3"><SkeletonLoader lines={3} /></CardBody></Card>
          <Card><CardBody className="p-3"><SkeletonLoader lines={3} /></CardBody></Card>
        </div>
      ) : (
        <>
          {tickets.length === 0 ? (
            <EmptyState
              icon={<FaTicketAlt />}
              title="Brak zgłoszeń"
              description="Nie ma zgłoszeń w wybranym filtrze."
            />
          ) : (
            <div className="d-flex flex-column gap-2">
              {tickets.map((ticket) => {
                const statusInfo = getStatusInfo(ticket.state);
                const deadlineInfo = formatDeadline(ticket.deadline);
                const ticketId = ticket.id || ticket.ticketid;

                return (
                  <Link
                    key={ticketId}
                    to={`/tickets/${ticketId}`}
                    className="text-decoration-none text-inherit"
                  >
                    <Card clickable>
                      <CardBody className="p-3">
                        <div className="d-flex align-start gap-3">
                          <div
                            className={`d-flex align-center justify-center flex-shrink-0 rounded text-lg ${statusInfo.variant === 'neutral' ? 'bg-surface-secondary text-secondary' : `bg-${statusInfo.variant} text-inverse`
                              }`}
                            style={{
                              width: '40px',
                              height: '40px'
                            }}
                          >
                            <FaTicketAlt />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="d-flex align-center gap-2 mb-1">
                              <span className="text-xs text-secondary">
                                #{ticketId}
                              </span>
                              <Badge variant={statusInfo.variant} className="text-xs">
                                {statusInfo.label}
                              </Badge>
                              {getPriorityIcon(ticket.priority)}
                            </div>
                            <h3 className="m-0 text-base font-medium text-primary mb-1 text-truncate">
                              {ticket.subject}
                            </h3>
                            <div className="d-flex align-center gap-2 flex-wrap text-sm text-secondary">
                              <span className="d-flex align-center gap-1">
                                <span className="text-xs"><FaUser /></span>
                                {ticket.customername || ticket.requestor || '-'}
                              </span>
                              <span className="d-flex align-center gap-1">
                                <span className="text-xs"><FaClock /></span>
                                {formatTime(ticket.createtime)}
                              </span>
                            </div>
                          </div>
                          {deadlineInfo && (
                            <Badge
                              variant={deadlineInfo.urgent ? 'error' : 'warning'}
                              className="text-xs self-center"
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

              {hasMore && (
                <Button
                  variant="secondary"
                  onClick={handleLoadMore}
                  block
                  disabled={loading}
                  className="mt-2"
                >
                  {loading ? 'Ładowanie...' : 'Załaduj więcej'}
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {/* FAB - Nowe zgłoszenie */}
      <Button
        variant="primary"
        className="fab" // Uses global FAB style
        icon
        onClick={() => navigate('/tickets/create')}
        aria-label="Nowe zgłoszenie"
        style={{ width: '56px', height: '56px', borderRadius: '50%' }}
      >
        <FaPlus size={24} />
      </Button>
    </div>
  );
};

export default TicketList;
