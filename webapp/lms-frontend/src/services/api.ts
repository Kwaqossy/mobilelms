// API URL - backend jest na lms.kobas.pl, frontend na mobilelms.kobas.pl
const API_URL = import.meta.env.VITE_API_URL || 'https://lms.kobas.pl/api';

type QueryParams = Record<string, string | number | boolean | undefined>;
type Payload = Record<string, unknown>;

interface LoginCredentials {
  username: string;
  password: string;
}

const toSearchParams = (params: QueryParams) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined) {
      return;
    }
    search.set(key, String(value));
  });
  return search;
};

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

const refreshTokenFromStorage = async (): Promise<string | null> => {
  const userCredentials = localStorage.getItem('user_credentials');
  if (!userCredentials) {
    return null;
  }

  const { username, password } = JSON.parse(userCredentials) as LoginCredentials;
  const data = await api.login({ username, password });
  if (data?.token) {
    localStorage.setItem('jwt_token', data.token);
    return data.token;
  }
  return null;
};

const fetchWithAuth = async (url: string, init: RequestInit) => {
  let response = await fetch(url, init);
  if (response.status !== 401) {
    return response;
  }

  const refreshed = await refreshTokenFromStorage();
  if (!refreshed) {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_credentials');
    window.location.href = '/login';
    return response;
  }

  const headers = getHeaders();
  response = await fetch(url, { ...init, headers });
  return response;
};

