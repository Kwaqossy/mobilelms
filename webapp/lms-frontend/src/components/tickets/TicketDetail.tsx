import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

interface TicketDetail {
  ticketid: number;
  subject: string;
  requestor: string;
  customername: string;
  state: number;
  createtime: number;
  ownername: string;
  address: string;
  phone: string;
  body?: string; // Need to check if body is returned
}

const TicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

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
      alert('Nie udało się pobrać szczegółów zgłoszenia');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newState: number) => {
      if (!ticket) return;
      setUpdating(true);
      try {
          await api.updateTicketStatus(ticket.ticketid, newState);
          setTicket({ ...ticket, state: newState });
      } catch (err) {
          alert('Błąd zmiany statusu');
      } finally {
          setUpdating(false);
      }
  }

  const getStatusLabel = (state: number) => {
    // Reuse logic or component
    const labels = ['Nowe', 'Otwarte', 'Rozwiązane', 'Odrzucone', 'Zamknięte', 'Weryfikacja'];
    return labels[state] || 'Inne';
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border" /></div>;
  if (!ticket) return <div>Brak danych</div>;

  return (
    <div className="container mt-3">
      <div className="card shadow-sm mb-3">
          <div className="card-header d-flex justify-content-between align-items-center">
              <span className="badge bg-secondary">#{ticket.ticketid}</span>
              <span className="badge bg-primary">{getStatusLabel(ticket.state)}</span>
          </div>
          <div className="card-body">
              <h5 className="card-title">{ticket.subject}</h5>
              <h6 className="card-subtitle mb-2 text-muted">{ticket.customername}</h6>
              
              <div className="mt-3">
                  <p><strong>Zgłaszający:</strong> {ticket.requestor}</p>
                  <p><strong>Przypisany:</strong> {ticket.ownername || '-'}</p>
                  <p><strong>Utworzono:</strong> {new Date(ticket.createtime * 1000).toLocaleString()}</p>
              </div>
          </div>
      </div>
      
      <div className="d-grid gap-2 mb-3">
          {ticket.state !== 2 && (
            <button 
                className="btn btn-success" 
                onClick={() => handleStatusChange(2)}
                disabled={updating}
            >
                Oznacz jako Rozwiązane
            </button>
          )}
           {ticket.state !== 1 && (
            <button 
                className="btn btn-warning text-dark" 
                onClick={() => handleStatusChange(1)}
                disabled={updating}
            >
                Oznacz jako Otwarte
            </button>
          )}
      </div>
      
      <button className="btn btn-outline-secondary w-100" onClick={() => navigate('/tickets')}>Wróć do listy</button>
    </div>
  );
};

export default TicketDetail;

