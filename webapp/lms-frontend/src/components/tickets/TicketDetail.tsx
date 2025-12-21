import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Card, CardBody, Badge, Button } from '../ui';
import { FaPhone, FaMapMarkerAlt, FaUser, FaCheck, FaPlay, FaComment, FaArrowLeft, FaFire } from 'react-icons/fa';
import type { Ticket } from '../../types/tickets';
import { TicketState, TICKET_STATE_LABELS, TICKET_STATE_COLORS, TICKET_PRIORITY_LABELS } from '../../types/tickets';

const TicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (id) loadTicket(id);
  }, [id]);

  const loadTicket = async (ticketId: string) => {
    setLoading(true);
    try {
      const data = await api.getTicket(ticketId);
      setTicket(data);
    } catch (err) {
      console.error(err);
      alert('Nie udało się pobrać zgłoszenia');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newState: number) => {
    if (!ticket) return;
    setUpdating(true);
    try {
      await api.updateTicketStatus(ticket.id || ticket.ticketid!, newState);
      setTicket({ ...ticket, state: newState as typeof TicketState[keyof typeof TicketState] });
    } catch {
      alert('Błąd zmiany statusu');
    } finally {
      setUpdating(false);
    }
  };

  const handleAssign = async () => {
    if (!ticket) return;
    setUpdating(true);
    try {
      const result = await api.assignTicket(ticket.id || ticket.ticketid!);
      setTicket({ ...ticket, owner: result.owner, ownername: result.ownername, state: result.state });
    } catch {
      alert('Błąd przypisania');
    } finally {
      setUpdating(false);
    }
  };

  const handleAddNote = async () => {
    if (!ticket || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await api.addTicketMessage(ticket.id || ticket.ticketid!, noteText.trim(), 'note');
      setNoteText('');
      setShowNoteModal(false);
      // Reload to get updated messages
      loadTicket(String(ticket.id || ticket.ticketid));
    } catch {
      alert('Błąd dodawania notatki');
    } finally {
      setSavingNote(false);
    }
  };

  const getStatusInfo = (state: number) => {
    const label = TICKET_STATE_LABELS[state as TicketState] || 'Inne';
    const color = TICKET_STATE_COLORS[state as TicketState] || 'neutral';
    return { label, variant: color as 'error' | 'warning' | 'success' | 'info' | 'neutral' };
  };

  const formatDateTime = (timestamp: number) => {
    if (!timestamp) return '-';
    return new Date(timestamp * 1000).toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDeadline = (deadline: number | null | undefined) => {
    if (!deadline) return null;
    const now = Math.floor(Date.now() / 1000);
    const diff = deadline - now;
    const date = new Date(deadline * 1000).toLocaleDateString('pl-PL');

    if (diff < 0) {
      return { text: `Przeterminowane (${date})`, urgent: true };
    }
    const hours = Math.floor(diff / 3600);
    if (hours < 24) {
      return { text: `Dziś, za ${hours}h`, urgent: true };
    }
    return { text: date, urgent: false };
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  if (!ticket) {
    return <div className="container">Brak danych</div>;
  }

  const ticketId = ticket.id || ticket.ticketid;
  const statusInfo = getStatusInfo(ticket.state);
  const deadlineInfo = formatDeadline(ticket.deadline);
  const isNew = ticket.state === TicketState.NEW;
  const isOpen = ticket.state === TicketState.OPEN;
  const isActive = isNew || isOpen || ticket.state === TicketState.SCHEDULED || ticket.state === TicketState.WAITING;
  const phone = ticket.requestor_phone || (ticket as any).phone;
  const address = ticket.address || ticket.location;

  return (
    <div className="container" style={{ paddingBottom: '120px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-4)' }}>
        <Button variant="ghost" icon onClick={() => navigate('/tickets')}>
          <FaArrowLeft />
        </Button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
            <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
              #{ticketId}
            </span>
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            {ticket.priority >= 2 && <span style={{ color: 'var(--color-error)' }}><FaFire /></span>}
          </div>
        </div>
      </div>

      {/* Temat */}
      <h1 style={{
        fontSize: 'var(--font-size-xl)',
        fontWeight: 'var(--font-weight-semibold)',
        marginBottom: 'var(--spacing-4)',
        color: 'var(--color-text-primary)'
      }}>
        {ticket.subject}
      </h1>

      {/* Info cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
        {/* Klient */}
        <Card>
          <CardBody style={{ padding: 'var(--spacing-3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: 'var(--border-radius-full)',
                backgroundColor: 'var(--color-primary)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <FaUser />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                  {ticket.customername || ticket.requestor || 'Nieznany'}
                </div>
                {ticket.requestor && ticket.customername && ticket.requestor !== ticket.customername && (
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    Zgłaszający: {ticket.requestor}
                  </div>
                )}
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Quick Actions - Telefon i Nawigacja */}
        {(phone || address) && (
          <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
            {phone && (
              <a
                href={`tel:${phone}`}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--spacing-2)',
                  padding: 'var(--spacing-3)',
                  backgroundColor: 'var(--color-success)',
                  color: 'white',
                  borderRadius: 'var(--border-radius)',
                  textDecoration: 'none',
                  fontWeight: 'var(--font-weight-medium)'
                }}
              >
                <FaPhone /> Zadzwoń
              </a>
            )}
            {address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--spacing-2)',
                  padding: 'var(--spacing-3)',
                  backgroundColor: 'var(--color-primary)',
                  color: 'white',
                  borderRadius: 'var(--border-radius)',
                  textDecoration: 'none',
                  fontWeight: 'var(--font-weight-medium)'
                }}
              >
                <FaMapMarkerAlt /> Nawiguj
              </a>
            )}
          </div>
        )}

        {/* Szczegóły */}
        <Card>
          <CardBody style={{ padding: 'var(--spacing-3)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Kolejka</span>
                <span style={{ color: 'var(--color-text-primary)' }}>{ticket.queuename || '-'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Priorytet</span>
                <span style={{ color: 'var(--color-text-primary)' }}>{TICKET_PRIORITY_LABELS[ticket.priority] || 'Normalny'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Przypisany</span>
                <span style={{ color: 'var(--color-text-primary)' }}>{ticket.ownername || 'Brak'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Utworzono</span>
                <span style={{ color: 'var(--color-text-primary)' }}>{formatDateTime(ticket.createtime)}</span>
              </div>
              {deadlineInfo && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Deadline</span>
                  <Badge variant={deadlineInfo.urgent ? 'error' : 'warning'}>{deadlineInfo.text}</Badge>
                </div>
              )}
              {address && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Adres</span>
                  <span style={{ color: 'var(--color-text-primary)', textAlign: 'right', maxWidth: '60%' }}>{address}</span>
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Opis */}
        {ticket.body && (
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)' }}>
                Opis
              </div>
              <div style={{ color: 'var(--color-text-primary)', whiteSpace: 'pre-wrap' }}>
                {ticket.body}
              </div>
            </CardBody>
          </Card>
        )}

        {/* Historia wiadomości */}
        {ticket.messages && ticket.messages.length > 0 && (
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-3)' }}>
                Historia ({ticket.messages.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                {ticket.messages.slice(0, 5).map((msg, idx) => (
                  <div key={msg.id || idx} style={{
                    padding: 'var(--spacing-2)',
                    backgroundColor: msg.type === 1 ? 'var(--color-warning-bg)' : 'var(--color-surface-secondary)',
                    borderRadius: 'var(--border-radius)',
                    borderLeft: `3px solid ${msg.type === 1 ? 'var(--color-warning)' : 'var(--color-border)'}`
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-1)' }}>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                        {msg.username || msg.customername || 'System'}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                        {formatDateTime(msg.createtime)}
                      </span>
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-primary)', whiteSpace: 'pre-wrap' }}>
                      {msg.body?.substring(0, 200)}{msg.body && msg.body.length > 200 ? '...' : ''}
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        )}
      </div>

      {/* Fixed bottom actions */}
      {isActive && (
        <div style={{
          position: 'fixed',
          bottom: '60px',
          left: 0,
          right: 0,
          padding: 'var(--spacing-3)',
          backgroundColor: 'var(--color-surface)',
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          gap: 'var(--spacing-2)',
          zIndex: 100
        }}>
          <Button
            variant="secondary"
            onClick={() => setShowNoteModal(true)}
            style={{ flex: 1 }}
          >
            <FaComment /> Notatka
          </Button>

          {isNew && !ticket.owner && (
            <Button
              variant="primary"
              onClick={handleAssign}
              disabled={updating}
              style={{ flex: 2 }}
            >
              <FaPlay /> Rozpocznij
            </Button>
          )}

          {(isOpen || (isNew && ticket.owner)) && (
            <Button
              variant="success"
              onClick={() => handleStatusChange(TicketState.RESOLVED)}
              disabled={updating}
              style={{ flex: 2 }}
            >
              <FaCheck /> Rozwiąż
            </Button>
          )}
        </div>
      )}

      {/* Modal notatki */}
      {showNoteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'flex-end',
          zIndex: 200
        }} onClick={() => setShowNoteModal(false)}>
          <div style={{
            width: '100%',
            backgroundColor: 'var(--color-surface)',
            borderTopLeftRadius: 'var(--border-radius-lg)',
            borderTopRightRadius: 'var(--border-radius-lg)',
            padding: 'var(--spacing-4)'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 'var(--spacing-3)', color: 'var(--color-text-primary)' }}>
              Dodaj notatkę
            </h3>
            <textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Wpisz treść notatki..."
              style={{
                width: '100%',
                minHeight: '120px',
                padding: 'var(--spacing-3)',
                borderRadius: 'var(--border-radius)',
                border: '1px solid var(--color-border)',
                fontSize: 'var(--font-size-base)',
                marginBottom: 'var(--spacing-3)',
                resize: 'none'
              }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
              <Button variant="secondary" onClick={() => setShowNoteModal(false)} style={{ flex: 1 }}>
                Anuluj
              </Button>
              <Button
                variant="primary"
                onClick={handleAddNote}
                disabled={!noteText.trim() || savingNote}
                style={{ flex: 1 }}
              >
                {savingNote ? 'Zapisywanie...' : 'Zapisz'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketDetail;
