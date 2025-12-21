import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { Card, CardBody, Button } from '../ui';
import { FaArrowLeft, FaTicketAlt } from 'react-icons/fa';
import type { Queue } from '../../types/tickets';
import { TicketPriority, TICKET_PRIORITY_LABELS } from '../../types/tickets';

interface Client {
  id: number;
  name: string;
}

const TicketCreateForm: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedCustomerId = searchParams.get('customer_id');

  const [queues, setQueues] = useState<Queue[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [showClientSearch, setShowClientSearch] = useState(false);

  // Form data
  const [queueId, setQueueId] = useState<number>(0);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [customerId, setCustomerId] = useState<number | null>(preselectedCustomerId ? parseInt(preselectedCustomerId) : null);
  const [customerName, setCustomerName] = useState('');
  const [priority, setPriority] = useState<TicketPriority>(TicketPriority.NORMAL);
  const [requestorName, setRequestorName] = useState('');
  const [requestorPhone, setRequestorPhone] = useState('');

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (preselectedCustomerId) {
      loadCustomer(parseInt(preselectedCustomerId));
    }
  }, [preselectedCustomerId]);

  const loadInitialData = async () => {
    try {
      const queuesData = await api.getQueues();
      const queueList = Array.isArray(queuesData) ? queuesData : Object.values(queuesData);
      setQueues(queueList);
      if (queueList.length > 0) {
        setQueueId(queueList[0].id);
      }
    } catch (err) {
      console.error('Error loading queues:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomer = async (id: number) => {
    try {
      const client = await api.getClient(id);
      setCustomerId(id);
      setCustomerName(client.name || `${client.lastname} ${client.firstname || ''}`.trim());
    } catch (err) {
      console.error('Error loading customer:', err);
    }
  };

  const searchClients = async (query: string) => {
    if (query.length < 2) {
      setClients([]);
      return;
    }
    try {
      const result = await api.getClients({ search: query, limit: 10 });
      setClients(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error('Error searching clients:', err);
    }
  };

  const handleClientSearch = (value: string) => {
    setClientSearch(value);
    searchClients(value);
  };

  const selectClient = (client: Client) => {
    setCustomerId(client.id);
    setCustomerName(client.name);
    setClientSearch('');
    setClients([]);
    setShowClientSearch(false);
  };

  const clearClient = () => {
    setCustomerId(null);
    setCustomerName('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!queueId) {
      alert('Wybierz kolejkę');
      return;
    }
    if (!subject.trim()) {
      alert('Podaj temat zgłoszenia');
      return;
    }

    setSubmitting(true);
    try {
      const data = {
        queue_id: queueId,
        subject: subject.trim(),
        body: body.trim(),
        customer_id: customerId || undefined,
        priority,
        requestor_name: requestorName.trim() || undefined,
        requestor_phone: requestorPhone.trim() || undefined,
      };

      const result = await api.createTicket(data);
      navigate(`/tickets/${result.id}`);
    } catch (err) {
      console.error('Error creating ticket:', err);
      alert('Błąd tworzenia zgłoszenia');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBottom: 'var(--spacing-6)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-4)' }}>
        <Button variant="ghost" icon onClick={() => navigate('/tickets')}>
          <FaArrowLeft />
        </Button>
        <h1 style={{ margin: 0, fontSize: 'var(--font-size-xl)', color: 'var(--color-text-primary)' }}>
          Nowe zgłoszenie
        </h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          {/* Kolejka */}
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                Kolejka *
              </label>
              <select
                value={queueId}
                onChange={(e) => setQueueId(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: 'var(--spacing-3)',
                  borderRadius: 'var(--border-radius)',
                  border: '1px solid var(--color-border)',
                  fontSize: 'var(--font-size-base)',
                  backgroundColor: 'var(--color-surface)'
                }}
                required
              >
                <option value={0}>-- Wybierz kolejkę --</option>
                {queues.map(q => (
                  <option key={q.id} value={q.id}>{q.name}</option>
                ))}
              </select>
            </CardBody>
          </Card>

          {/* Temat */}
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                Temat *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Krótki opis problemu..."
                style={{
                  width: '100%',
                  padding: 'var(--spacing-3)',
                  borderRadius: 'var(--border-radius)',
                  border: '1px solid var(--color-border)',
                  fontSize: 'var(--font-size-base)'
                }}
                required
              />
            </CardBody>
          </Card>

          {/* Klient */}
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                Klient
              </label>
              {customerId ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                  <div style={{
                    flex: 1,
                    padding: 'var(--spacing-3)',
                    backgroundColor: 'var(--color-surface-secondary)',
                    borderRadius: 'var(--border-radius)'
                  }}>
                    {customerName} (#{customerId})
                  </div>
                  <Button variant="ghost" onClick={clearClient} type="button">
                    ×
                  </Button>
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    value={clientSearch}
                    onChange={(e) => handleClientSearch(e.target.value)}
                    onFocus={() => setShowClientSearch(true)}
                    placeholder="Szukaj klienta..."
                    style={{
                      width: '100%',
                      padding: 'var(--spacing-3)',
                      borderRadius: 'var(--border-radius)',
                      border: '1px solid var(--color-border)',
                      fontSize: 'var(--font-size-base)'
                    }}
                  />
                  {showClientSearch && clients.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--border-radius)',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      zIndex: 10
                    }}>
                      {clients.map(c => (
                        <div
                          key={c.id}
                          onClick={() => selectClient(c)}
                          style={{
                            padding: 'var(--spacing-3)',
                            cursor: 'pointer',
                            borderBottom: '1px solid var(--color-border)'
                          }}
                        >
                          {c.name} (#{c.id})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Opis */}
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                Opis
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Szczegółowy opis problemu..."
                style={{
                  width: '100%',
                  minHeight: '100px',
                  padding: 'var(--spacing-3)',
                  borderRadius: 'var(--border-radius)',
                  border: '1px solid var(--color-border)',
                  fontSize: 'var(--font-size-base)',
                  resize: 'vertical'
                }}
              />
            </CardBody>
          </Card>

          {/* Priorytet */}
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                Priorytet
              </label>
              <div style={{ display: 'flex', gap: 'var(--spacing-2)', flexWrap: 'wrap' }}>
                {[TicketPriority.NORMAL, TicketPriority.HIGHER, TicketPriority.URGENT, TicketPriority.CRITICAL].map(p => (
                  <label
                    key={p}
                    style={{
                      flex: 1,
                      minWidth: '80px',
                      padding: 'var(--spacing-2)',
                      textAlign: 'center',
                      borderRadius: 'var(--border-radius)',
                      border: priority === p ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                      backgroundColor: priority === p ? 'var(--color-primary-bg)' : 'var(--color-surface)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-sm)'
                    }}
                  >
                    <input
                      type="radio"
                      name="priority"
                      value={p}
                      checked={priority === p}
                      onChange={() => setPriority(p)}
                      style={{ display: 'none' }}
                    />
                    {TICKET_PRIORITY_LABELS[p]}
                  </label>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* Zgłaszający (opcjonalnie) */}
          <Card>
            <CardBody style={{ padding: 'var(--spacing-3)' }}>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)' }}>
                Zgłaszający (opcjonalnie)
              </label>
              <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                <input
                  type="text"
                  value={requestorName}
                  onChange={(e) => setRequestorName(e.target.value)}
                  placeholder="Imię i nazwisko"
                  style={{
                    flex: 1,
                    padding: 'var(--spacing-3)',
                    borderRadius: 'var(--border-radius)',
                    border: '1px solid var(--color-border)',
                    fontSize: 'var(--font-size-base)'
                  }}
                />
                <input
                  type="tel"
                  value={requestorPhone}
                  onChange={(e) => setRequestorPhone(e.target.value)}
                  placeholder="Telefon"
                  style={{
                    width: '120px',
                    padding: 'var(--spacing-3)',
                    borderRadius: 'var(--border-radius)',
                    border: '1px solid var(--color-border)',
                    fontSize: 'var(--font-size-base)'
                  }}
                />
              </div>
            </CardBody>
          </Card>

          {/* Submit */}
          <Button
            type="submit"
            variant="primary"
            block
            disabled={submitting || !queueId || !subject.trim()}
            style={{ padding: 'var(--spacing-4)', fontSize: 'var(--font-size-lg)' }}
          >
            <FaTicketAlt /> {submitting ? 'Tworzenie...' : 'Utwórz zgłoszenie'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default TicketCreateForm;
