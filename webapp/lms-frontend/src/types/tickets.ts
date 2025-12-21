// Types for Helpdesk/Tickets module

export const TicketState = {
  NEW: 0,
  OPEN: 1,
  RESOLVED: 2,
  DEAD: 3,
  SCHEDULED: 4,
  WAITING: 5,
  EXPIRED: 6,
  VERIFIED: 7
} as const;

export type TicketState = typeof TicketState[keyof typeof TicketState];

export const TicketPriority = {
  IDLE: -3,
  VERY_LOW: -2,
  LOW: -1,
  NORMAL: 0,
  HIGHER: 1,
  URGENT: 2,
  CRITICAL: 3
} as const;

export type TicketPriority = typeof TicketPriority[keyof typeof TicketPriority];

export interface Ticket {
  id: number;
  ticketid?: number;
  queueid: number;
  queuename?: string;
  subject: string;
  state: TicketState;
  priority: TicketPriority;
  customerid: number | null;
  customername?: string | null;
  owner: number | null;
  ownername?: string | null;
  requestor?: string | null;
  requestor_phone?: string | null;
  requestor_mail?: string | null;
  createtime: number;
  modtime?: number | null;
  resolvetime?: number | null;
  deadline?: number | null;
  address?: string | null;
  location?: string | null;
  cause?: number;
  source?: number;
  messages?: TicketMessage[];
  body?: string;
}

export interface TicketMessage {
  id: number;
  ticketid: number;
  userid?: number | null;
  username?: string | null;
  customerid?: number | null;
  customername?: string | null;
  body: string;
  createtime: number;
  type: number;
  subject?: string;
}

export interface Queue {
  id: number;
  name: string;
  description?: string;
  email?: string;
}

export interface TicketCreateData {
  queue_id: number;
  subject: string;
  body?: string;
  customer_id?: number;
  priority?: TicketPriority;
  requestor_name?: string;
  requestor_phone?: string;
  requestor_email?: string;
  deadline?: number;
  node_id?: number;
}

export interface TicketFilters {
  status?: number;
  owner?: 'me' | 'unassigned' | number;
  queue_id?: number;
  priority?: TicketPriority;
  deadline?: 'overdue' | 'today' | 'week';
  limit?: number;
  offset?: number;
  sort?: 'deadline' | 'priority' | 'createtime' | 'modtime';
  order?: 'asc' | 'desc';
}

// Helpers
export const TICKET_STATE_LABELS: Record<number, string> = {
  [TicketState.NEW]: 'Nowe',
  [TicketState.OPEN]: 'W trakcie',
  [TicketState.RESOLVED]: 'Rozwiązane',
  [TicketState.DEAD]: 'Odrzucone',
  [TicketState.SCHEDULED]: 'Zaplanowane',
  [TicketState.WAITING]: 'Oczekuje',
  [TicketState.EXPIRED]: 'Przeterminowane',
  [TicketState.VERIFIED]: 'Zweryfikowane'
};

export const TICKET_STATE_COLORS: Record<number, string> = {
  [TicketState.NEW]: 'error',
  [TicketState.OPEN]: 'warning',
  [TicketState.RESOLVED]: 'success',
  [TicketState.DEAD]: 'neutral',
  [TicketState.SCHEDULED]: 'info',
  [TicketState.WAITING]: 'warning',
  [TicketState.EXPIRED]: 'error',
  [TicketState.VERIFIED]: 'success'
};

export const TICKET_PRIORITY_LABELS: Record<number, string> = {
  [TicketPriority.IDLE]: 'Bezczynne',
  [TicketPriority.VERY_LOW]: 'Bardzo niski',
  [TicketPriority.LOW]: 'Niski',
  [TicketPriority.NORMAL]: 'Normalny',
  [TicketPriority.HIGHER]: 'Ważne',
  [TicketPriority.URGENT]: 'Pilne',
  [TicketPriority.CRITICAL]: 'Krytyczne'
};

export const TICKET_PRIORITY_COLORS: Record<number, string> = {
  [TicketPriority.IDLE]: 'neutral',
  [TicketPriority.VERY_LOW]: 'neutral',
  [TicketPriority.LOW]: 'info',
  [TicketPriority.NORMAL]: 'neutral',
  [TicketPriority.HIGHER]: 'warning',
  [TicketPriority.URGENT]: 'error',
  [TicketPriority.CRITICAL]: 'error'
};
