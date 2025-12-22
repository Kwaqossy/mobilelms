import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaClock, FaMapMarkerAlt, FaPlus, FaUser, FaFilter, FaSearch, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { api } from '../../services/api';
import { Badge, Card, CardBody, FAB, Input, Button } from '../ui';
import type { EventType, TimetableEvent } from '../../types/timetable';
import TimetableFilters from './TimetableFilters';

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

  // Filters
  const [mineOnly, setMineOnly] = useState(true);
  const [overdue, setOverdue] = useState(false);
  const [closed, setClosed] = useState<ClosedFilter>('open');
  const [forward, setForward] = useState(7);
  const [date, setDate] = useState(getTodayString());
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  // UI State
  const [showFilters, setShowFilters] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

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

  const handlePrevDay = () => {
    const d = new Date(date);
    d.setDate(d.getDate() - 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setDate(`${year}-${month}-${day}`);
  };

  const handleNextDay = () => {
    const d = new Date(date);
    d.setDate(d.getDate() + 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setDate(`${year}-${month}-${day}`);
  };

  const activeFiltersCount = (closed !== 'open' ? 1 : 0) + (forward !== 7 ? 1 : 0) + (date !== getTodayString() ? 1 : 0);

  return (
    <div className="container" style={{ paddingBottom: '80px' }}>
      {/* Sticky Header with Date Navigator and Actions */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          backgroundColor: 'var(--color-background)',
          zIndex: 10,
          padding: 'var(--spacing-3) 0',
          borderBottom: '1px solid var(--color-border)',
          marginBottom: 'var(--spacing-3)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--spacing-2)'
        }}
      >
        {!showSearch ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
              <h1 style={{ fontSize: 'var(--font-size-xl)', margin: 0, fontWeight: 'bold' }}>Terminarz</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)', backgroundColor: 'var(--color-background-secondary)', borderRadius: 'var(--radius-full)', padding: '2px 8px' }}>
                <button onClick={handlePrevDay} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex' }}><FaChevronLeft size={12} /></button>
                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: '500' }}>{new Date(date).toLocaleDateString()}</span>
                <button onClick={handleNextDay} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex' }}><FaChevronRight size={12} /></button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--spacing-1)' }}>
              <button onClick={() => setShowSearch(true)} className="btn btn-ghost btn-sm" style={{ padding: '8px' }}>
                <FaSearch />
              </button>
              <button onClick={() => setShowFilters(true)} className="btn btn-ghost btn-sm" style={{ padding: '8px', position: 'relative' }}>
                <FaFilter />
                {activeFiltersCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    width: '8px',
                    height: '8px',
                    backgroundColor: 'var(--color-primary)',
                    borderRadius: '50%',
                  }} />
                )}
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', width: '100%', gap: 'var(--spacing-2)', alignItems: 'center' }}>
            <Input
              autoFocus
              placeholder="Szukaj..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              style={{ flex: 1, margin: 0 }}
            />
            <button onClick={() => { setShowSearch(false); setSearchInput(''); }} className="btn btn-ghost btn-sm">
              Anuluj
            </button>
          </div>
        )}
      </div>

      {/* Quick Chips Row */}
      <div style={{
        display: 'flex',
        gap: 'var(--spacing-2)',
        overflowX: 'auto',
        paddingBottom: 'var(--spacing-2)',
        marginBottom: 'var(--spacing-2)',
        scrollbarWidth: 'none', // Hide scrollbar Firefox
        msOverflowStyle: 'none',  // Hide scrollbar IE/Edge
      }}>
        <Button
          size="sm"
          variant={mineOnly ? 'primary' : 'ghost'}
          style={{ borderRadius: 'var(--radius-full)', whiteSpace: 'nowrap', border: mineOnly ? 'none' : '1px solid var(--color-border)' }}
          onClick={() => setMineOnly(prev => !prev)}
        >
          Moje zadania
        </Button>
        <Button
          size="sm"
          variant={overdue ? 'error' : 'ghost'}
          style={{ borderRadius: 'var(--radius-full)', whiteSpace: 'nowrap', border: overdue ? 'none' : '1px solid var(--color-border)' }}
          onClick={() => setOverdue(prev => !prev)}
        >
          Zaległe
        </Button>
        <Button
          size="sm"
          variant="ghost"
          style={{ borderRadius: 'var(--radius-full)', whiteSpace: 'nowrap', border: '1px solid var(--color-border)', fontStyle: 'italic', paddingLeft: '8px', paddingRight: '8px' }}
          onClick={() => setShowFilters(true)}
        >
          {events.length} zadań
        </Button>
      </div>

      <TimetableFilters
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        date={date}
        setDate={setDate}
        forward={forward}
        setForward={setForward}
        closed={closed}
        setClosed={setClosed}
      />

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
                  textTransform: 'capitalize',
                  position: 'sticky',
                  top: '60px', // Below main header
                  backgroundColor: 'var(--color-background)',
                  padding: '4px 0',
                  zIndex: 5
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
                            {/* Removed calendar icon on right side to save space or keep cleaner look? Keeping for now but maybe remove if cluttered */}
                            {/* <div style={{ display: 'flex', alignItems: 'center', color: 'var(--color-text-tertiary)' }}>
                              <FaCalendarAlt />
                            </div> */}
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
