import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FaChevronLeft, FaUser } from 'react-icons/fa';
import { api } from '../../services/api';
import { Button, Card, CardBody, CollapsibleSection, Input } from '../ui';
import type { EventType, EventUser, TimetableEventDetail } from '../../types/timetable';

const toDateString = (timestamp?: number) => {
  if (!timestamp) return '';
  const date = new Date(timestamp * 1000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const secondsToTime = (seconds?: number) => {
  if (seconds === undefined || seconds === null) return '';
  if (seconds >= 86400) return '';
  const hours = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const getCurrentUserId = () => {
  const userData = localStorage.getItem('user_data');
  if (!userData) return null;
  try {
    const parsed = JSON.parse(userData);
    return parsed.id ? Number(parsed.id) : null;
  } catch {
    return null;
  }
};

const EventForm: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [users, setUsers] = useState<EventUser[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [note, setNote] = useState('');

  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [wholeDay, setWholeDay] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [type, setType] = useState<number>(1);

  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResults, setCustomerResults] = useState<Array<{ id: number; customername?: string; name?: string; lastname?: string }>>([]);
  const [customerId, setCustomerId] = useState<number | null>(null);

  const [userlist, setUserlist] = useState<number[]>(() => {
    const current = getCurrentUserId();
    return current ? [current] : [];
  });

  const [addressId, setAddressId] = useState('');
  const [nodeId, setNodeId] = useState('');
  const [netnodeId, setNetnodeId] = useState('');
  const [netdevId, setNetdevId] = useState('');
  const [ticketId, setTicketId] = useState('');
  const [divisionId, setDivisionId] = useState('');

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [typesData, usersData] = await Promise.all([api.getEventTypes(), api.getUsers()]);
        setEventTypes(typesData || []);
        setUsers(usersData || []);
      } catch (err) {
        console.error(err);
      }
    };
    loadMeta();
  }, []);

  useEffect(() => {
    const loadEvent = async () => {
      if (!isEdit || !id) return;
      setLoading(true);
      setError(null);
      try {
        const data: TimetableEventDetail = await api.getEvent(id);
        setTitle(data.title || '');
        setDescription(data.description || '');
        setNote(data.note || '');
        setDate(toDateString(data.date));
        setStartTime(secondsToTime(data.begintime));
        setEndTime(secondsToTime(data.endtime));
        setEndDate(data.enddate && data.enddate !== data.date ? toDateString(data.enddate) : '');
        setWholeDay(data.endtime === 86400);
        setIsPrivate(Boolean(data.private));
        setType(data.type || 1);
        setCustomerId(data.customerid || null);
        setAddressId(data.address_id ? String(data.address_id) : '');
        setNodeId(data.nodeid ? String(data.nodeid) : '');
        setNetnodeId(data.netnodeid ? String(data.netnodeid) : '');
        setNetdevId(data.netdevid ? String(data.netdevid) : '');
        setTicketId(data.ticketid ? String(data.ticketid) : '');
        setDivisionId(data.divisionid ? String(data.divisionid) : '');
        if (data.userlist && !Array.isArray(data.userlist)) {
          setUserlist(Object.keys(data.userlist).map((value) => Number(value)));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Nie udało się pobrać zdarzenia.');
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id, isEdit]);

  useEffect(() => {
    if (customerQuery.trim().length < 2) {
      setCustomerResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        const data = await api.getClients({ search: customerQuery.trim() });
        setCustomerResults(data || []);
      } catch (err) {
        console.error(err);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [customerQuery]);

  const selectedCustomerLabel = useMemo(() => {
    const match = customerResults.find((item) => item.id === customerId);
    if (match) {
      return match.customername || `${match.lastname || ''} ${match.name || ''}`.trim();
    }
    return customerId ? `ID ${customerId}` : '';
  }, [customerId, customerResults]);

  const toggleUser = (userId: number) => {
    setUserlist((prev) =>
      prev.includes(userId) ? prev.filter((idValue) => idValue !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Tytuł jest wymagany.');
      return;
    }
    if (!date) {
      setError('Data jest wymagana.');
      return;
    }
    if (!wholeDay && !startTime) {
      setError('Godzina startu jest wymagana.');
      return;
    }

    const payload: Record<string, unknown> = {
      title: title.trim(),
      description,
      note,
      date,
      start_time: wholeDay ? undefined : startTime,
      end_date: endDate || undefined,
      end_time: wholeDay ? undefined : endTime,
      whole_day: wholeDay,
      private: isPrivate ? 1 : 0,
      type,
      customerid: customerId || undefined,
      userlist,
      address_id: addressId ? Number(addressId) : undefined,
      nodeid: nodeId ? Number(nodeId) : undefined,
      netnodeid: netnodeId ? Number(netnodeId) : undefined,
      netdevid: netdevId ? Number(netdevId) : undefined,
      ticketid: ticketId ? Number(ticketId) : undefined,
      divisionid: divisionId ? Number(divisionId) : undefined
    };

    setSaving(true);
    try {
      if (isEdit && id) {
        await api.updateEvent(id, payload);
        navigate(`/timetable/${id}`);
      } else {
        const response = await api.createEvent(payload);
        navigate(`/timetable/${response.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się zapisać zdarzenia.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container text-center p-8">
        <div className="spinner spinner-lg"></div>
        <p className="mt-4 text-secondary">
          Ładowanie formularza...
        </p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="mb-4">
        <Link to={isEdit ? `/timetable/${id}` : '/timetable'} className="text-secondary text-decoration-none d-flex align-center gap-2">
          <FaChevronLeft /> Wróć
        </Link>
      </div>

      <h1 className="page-title mb-4">{isEdit ? 'Edytuj zdarzenie' : 'Nowe zdarzenie'}</h1>

      {error ? <div className="alert alert-error mb-4">{error}</div> : null}

      <form onSubmit={handleSubmit} className="d-grid gap-4">
        <Card>
          <CardBody>
            <Input
              label="Tytuł"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <div className="d-grid gap-3 mt-3">
              <label className="form-label">Opis</label>
              <textarea
                className="input"
                style={{ minHeight: '120px' }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="d-grid gap-3">
              <div>
                <label className="form-label">Data startu</label>
                <input
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <label className="d-flex align-center gap-2">
                <input
                  type="checkbox"
                  checked={wholeDay}
                  onChange={(e) => setWholeDay(e.target.checked)}
                />
                Cały dzień
              </label>
              <div className="d-grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
                <div>
                  <label className="form-label">Start</label>
                  <input
                    type="time"
                    className="input"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    disabled={wholeDay}
                  />
                </div>
                <div>
                  <label className="form-label">Koniec</label>
                  <input
                    type="time"
                    className="input"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    disabled={wholeDay}
                  />
                </div>
              </div>
              <div>
                <label className="form-label">Data końca (opcjonalnie)</label>
                <input
                  type="date"
                  className="input"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="d-grid gap-3">
              <label className="form-label">Typ zdarzenia</label>
              <select
                className="form-select"
                value={type}
                onChange={(e) => setType(Number(e.target.value))}
              >
                {eventTypes.map((eventType) => (
                  <option key={eventType.id} value={eventType.id}>
                    {eventType.label.replace(/<!.*?>/g, '').replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
              <label className="d-flex align-center gap-2">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                />
                Prywatne
              </label>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <Input
              label="Szukaj klienta"
              placeholder="Nazwisko, nazwa, NIP"
              value={customerQuery}
              onChange={(e) => setCustomerQuery(e.target.value)}
            />
            {customerId ? (
              <div className="mt-2 text-sm text-secondary d-flex align-center gap-2">
                Wybrany klient: {selectedCustomerLabel}
                <button
                  type="button"
                  onClick={() => setCustomerId(null)}
                  className="btn-ghost text-primary p-0 border-0"
                  style={{ marginLeft: 'var(--spacing-2)' }}
                >
                  Wyczyść
                </button>
              </div>
            ) : null}
            {customerResults.length > 0 ? (
              <div className="d-grid gap-2 mt-3">
                {customerResults.map((customer) => (
                  <Button
                    key={customer.id}
                    variant={customerId === customer.id ? 'primary' : 'secondary'}
                    type="button"
                    onClick={() => setCustomerId(customer.id)}
                  >
                    <FaUser /> {customer.customername || `${customer.lastname || ''} ${customer.name || ''}`.trim()} (#{customer.id})
                  </Button>
                ))}
              </div>
            ) : null}
          </CardBody>
        </Card>

        <CollapsibleSection title="Przypisania" defaultOpen>
          <div className="d-grid gap-2">
            {users.map((user) => (
              <label key={user.id} className="d-flex align-center gap-2">
                <input
                  type="checkbox"
                  checked={userlist.includes(user.id)}
                  onChange={() => toggleUser(user.id)}
                />
                {user.rname || user.name || user.login}
              </label>
            ))}
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Dodatkowe dane">
          <div className="d-grid gap-3">
            <Input label="Ticket ID" value={ticketId} onChange={(e) => setTicketId(e.target.value)} />
            <Input label="Node ID" value={nodeId} onChange={(e) => setNodeId(e.target.value)} />
            <Input label="Netnode ID" value={netnodeId} onChange={(e) => setNetnodeId(e.target.value)} />
            <Input label="Netdev ID" value={netdevId} onChange={(e) => setNetdevId(e.target.value)} />
            <Input label="Address ID" value={addressId} onChange={(e) => setAddressId(e.target.value)} />
            <Input label="Division ID" value={divisionId} onChange={(e) => setDivisionId(e.target.value)} />
          </div>
        </CollapsibleSection>

        <Card>
          <CardBody>
            <label className="form-label">Notatka</label>
            <textarea
              className="input"
              style={{ minHeight: '100px' }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </CardBody>
        </Card>

        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Zapisywanie...' : isEdit ? 'Zapisz zmiany' : 'Utwórz zdarzenie'}
        </Button>
      </form>
    </div>
  );
};

export default EventForm;
