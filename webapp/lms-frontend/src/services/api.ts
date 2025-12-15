// API URL - backend jest na lms.kobas.pl, frontend na mobilelms.kobas.pl
const API_URL = import.meta.env.VITE_API_URL || 'https://lms.kobas.pl/api';

const getHeaders = () => {
  const token = localStorage.getItem('jwt_token');
  console.log('getHeaders - token exists:', !!token, 'token length:', token?.length);
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  } else {
    console.warn('getHeaders - No token found in localStorage!');
  }
  
  return headers;
};

export const api = {
  // Auth
  login: async (credentials: any) => {
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
        credentials: 'include', // Włącz cookies dla CORS
      });
      
      // Pobierz tekst odpowiedzi (można przeczytać tylko raz!)
      const text = await res.text();
      
      // Sprawdź czy odpowiedź jest pusta
      if (!text || text.trim().length === 0) {
        throw new Error(`Server returned empty response (${res.status} ${res.statusText})`);
      }
      
      // Spróbuj parsować JSON
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error(`Invalid JSON response: ${text.substring(0, 100)}`);
      }
      
      // Sprawdź status odpowiedzi
      if (!res.ok) {
        throw new Error(data.error || `Login failed: ${res.status} ${res.statusText}`);
      }
      
      return data;
    } catch (error: any) {
      // Lepsze logowanie błędów sieciowych
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        console.error('Network error:', error);
        throw new Error(`Nie można połączyć się z serwerem. Sprawdź połączenie internetowe i czy serwer ${API_URL} jest dostępny.`);
      }
      throw error;
    }
  },

  // Clients
  getClients: async (params: any = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_URL}/clients?${query}`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch clients');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch clients');
        }
        throw e;
      }
    }
    return res.json();
  },
  getClient: async (id: number | string) => {
    const res = await fetch(`${API_URL}/clients/${id}`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch client');
    return res.json();
  },
  createClient: async (data: any) => {
    const res = await fetch(`${API_URL}/clients`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create client');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(`Failed to create client: ${res.status} ${res.statusText}`);
        }
        throw e;
      }
    }
    return res.json();
  },

  // Networks
  getNetworks: async () => {
    const res = await fetch(`${API_URL}/networks`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch networks');
    return res.json();
  },

  // Tickets
  getTickets: async (params: any = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_URL}/tickets?${query}`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch tickets');
    return res.json();
  },
  getTicket: async (id: number | string) => {
    const res = await fetch(`${API_URL}/tickets/${id}`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch ticket');
    return res.json();
  },
  updateTicketStatus: async (id: number | string, status: number) => {
    const res = await fetch(`${API_URL}/tickets/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status }),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to update ticket status');
    return res.json();
  },

  // Queues
  getQueues: async () => {
    const res = await fetch(`${API_URL}/queues`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch queues');
    return res.json();
  },

  // Nodes
  getNodes: async (params: any = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_URL}/nodes?${query}`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch nodes');
    return res.json();
  },
  getNode: async (id: number | string) => {
    const res = await fetch(`${API_URL}/nodes/${id}`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch node');
    return res.json();
  },
  updateNode: async (id: number | string, data: any) => {
    const res = await fetch(`${API_URL}/nodes/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to update node');
    return res.json();
  },
  createNode: async (clientId: number | string, data: any) => {
    const res = await fetch(`${API_URL}/clients/${clientId}/nodes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create node');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(`Failed to create node: ${res.status} ${res.statusText}`);
        }
        throw e;
      }
    }
    return res.json();
  },

  // Dashboard
  getDashboardStats: async () => {
    const res = await fetch(`${API_URL}/dashboard/stats`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch dashboard stats');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch dashboard stats');
        }
        throw e;
      }
    }
    return res.json();
  },

  // GUS API
  searchGus: async (type: 'ten' | 'regon' | 'rbe', query: string) => {
    const res = await fetch(`${API_URL}/gus/search?type=${type}&query=${encodeURIComponent(query)}`, { 
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || err.warning || 'Failed to search GUS');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to search GUS');
        }
        throw e;
      }
    }
    return res.json();
  }
};
