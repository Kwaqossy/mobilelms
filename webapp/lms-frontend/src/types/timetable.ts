export interface EventType {
  id: number;
  label: string;
  alias?: string | null;
}

export interface EventUser {
  id: number;
  name?: string;
  rname?: string;
  login?: string;
  access?: number;
  deleted?: number;
}

export type EventUserMap = Record<string, { rname?: string; name?: string; login?: string }>;

export interface TimetableEvent {
  id: number;
  title: string;
  description?: string;
  note?: string;
  date: number;
  begintime: number;
  enddate: number;
  endtime: number;
  customerid?: number;
  customername?: string;
  customerphone?: string;
  customerlocation?: string;
  address_id?: number;
  location?: string;
  nodeid?: number;
  nodelocation?: string;
  netnodeid?: number;
  netnode_name?: string;
  netnode_location?: string;
  netdevid?: number;
  netdev_name?: string;
  ticketid?: number;
  divisionid?: number;
  div_label?: string;
  userid?: number;
  username?: string;
  closed?: number;
  closeddate?: number;
  type?: number;
  wholeday?: boolean;
  multiday?: boolean;
  assigned_to_me?: boolean;
  can_modify?: boolean;
  userlist?: EventUser[] | EventUserMap;
}

export interface EventPhone {
  contact: string;
  fullname?: string;
}

export interface EventTicket {
  id: number;
  name?: string;
  subject?: string;
}

export interface TimetableEventDetail extends TimetableEvent {
  private?: number;
  creationdate?: number;
  moddate?: number;
  moduserid?: number;
  modusername?: string;
  closeduserid?: number;
  closedusername?: string;
  node_name?: string;
  node_location?: string;
  netdevice_name?: string;
  wholedays?: boolean;
  helpdesk?: boolean;
  phones?: EventPhone[];
  ticket?: EventTicket;
}
