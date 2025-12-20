import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaClock, FaMapMarkerAlt, FaPlus, FaUser } from 'react-icons/fa';
import { api } from '../../services/api';
import { Badge, Card, CardBody, FAB, Input, Button } from '../ui';
import type { EventType, TimetableEvent } from '../../types/timetable';

type ClosedFilter = 'open' | 'closed' | 'all';

const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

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

const formatDateLabel = (timestamp: number) => {
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString('pl-PL', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit'
  });
};

const formatTimeRange = (event: TimetableEvent) => {
  if (event.endtime === 86400) {
    return 'caly dzien';
  }
  const start = new Date((event.date + event.begintime) * 1000);
  if (event.begintime === event.endtime) {
    return start.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  }
  const end = new Date((event.date + event.endtime) * 1000);
  return `${start.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`;
};

const TimetableList: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<TimetableEvent[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mineOnly, setMineOnly] = useState(true);
  const [overdue, setOverdue] = useState(false);
  const [closed, setClosed] = useState<ClosedFilter>('open');
  const [forward, setForward] = useState(7);
  const [date, setDate] = useState(getTodayString());
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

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
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const loadEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string | number> = {
          date,
          forward,
          mine: mineOnly ? 1 : 0,
          overdue: overdue ? 1 : 0
        };
        if (closed !== 'all') {
          params.closed = closed === 'open' ? 0 : 1;
        }
        if (search) {
          params.search = search;
        }
        const data = await api.getEvents(params);
        setEvents(data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Nie udalo sie pobrac terminarza.');
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, [date, forward, mineOnly, overdue, closed, search]);

  const typeMap = useMemo(() => {
    const map: Record<number, EventType> = {};
    eventTypes.forEach((type) => {
      map[type.id] = type;
    });
    return map;
  }, [eventTypes]);

  const groupedEvents = useMemo(() => {
    const groups: Record<number, TimetableEvent[]> = {};
    events.forEach((event) => {
      const dayKey = event.date;
      if (!groups[dayKey]) {
        groups[dayKey] = [];
      }
      groups[dayKey].push(event);
    });
    Object.values(groups).forEach((dayEvents) =>
      dayEvents.sort((a, b) => (a.begintime ?? 0) - (b.begintime ?? 0))
    );
    return Object.entries(groups)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([day, items]) => ({ day: Number(day), items }));
  }, [events]);

  return (
    <div className="container">
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <h1 className="page-title" style={{ marginBottom: 'var(--spacing-2)' }}>Terminarz</h1>
        <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
          {events.length} {events.length === 1 ? 'zadanie' : 'zadań'}
        </p>
      </div>

      <div style={{ display: 'grid', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-4)' }}>
        <Input
          label="Szukaj"
          placeholder="Tytul, klient, notatka"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <div style={{ display: 'flex', gap: 'var(--spacing-3)', flexWrap: 'wrap' }}>
          <div style={{ minWidth: '140px', flex: 1 }}>
            <label className="form-label">Data startu</label>
            <input
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div style={{ minWidth: '120px' }}>
            <label className="form-label">Zakres</label>
            <select
              className="form-select"
              value={forward}
              onChange={(e) => setForward(Number(e.target.value))}
            >
              <option value={1}>Dzisiaj</option>
              <option value={3}>3 dni</option>
              <option value={7}>7 dni</option>
              <option value={14}>14 dni</option>
            </select>
          </div>
          <div style={{ minWidth: '140px' }}>
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={closed}
              onChange={(e) => setClosed(e.target.value as ClosedFilter)}
            >
              <option value="open">Otwarte</option>
              <option value="closed">Zamkniete</option>
              <option value="all">Wszystkie</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--spacing-3)', flexWrap: 'wrap' }}>
          <Button
            variant={mineOnly ? 'primary' : 'secondary'}
            onClick={() => setMineOnly((prev) => !prev)}
            style={{ flex: 1, minWidth: '140px' }}
          >
            {mineOnly ? 'Moje zadania' : 'Wszystkie widoczne'}
          </Button>
          <Button
            variant={overdue ? 'error' : 'secondary'}
            onClick={() => setOverdue((prev) => !prev)}
            style={{ flex: 1, minWidth: '140px' }}
          >
            {overdue ? 'Zalegle' : 'Pokaz zalegle'}
          </Button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
          <div className="spinner spinner-lg"></div>
          <p style={{ marginTop: 'var(--spacing-4)', color: 'var(--color-text-secondary)' }}>
            Ladowanie terminarza...
          </p>
        </div>
      ) : error ? (
        <div className="alert alert-error">
          <strong>Blad:</strong> {error}
        </div>
      ) : events.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <FaCalendarAlt />
          </div>
          <h3 className="empty-state-title">Brak zadan</h3>
          <p className="empty-state-description">
            Brak zadan w wybranym zakresie.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          {groupedEvents.map(({ day, items }) => (
            <div key={day}>
              <h3
                style={{
                  marginBottom: 'var(--spacing-2)',
                  fontSize: 'var(--font-size-base)',
                  color: 'var(--color-text-secondary)',
                  textTransform: 'capitalize'
                }}
              >
                {formatDateLabel(day)}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                {items.map((event) => {
                  const typeInfo = event.type ? typeMap[event.type] : undefined;
                  const typeLabel = normalizeTypeLabel(typeInfo?.label);
                  const typeVariant = getTypeVariant(typeInfo?.alias);

                  return (
                    <Link
                      key={event.id}
                      to={`/timetable/${event.id}`}
                      style={{ textDecoration: 'none', color: 'inherit' }}
                    >
                      <Card clickable>
                        <CardBody>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--spacing-3)' }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', flexWrap: 'wrap' }}>
                                <Badge variant={typeVariant}>{typeLabel}</Badge>
                                {event.closed ? <Badge variant="neutral">zamkniete</Badge> : null}
                                {event.assigned_to_me ? <Badge variant="success">moje</Badge> : null}
                              </div>
                              <h3
                                style={{
                                  margin: 'var(--spacing-2) 0',
                                  fontSize: 'var(--font-size-lg)',
                                  fontWeight: 'var(--font-weight-semibold)',
                                  color: 'var(--color-text-primary)'
                                }}
                              >
                                {event.title}
                              </h3>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                                <FaClock />
                                <span>{formatTimeRange(event)}</span>
                              </div>
                              {event.customername ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                                  <FaUser />
                                  <span>{event.customername}</span>
                                </div>
                              ) : null}
                              {event.location || event.customerlocation ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--spacing-1)' }}>
                                  <FaMapMarkerAlt />
                                  <span>{event.location || event.customerlocation}</span>
                                </div>
                              ) : null}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', color: 'var(--color-text-tertiary)' }}>
                              <FaCalendarAlt />
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <FAB onClick={() => navigate('/timetable/new')} aria-label="Dodaj zadanie">
        <FaPlus />
      </FAB>
    </div>
  );
};

export default TimetableList;
