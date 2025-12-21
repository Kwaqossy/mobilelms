import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { Card, CardBody, Button, Input, Select } from '../ui';
import { FaArrowLeft, FaTicketAlt, FaTimes } from 'react-icons/fa';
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
      console.log('API getQueues response:', queuesData); // Debug log

      let queueList: Queue[] = [];
      if (Array.isArray(queuesData)) {
        queueList = queuesData;
      } else if (queuesData && typeof queuesData === 'object') {
        // Handle "dictionary" response where keys are IDs
        queueList = Object.values(queuesData);
      }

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
      <div className="d-flex justify-center p-5">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  return (
    <div className="container pb-6">
      {/* Header */}
      <div className="d-flex align-center gap-3 mb-4">
        <Button variant="ghost" icon onClick={() => navigate('/tickets')}>
          <FaArrowLeft />
        </Button>
        <h1 className="m-0 text-xl text-primary">
          Nowe zgłoszenie
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="d-grid gap-4">
        {/* Kolejka */}
        <Card>
          <CardBody>
            <Select
              label="Kolejka *"
              value={queueId}
              onChange={(e) => setQueueId(Number(e.target.value))}
              required
            >
              <option value={0}>-- Wybierz kolejkę --</option>
              {queues.map(q => (
                <option key={q.id} value={q.id}>{q.name}</option>
              ))}
            </Select>
            {queues.length === 0 && (
              <div className="text-sm text-error mt-1">
                Nie znaleziono żadnych kolejek. Skontaktuj się z administratorem.
              </div>
            )}
          </CardBody>
        </Card>

        {/* Temat */}
        <Card>
          <CardBody>
            <Input
              label="Temat *"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Krótki opis problemu..."
              required
            />
          </CardBody>
        </Card>

        {/* Klient */}
        <Card>
          <CardBody>
            <label className="form-label">
              Klient
            </label>
            {customerId ? (
              <div className="d-flex align-center gap-2">
                <div className="flex-1 p-3 bg-surface-secondary rounded border">
                  {customerName} (#{customerId})
                </div>
                <Button variant="ghost" onClick={clearClient} type="button">
                  <FaTimes />
                </Button>
              </div>
            ) : (
              <div className="position-relative">
                <Input
                  value={clientSearch}
                  onChange={(e) => handleClientSearch(e.target.value)}
                  onFocus={() => setShowClientSearch(true)}
                  placeholder="Szukaj klienta..."
                />
                {showClientSearch && clients.length > 0 && (
                  <div className="position-absolute left-0 right-0 bg-surface border rounded max-h-48 overflow-y-auto z-10 shadow-lg" style={{ top: 'calc(100% + 4px)' }}>
                    {clients.map(c => (
                      <div
                        key={c.id}
                        onClick={() => selectClient(c)}
                        className="p-3 cursor-pointer border-bottom hover-bg-surface-secondary"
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
          <CardBody>
            <label className="form-label">
              Opis
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Szczegółowy opis problemu..."
              className="input w-100"
              style={{ minHeight: '120px', resize: 'vertical' }}
            />
          </CardBody>
        </Card>

        {/* Priorytet */}
        <Card>
          <CardBody>
            <label className="form-label">
              Priorytet
            </label>
            <div className="d-flex gap-2 flex-wrap">
              {[TicketPriority.NORMAL, TicketPriority.HIGHER, TicketPriority.URGENT, TicketPriority.CRITICAL].map(p => (
                <label
                  key={p}
                  className={`flex-1 min-w-20 p-2 text-center rounded border cursor-pointer text-sm ${priority === p ? 'border-primary bg-primary-bg text-primary font-medium' : 'border'
                    }`}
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
          <CardBody>
            <label className="form-label">
              Zgłaszający (opcjonalnie)
            </label>
            <div className="d-flex gap-2">
              <input
                type="text"
                value={requestorName}
                onChange={(e) => setRequestorName(e.target.value)}
                placeholder="Imię i nazwisko"
                className="input flex-1"
              />
              <input
                type="tel"
                value={requestorPhone}
                onChange={(e) => setRequestorPhone(e.target.value)}
                placeholder="Telefon"
                className="input"
                style={{ width: '120px' }}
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
          className="p-4 text-lg"
        >
          <FaTicketAlt /> {submitting ? 'Tworzenie...' : 'Utwórz zgłoszenie'}
        </Button>
      </form>
    </div>
  );
};

export default TicketCreateForm;
