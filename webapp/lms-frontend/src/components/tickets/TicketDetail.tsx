import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Card, CardBody, Badge, Button, Textarea } from '../ui';
import { FaPhone, FaMapMarkerAlt, FaUser, FaCheck, FaPlay, FaComment, FaArrowLeft, FaFire, FaEdit, FaTimes } from 'react-icons/fa';
import type { Ticket } from '../../types/tickets';
import { TicketState, TICKET_STATE_LABELS, TICKET_STATE_COLORS, TICKET_PRIORITY_LABELS } from '../../types/tickets';

const TicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Modals state
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);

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
      setShowStatusModal(false);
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
      <div className="d-flex justify-center p-5">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  if (!ticket) {
    return <div className="container p-4">Brak danych</div>;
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
    <div className="container pb-32">
      {/* Header */}
      <div className="d-flex align-center gap-3 mb-4">
        <Button variant="ghost" icon onClick={() => navigate('/tickets')}>
          <FaArrowLeft />
        </Button>
        <div className="flex-1">
          <div className="d-flex align-center gap-2">
            <span className="text-secondary text-sm">
              #{ticketId}
            </span>
            <Badge variant={statusInfo.variant} onClick={() => setShowStatusModal(true)} className="cursor-pointer">
              {statusInfo.label} <span className="ml-1 text-xs inline-flex"><FaEdit /></span>
            </Badge>
            {ticket.priority >= 2 && <span className="text-error"><FaFire /></span>}
          </div>
        </div>
      </div>

      {/* Temat */}
      <h1 className="text-xl font-semibold mb-4 text-primary break-words">
        {ticket.subject}
      </h1>

      {/* Info cards */}
      <div className="d-flex flex-column gap-3">
        {/* Klient */}
        <Card>
          <CardBody>
            <div className="d-flex align-center gap-3">
              <div className="d-flex align-center justify-center bg-primary rounded-full text-inverse flex-shrink-0 w-10 h-10">
                <FaUser />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-primary text-truncate">
                  {ticket.customername || ticket.requestor || 'Nieznany'}
                </div>
                {ticket.requestor && ticket.customername && ticket.requestor !== ticket.customername && (
                  <div className="text-sm text-secondary text-truncate">
                    Zgłaszający: {ticket.requestor}
                  </div>
                )}
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Quick Actions - Telefon i Nawigacja */}
        {(phone || address) && (
          <div className="d-flex gap-2">
            {phone && (
              <a
                href={`tel:${phone}`}
                className="btn btn-success flex-1 text-decoration-none justify-center"
              >
                <FaPhone /> Zadzwoń
              </a>
            )}
            {address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary flex-1 text-decoration-none justify-center"
              >
                <FaMapMarkerAlt /> Nawiguj
              </a>
            )}
          </div>
        )}

        {/* Szczegóły */}
        <Card>
          <CardBody>
            <div className="d-flex flex-column gap-2">
              <div className="d-flex justify-between">
                <span className="text-secondary text-sm">Kolejka</span>
                <span className="text-primary">{ticket.queuename || '-'}</span>
              </div>
              <div className="d-flex justify-between">
                <span className="text-secondary text-sm">Priorytet</span>
                <span className="text-primary">{TICKET_PRIORITY_LABELS[ticket.priority] || 'Normalny'}</span>
              </div>
              <div className="d-flex justify-between">
                <span className="text-secondary text-sm">Przypisany</span>
                <span className="text-primary">{ticket.ownername || 'Brak'}</span>
              </div>
              <div className="d-flex justify-between">
                <span className="text-secondary text-sm">Utworzono</span>
                <span className="text-primary">{formatDateTime(ticket.createtime)}</span>
              </div>
              {deadlineInfo && (
                <div className="d-flex justify-between align-center">
                  <span className="text-secondary text-sm">Deadline</span>
                  <Badge variant={deadlineInfo.urgent ? 'error' : 'warning'}>{deadlineInfo.text}</Badge>
                </div>
              )}
              {address && (
                <div className="d-flex justify-between">
                  <span className="text-secondary text-sm">Adres</span>
                  <span className="text-primary text-right max-w-60">{address}</span>
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Opis */}
        {ticket.body && (
          <Card>
            <CardBody>
              <div className="text-sm text-secondary mb-2 uppercase font-semibold text-xs tracking-wide">
                Opis
              </div>
              <div className="text-primary whitespace-pre-wrap">
                {ticket.body}
              </div>
            </CardBody>
          </Card>
        )}

        {/* Historia wiadomości */}
        {ticket.messages && ticket.messages.length > 0 && (
          <Card>
            <CardBody>
              <div className="text-sm text-secondary mb-3 uppercase font-semibold text-xs tracking-wide">
                Historia ({ticket.messages.length})
              </div>
              <div className="d-flex flex-column gap-3">
                {ticket.messages.slice(0, 5).map((msg, idx) => (
                  <div key={msg.id || idx}
                    className={`p-3 rounded border-left-4 ${msg.type === 1 ? 'bg-warning-light border-warning' : 'bg-surface-secondary border-neutral'}`}
                  >
                    <div className="d-flex justify-between mb-1">
                      <span className="text-sm font-medium">
                        {msg.username || msg.customername || 'System'}
                      </span>
                      <span className="text-xs text-secondary">
                        {formatDateTime(msg.createtime)}
                      </span>
                    </div>
                    <div className="text-sm text-primary whitespace-pre-wrap">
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
        <div className="position-fixed bottom-0 left-0 right-0 p-3 bg-surface border-top d-flex gap-2 z-100 pb-safe shadow-lg">
          <Button
            variant="secondary"
            onClick={() => setShowNoteModal(true)}
            className="flex-1"
          >
            <FaComment /> Notatka
          </Button>

          {isNew && !ticket.owner && (
            <Button
              variant="primary"
              onClick={handleAssign}
              disabled={updating}
              className="flex-2"
            >
              <FaPlay /> Rozpocznij
            </Button>
          )}

          {(isOpen || (isNew && ticket.owner)) && (
            <Button
              variant="success"
              onClick={() => handleStatusChange(TicketState.RESOLVED)}
              disabled={updating}
              className="flex-2"
            >
              <FaCheck /> Rozwiąż
            </Button>
          )}

          <Button variant="ghost" onClick={() => setShowStatusModal(true)} className="px-2">
            <FaEdit />
          </Button>
        </div>
      )}

      {/* Modal notatki */}
      {showNoteModal && (
        <div className="fixed-inset-0 bg-black-50 d-flex align-end z-200" onClick={() => setShowNoteModal(false)}>
          <div className="w-100 bg-surface rounded-top-lg p-4" onClick={e => e.stopPropagation()}>
            <h3 className="mb-3 text-primary">Dodaj notatkę</h3>
            <Textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Wpisz treść notatki..."
              className="w-100 mb-3"
              style={{ minHeight: '120px', resize: 'none' }}
              autoFocus
            />
            <div className="d-flex gap-2">
              <Button variant="secondary" onClick={() => setShowNoteModal(false)} className="flex-1">
                Anuluj
              </Button>
              <Button
                variant="primary"
                onClick={handleAddNote}
                disabled={!noteText.trim() || savingNote}
                className="flex-1"
              >
                {savingNote ? 'Zapisywanie...' : 'Zapisz'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal statusu */}
      {showStatusModal && (
        <div className="fixed-inset-0 bg-black-50 d-flex align-end z-200" onClick={() => setShowStatusModal(false)}>
          <div className="w-100 bg-surface rounded-top-lg p-4 pb-safe" onClick={e => e.stopPropagation()}>
            <div className="d-flex justify-between align-center mb-3">
              <h3 className="text-primary m-0">Zmień status</h3>
              <Button variant="ghost" icon onClick={() => setShowStatusModal(false)}>
                <FaTimes />
              </Button>
            </div>
            <div className="d-flex flex-column gap-2">
              {Object.entries(TICKET_STATE_LABELS).map(([state, label]) => {
                const stateNum = Number(state);
                if (isNaN(stateNum)) return null;
                const isCurrent = ticket.state === stateNum;
                const statusColors = getStatusInfo(stateNum);

                return (
                  <button
                    key={state}
                    className={`btn btn-ghost w-100 justify-between ${isCurrent ? 'bg-surface-secondary' : ''}`}
                    onClick={() => handleStatusChange(stateNum)}
                    disabled={updating}
                  >
                    <div className="d-flex align-center gap-2">
                      <div className={`rounded-full`} style={{
                        width: 12, height: 12,
                        backgroundColor: `var(--color-${statusColors.variant})`
                      }} />
                      <span>{label}</span>
                    </div>
                    {isCurrent && <span className="text-primary"><FaCheck /></span>}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketDetail;