export const api = {
  // Auth
  login: async (credentials: LoginCredentials) => {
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
      } catch {
        throw new Error(`Invalid JSON response: ${text.substring(0, 100)}`);
      }

      // Sprawdź status odpowiedzi
      if (!res.ok) {
        throw new Error(data.error || `Login failed: ${res.status} ${res.statusText}`);
      }

      return data;
    } catch (error: unknown) {
      // Lepsze logowanie błędów sieciowych
      if (error instanceof Error && error.name === 'TypeError' && error.message.includes('fetch')) {
        console.error('Network error:', error);
        throw new Error(`Nie można połączyć się z serwerem. Sprawdź połączenie internetowe i czy serwer ${API_URL} jest dostępny.`);
      }
      throw error;
    }
  },

  // Clients
  getClients: async (params: QueryParams = {}) => {
    const query = toSearchParams(params).toString();
    const res = await fetchWithAuth(`${API_URL}/clients?${query}`, {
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
    const res = await fetchWithAuth(`${API_URL}/clients/${id}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch client');
    return res.json();
  },
  createClient: async (data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/clients`, {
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

  updateClient: async (id: number | string, data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/clients/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to update client');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(`Failed to update client: ${res.status} ${res.statusText}`);
        }
        throw e;
      }
    }
    return res.json();
  },

  // Networks
  getNetDevices: async (name?: string) => {
    const query = name ? `?name=${encodeURIComponent(name)}` : '';
    const res = await fetchWithAuth(`${API_URL}/netdevices${query}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch network devices');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch network devices');
        }
        throw e;
      }
    }
    return res.json();
  },

  getNetworks: async () => {
    const res = await fetchWithAuth(`${API_URL}/networks`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch networks');
    return res.json();
  },
  getFirstFreeIp: async (networkId: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/networks/${networkId}/first-free-ip`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch first free IP');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch first free IP');
        }
        throw e;
      }
    }
    return res.json();
  },
  getSuggestedIps: async (networkId: number | string, limit?: number) => {
    const url = limit
      ? `${API_URL}/networks/${networkId}/suggest-ips?limit=${limit}`
      : `${API_URL}/networks/${networkId}/suggest-ips`;

    const res = await fetchWithAuth(url, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch suggested IPs');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch suggested IPs');
        }
        throw e;
      }
    }
    return res.json();
  },

  // Tickets
  getTickets: async (params: QueryParams = {}) => {
    const query = toSearchParams(params).toString();
    const res = await fetchWithAuth(`${API_URL}/tickets?${query}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch tickets');
    return res.json();
  },
  getTicket: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/tickets/${id}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch ticket');
    return res.json();
  },
  updateTicketStatus: async (id: number | string, status: number) => {
    const res = await fetchWithAuth(`${API_URL}/tickets/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status }),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to update ticket status');
    return res.json();
  },
  createTicket: async (data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/tickets`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create ticket');
    }
    return res.json();
  },
  updateTicket: async (id: number | string, data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/tickets/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update ticket');
    }
    return res.json();
  },
  addTicketMessage: async (id: number | string, body: string, type: 'note' | 'reply' = 'note') => {
    const res = await fetchWithAuth(`${API_URL}/tickets/${id}/messages`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ body, type }),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to add message');
    }
    return res.json();
  },
  assignTicket: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/tickets/${id}/assign`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to assign ticket');
    }
    return res.json();
  },

  // Queues
  getQueues: async () => {
    const res = await fetchWithAuth(`${API_URL}/queues`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch queues');
    return res.json();
  },

  // Nodes
  getNodes: async (params: QueryParams = {}) => {
    const query = toSearchParams(params).toString();
    const res = await fetchWithAuth(`${API_URL}/nodes?${query}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to fetch nodes');
    return res.json();
  },
  getNode: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/nodes/${id}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch node');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch node');
        }
        throw e;
      }
    }
    return res.json();
  },
  updateNode: async (id: number | string, data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/nodes/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to update node');
    return res.json();
  },
  createNode: async (clientId: number | string, data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/clients/${clientId}/nodes`, {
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
  deleteNode: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/nodes/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to delete node');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(`Failed to delete node: ${res.status} ${res.statusText}`);
        }
        throw e;
      }
    }
    return res.json();
  },
  toggleNodeAccess: async (id: number | string, access?: 0 | 1) => {
    const res = await fetchWithAuth(`${API_URL}/nodes/${id}/access`, {
      method: 'POST',
      headers: getHeaders(),
      body: access !== undefined ? JSON.stringify({ access }) : undefined,
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to toggle node access');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(`Failed to toggle node access: ${res.status} ${res.statusText}`);
        }
        throw e;
      }
    }
    return res.json();
  },
  toggleNodeWarning: async (id: number | string, warning?: 0 | 1) => {
    const res = await fetchWithAuth(`${API_URL}/nodes/${id}/warning`, {
      method: 'POST',
      headers: getHeaders(),
      body: warning !== undefined ? JSON.stringify({ warning }) : undefined,
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to toggle node warning');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(`Failed to toggle node warning: ${res.status} ${res.statusText}`);
        }
        throw e;
      }
    }
    return res.json();
  },

  // Dashboard
  getDashboardStats: async () => {
    const res = await fetchWithAuth(`${API_URL}/dashboard/stats`, {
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
    const res = await fetchWithAuth(`${API_URL}/gus/search?type=${type}&query=${encodeURIComponent(query)}`, {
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
  },

  // Timetable
  getEvents: async (params: QueryParams = {}) => {
    const query = toSearchParams(params).toString();
    const res = await fetchWithAuth(`${API_URL}/events?${query}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch events');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch events');
        }
        throw e;
      }
    }
    return res.json();
  },
  getEvent: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch event');
        }
        throw e;
      }
    }
    return res.json();
  },
  createEvent: async (data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/events`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to create event');
        }
        throw e;
      }
    }
    return res.json();
  },
  updateEvent: async (id: number | string, data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to update event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to update event');
        }
        throw e;
      }
    }
    return res.json();
  },
  closeEvent: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}/close`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to close event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to close event');
        }
        throw e;
      }
    }
    return res.json();
  },
  openEvent: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}/open`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to open event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to open event');
        }
        throw e;
      }
    }
    return res.json();
  },
  assignEvent: async (id: number | string, userId?: number) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}/assign`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userId ? { userid: userId } : {}),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to assign event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to assign event');
        }
        throw e;
      }
    }
    return res.json();
  },
  unassignEvent: async (id: number | string, userId?: number) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}/unassign`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userId ? { userid: userId } : {}),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to unassign event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to unassign event');
        }
        throw e;
      }
    }
    return res.json();
  },
  addEventNote: async (id: number | string, note: string) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}/note`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ note }),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save note');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to save note');
        }
        throw e;
      }
    }
    return res.json();
  },
  deleteEvent: async (id: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/events/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to delete event');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to delete event');
        }
        throw e;
      }
    }
    return res.json();
  },
  getEventTypes: async () => {
    const res = await fetchWithAuth(`${API_URL}/event-types`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch event types');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch event types');
        }
        throw e;
      }
    }
    return res.json();
  },
  getUsers: async () => {
    const res = await fetchWithAuth(`${API_URL}/users`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch users');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch users');
        }
        throw e;
      }
    }
    return res.json();
  },
  getUserGroups: async () => {
    const res = await fetchWithAuth(`${API_URL}/usergroups`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch user groups');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch user groups');
        }
        throw e;
      }
    }
    return res.json();
  },
  getDivisions: async () => {
    const res = await fetchWithAuth(`${API_URL}/divisions`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch divisions');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch divisions');
        }
        throw e;
      }
    }
    return res.json();
  },

  // Global Search
  globalSearch: async (query: string, types?: ('customer' | 'node' | 'ticket')[], limit?: number) => {
    const params = new URLSearchParams({ q: query });
    if (types && types.length > 0) {
      params.append('types', types.join(','));
    }
    if (limit) {
      params.append('limit', limit.toString());
    }
    const res = await fetchWithAuth(`${API_URL}/search?${params}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to search');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to search');
        }
        throw e;
      }
    }
    return res.json();
  },

  // Network Map
  getMapData: async () => {
    const res = await fetchWithAuth(`${API_URL}/map`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch map data');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch map data');
        }
        throw e;
      }
    }
    return res.json();
  },

  getMapStatus: async () => {
    const res = await fetchWithAuth(`${API_URL}/map/status`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch map status');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch map status');
        }
        throw e;
      }
    }
    return res.json();
  },

  ping: async (host: string, count: number = 3) => {
    const res = await fetchWithAuth(`${API_URL}/ping`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ host, count }),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to ping host');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to ping host');
        }
        throw e;
      }
    }
    return res.json();
  },

  // Tariffs and Assignments
  getTariffs: async (type?: number) => {
    const params = new URLSearchParams();
    if (type !== undefined) {
      params.append('type', type.toString());
    }
    const query = params.toString();
    const res = await fetchWithAuth(`${API_URL}/v1/tariffs${query ? `?${query}` : ''}`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch tariffs');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch tariffs');
        }
        throw e;
      }
    }
    return res.json();
  },
  getCustomerAssignments: async (customerId: number | string) => {
    const res = await fetchWithAuth(`${API_URL}/v1/customers/${customerId}/assignments`, {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch assignments');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch assignments');
        }
        throw e;
      }
    }
    return res.json();
  },
  createAssignment: async (customerId: number | string, data: Payload) => {
    const res = await fetchWithAuth(`${API_URL}/v1/customers/${customerId}/assignments`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
      credentials: 'include'
    });
    if (!res.ok) {
      try {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create assignment');
      } catch (e) {
        if (e instanceof Error && e.message.includes('JSON')) {
          throw new Error(`Failed to create assignment: ${res.status} ${res.statusText}`);
        }
        throw e;
      }
    }
    return res.json();
  },
};
