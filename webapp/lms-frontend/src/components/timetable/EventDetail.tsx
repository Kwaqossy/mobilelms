import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FaCalendarAlt, FaClock, FaMapMarkerAlt, FaPhone, FaUser, FaTrash } from 'react-icons/fa';
import { api } from '../../services/api';
import { Badge, Button, Card, CardBody } from '../ui';
import type { EventType, TimetableEventDetail } from '../../types/timetable';

const normalizeTypeLabel = (label?: string) => {
  if (!label) return 'inne';
  return label.replace(/<!.*?>/g, '').replace(/_/g, ' ');
};

const getTypeVariant = (alias?: string | null) => {
  switch (alias) {
    case 'service':
    case 'technical_problem':
      return 'error' as const;
    case 'installation':
    case 'service_implementation':
      return 'success' as const;
    case 'meeting':
    case 'technical_verification':
      return 'info' as const;
    case 'network':
    case 'tv':
      return 'primary' as const;
    case 'reminder':
    case 'phone':
      return 'warning' as const;
    default:
      return 'neutral' as const;
  }
};

const formatDateTime = (timestamp: number) => {
  if (!timestamp) return '-';
  return new Date(timestamp * 1000).toLocaleString('pl-PL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDateOnly = (timestamp: number) => {
  if (!timestamp) return '-';
  return new Date(timestamp * 1000).toLocaleDateString('pl-PL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

const formatTimeRange = (event: TimetableEventDetail) => {
  if (event.endtime === 86400) {
    return 'cały dzień';
  }
  const start = new Date((event.date + event.begintime) * 1000);
  if (event.begintime === event.endtime) {
    return start.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  }
  const endBase = event.enddate || event.date;
  const end = new Date((endBase + event.endtime) * 1000);
  return `${start.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`;
};

const EventDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState<TimetableEventDetail | null>(null);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadEventTypes = async () => {
      try {
        const data = await api.getEventTypes();
        setEventTypes(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    loadEventTypes();
  }, []);

  useEffect(() => {
    const loadEvent = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getEvent(id || '');
        setEvent(data);
        setNote(data.note || '');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Nie udało się pobrać zdarzenia.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadEvent();
    }
  }, [id]);

  const typeMap = useMemo(() => {
    const map: Record<number, EventType> = {};
    eventTypes.forEach((type) => {
      map[type.id] = type;
    });
    return map;
  }, [eventTypes]);

  const assignedUsers = useMemo(() => {
    if (!event?.userlist) return [];
    if (Array.isArray(event.userlist)) {
      return event.userlist.map((user) => user.name || user.rname || user.login || '');
    }
    return Object.values(event.userlist).map((user) => user.rname || user.name || user.login || '');
  }, [event]);

  const typeInfo = event?.type ? typeMap[event.type] : undefined;
  const typeLabel = normalizeTypeLabel(typeInfo?.label);
  const typeVariant = getTypeVariant(typeInfo?.alias);

  const handleCloseOpen = async () => {
    if (!event) return;
    setActionLoading(true);
    try {
      if (event.closed) {
        await api.openEvent(event.id);
      } else {
        await api.closeEvent(event.id);
      }
      const data = await api.getEvent(event.id);
      setEvent(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się zmienić statusu.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignToggle = async () => {
    if (!event) return;
    setActionLoading(true);
    try {
      if (event.assigned_to_me) {
        await api.unassignEvent(event.id);
      } else {
        await api.assignEvent(event.id);
      }
      const data = await api.getEvent(event.id);
      setEvent(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się zmienić przypisania.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveNote = async () => {
    if (!event) return;
    setActionLoading(true);
    try {
      await api.addEventNote(event.id, note);
      const data = await api.getEvent(event.id);
      setEvent(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się zapisać notatki.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!event) return;
    if (!window.confirm('Na pewno usunąć zdarzenie?')) return;
    setActionLoading(true);
    try {
      await api.deleteEvent(event.id);
      navigate('/timetable');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się usunąć zdarzenia.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container text-center p-8">
        <div className="spinner spinner-lg"></div>
        <p className="mt-4 text-secondary">Ładowanie zdarzenia...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container">
        <div className="alert alert-error">Brak danych o zdarzeniu.</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="mb-4">
        <Link to="/timetable" className="text-secondary text-decoration-none">
          &larr; Wróć do listy
        </Link>
      </div>

      <Card>
        <CardBody>
          <div className="d-flex align-center gap-2 flex-wrap">
            <Badge variant={typeVariant}>{typeLabel}</Badge>
            {event.closed ? <Badge variant="neutral">zamknięte</Badge> : null}
            {event.private ? <Badge variant="warning">prywatne</Badge> : null}
          </div>
          <h1 className="mt-3 mb-3">{event.title}</h1>
          <div className="d-grid gap-2">
            <div className="d-flex align-center gap-2 text-secondary">
              <FaClock />
              <span className="text-primary">{formatTimeRange(event)}</span>
            </div>
            <div className="d-flex align-center gap-2 text-secondary">
              <FaCalendarAlt />
              <span className="text-primary">{formatDateOnly(event.date)}</span>
            </div>
            {event.customername ? (
              <div className="d-flex align-center gap-2 text-secondary">
                <FaUser />
                <span className="text-primary">{event.customername}</span>
              </div>
            ) : null}
            {(event.location || event.customerlocation) ? (
              <div className="d-flex align-center gap-2 text-secondary">
                <FaMapMarkerAlt />
                <span className="text-primary">{event.location || event.customerlocation}</span>
              </div>
            ) : null}
          </div>
        </CardBody>
      </Card>

      {error ? (
        <div className="alert alert-error mt-4">
          {error}
        </div>
      ) : null}

      <div className="d-grid gap-4 mt-4">
        <Card>
          <CardBody>
            <h3>Powiązania</h3>
            <div className="d-grid gap-2">
              {event.customerid ? (
                <Link to={`/clients/${event.customerid}`} className="text-primary text-decoration-none">
                  Klient: {event.customername || `ID ${event.customerid}`}
                </Link>
              ) : (
                <span>Klient: brak</span>
              )}
              {event.nodeid ? (
                <Link to={`/nodes/${event.nodeid}`} className="text-primary text-decoration-none">
                  Node: {event.node_name || `ID ${event.nodeid}`}
                </Link>
              ) : (
                <span>Node: brak</span>
              )}
              {event.netnodeid ? <span>Netnode: {event.netnode_name || `ID ${event.netnodeid}`}</span> : <span>Netnode: brak</span>}
              {event.netdevid ? <span>Netdev: {event.netdevice_name || `ID ${event.netdevid}`}</span> : <span>Netdev: brak</span>}
              {event.ticketid ? (
                <Link to={`/tickets/${event.ticketid}`} className="text-primary text-decoration-none">
                  Zgłoszenie: #{event.ticketid}
                </Link>
              ) : (
                <span>Zgłoszenie: brak</span>
              )}
            </div>
          </CardBody>
        </Card>

        {event.description ? (
          <Card>
            <CardBody>
              <h3>Opis</h3>
              <p className="m-0 whitespace-pre-wrap text-primary">{event.description}</p>
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardBody>
            <h3>Notatka</h3>
            <textarea
              className="input"
              style={{ minHeight: '120px' }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={!event.can_modify || actionLoading}
            />
            <Button
              variant="primary"
              onClick={handleSaveNote}
              disabled={!event.can_modify || actionLoading}
              className="mt-3"
            >
              Zapisz notatkę
            </Button>
          </CardBody>
        </Card>

        {event.phones && event.phones.length > 0 ? (
          <Card>
            <CardBody>
              <h3>Kontakt</h3>
              {event.phones.map((phone) => (
                <div key={phone.contact} className="d-flex align-center gap-2">
                  <FaPhone />
                  <a href={`tel:${phone.contact}`}>{phone.fullname || phone.contact}</a>
                </div>
              ))}
            </CardBody>
          </Card>
        ) : null}

        {assignedUsers.length ? (
          <Card>
            <CardBody>
              <h3>Przypisani</h3>
              <ul className="m-0 pl-4">
                {assignedUsers.map((user, index) => (
                  <li key={`${user}-${index}`}>{user}</li>
                ))}
              </ul>
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardBody>
            <h3>Akcje</h3>
            <div className="d-grid gap-3">
              <Button
                variant={event.closed ? 'success' : 'secondary'}
                onClick={handleCloseOpen}
                disabled={!event.can_modify || actionLoading}
              >
                {event.closed ? 'Otwórz zdarzenie' : 'Zamknij zdarzenie'}
              </Button>
              <Button
                variant={event.assigned_to_me ? 'secondary' : 'primary'}
                onClick={handleAssignToggle}
                disabled={!event.can_modify || actionLoading}
              >
                {event.assigned_to_me ? 'Odepnij mnie' : 'Przypisz mnie'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate(`/timetable/${event.id}/edit`)}
                disabled={!event.can_modify || actionLoading}
              >
                Edytuj zdarzenie
              </Button>
              <Button
                variant="error"
                onClick={handleDelete}
                disabled={!event.can_modify || actionLoading}
              >
                <FaTrash /> Usuń zdarzenie
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3>Metadane</h3>
            <div className="d-grid gap-2 text-sm">
              <div>Utworzono: {formatDateTime(event.creationdate || 0)}</div>
              {event.username ? <div>Autor: {event.username}</div> : null}
              {event.modusername ? <div>Ostatnia modyfikacja: {event.modusername}</div> : null}
              {event.closedusername ? <div>Zamknięte przez: {event.closedusername}</div> : null}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default EventDetail;
