/**
 * Network Map Types
 * Based on original LMS map.inc.php and map.js
 */

// Device status: 0=unknown, 1=online, 2=offline
export type DeviceState = 0 | 1 | 2;

// Link types from definitions.php
export const LINKTYPE_WIRE = 0;
export const LINKTYPE_WIRELESS = 1;
export const LINKTYPE_FIBER = 2;

export type LinkType = typeof LINKTYPE_WIRE | typeof LINKTYPE_WIRELESS | typeof LINKTYPE_FIBER;

// Coordinates
export interface LatLon {
  lat: number;
  lon: number;
}

// Radio sector (from netradiosectors table)
export interface RadioSector {
  id: number;
  name: string;
  azimuth: number;       // Direction in degrees (0-360)
  width: number;         // Beam width in degrees
  rsrange: number;       // Range in meters
  frequency?: number;
  frequency2?: number;
  bandwidth?: number;
  technology?: number;
}

// Network device (router, switch, AP, etc.)
export interface MapDevice {
  id: number;
  name: string;
  location: string;
  ipaddr: string | null;
  nodeid: string | null;  // Comma-separated node IDs
  lastonline: number | null;
  lat: number;
  lon: number;
  state: DeviceState;
  url?: string;           // Management URL
  comment?: string;
  radiosectors?: RadioSector[];
  ownerid?: number;
}

// Customer node (computer, endpoint)
export interface MapNode {
  id: number;
  name: string;
  ipaddr: string;
  location: string;
  lastonline: number | null;
  lat: number;
  lon: number;
  state: DeviceState;
  linktype: LinkType;
  linktechnology: number;
  linktypeicon: 'wired' | 'wireless' | 'fiber' | '';
  linktypename: string;
  linktechnologyname: string;
  url?: string;
  comment?: string;
  ownerid?: number;
  netdev?: number;
}

// Waypoint for link path
export interface LinkWaypoint {
  lon: number;
  lat: number;
}

// Foreign entity info
export interface ForeignEntity {
  id: string;
  name: string;
  type: 0 | 1;  // 0=unknown, 1=known
}

// Device-to-device link
export interface DeviceLink {
  id: number;
  netlinkid: number;
  src: number;            // Source device ID
  dst: number;            // Destination device ID
  type: LinkType;
  technology: number;
  speed: number;
  srclat: number;
  srclon: number;
  dstlat: number;
  dstlon: number;
  typename: string;
  technologyname: string;
  speedname: string;
  foreignentity?: ForeignEntity;
  customers?: number[];
  points: Record<number, LinkWaypoint>;
}

// Node-to-device link
export interface NodeLink {
  nodeid: number;
  netdev: number;         // Device ID
  type: LinkType;
  technology: number;
  speed: number;
  nodelat: number;
  nodelon: number;
  netdevlat: number;
  netdevlon: number;
  typename: string;
  technologyname: string;
  speedname: string;
}

// Net range (coverage area)
export interface NetRange {
  id: number;
  netrangeid: number;
  lat: number;
  lon: number;
  location: string;
  city: string;
  street?: string;
  building_num: string;
  linktype: LinkType;
  linktechnology: number;
  downlink: number;
  uplink: number;
  type: 1 | 2;            // 1=real, 2=theoretical
  services: number;       // Bitmask: 1=wholesale, 2=retail
  existing: 0 | 1;
  typename: string;
  technologyname: string;
  speedname: string;
  rangetypename: string;
  existingname: string;
  servicesname: string;
}

// Full map data response from API
export interface MapData {
  devices: Record<number, MapDevice>;
  devlinks: DeviceLink[] | null;
  nodes: Record<number, MapNode>;
  nodelinks: NodeLink[] | null;
  ranges: NetRange[] | null;
  timestamp: number;
}

// Lightweight status update response
export interface MapStatusData {
  devices: Record<number, { state: DeviceState; lastonline: number | null }>;
  nodes: Record<number, { state: DeviceState; lastonline: number | null }>;
  timestamp: number;
}

// Map filter settings
export interface MapFilters {
  showDevices: boolean;
  showNodes: boolean;
  showDeviceLinks: boolean;
  showNodeLinks: boolean;
  showRadioSectors: boolean;
  showRanges: boolean;
  showOnlyOnline: boolean;
  showOnlyOffline: boolean;
  showOnlyProblems: boolean; // Quick filter for offline devices/nodes
  linkTypes: LinkType[];
}

// Default filter settings
export const defaultMapFilters: MapFilters = {
  showDevices: true,
  showNodes: true,
  showDeviceLinks: true,
  showNodeLinks: true,
  showRadioSectors: true,
  showRanges: false,
  showOnlyOnline: false,
  showOnlyOffline: false,
  showOnlyProblems: false,
  linkTypes: [LINKTYPE_WIRE, LINKTYPE_WIRELESS, LINKTYPE_FIBER],
};

// Link style helpers
export const LINK_COLORS: Record<LinkType, string> = {
  [LINKTYPE_WIRE]: '#00cc00',       // Green for wire
  [LINKTYPE_WIRELESS]: '#0066ff',   // Blue for wireless
  [LINKTYPE_FIBER]: '#ff0000',      // Red for fiber
};

export const SPEED_WIDTHS: Record<number, number> = {
  10000: 1,      // 10 Mbps
  100000: 2,     // 100 Mbps
  1000000: 3,    // 1 Gbps
  10000000: 5,   // 10 Gbps
};

export const STATE_COLORS: Record<DeviceState, string> = {
  0: '#808080',  // Unknown - gray
  1: '#00cc00',  // Online - green
  2: '#ff0000',  // Offline - red
};

// Ping result
export interface PingResult {
  host: string;
  success: boolean;
  time?: number;        // Response time in ms
  error?: string;
}
