import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import type {
  MapDevice,
  MapNode,
  DeviceLink,
  NodeLink,
  DeviceState,
  MapFilters,
} from '../types/map';
import { defaultMapFilters } from '../types/map';

interface MapDataState {
  devices: Record<number, MapDevice>;
  nodes: Record<number, MapNode>;
  devlinks: DeviceLink[];
  nodelinks: NodeLink[];
  timestamp: number;
}

interface UseMapDataOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // ms, default 30000 (30s)
  filters?: MapFilters;
}

interface UseMapDataReturn {
  data: MapDataState | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  refreshStatus: () => Promise<void>;
  lastUpdate: Date | null;
}

const DEFAULT_REFRESH_INTERVAL = 30000;

export function useMapData(options: UseMapDataOptions = {}): UseMapDataReturn {
  const {
    autoRefresh = true,
    refreshInterval = DEFAULT_REFRESH_INTERVAL,
  } = options;

  const [data, setData] = useState<MapDataState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const intervalRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  // Full data refresh
  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.getMapData();

      if (!isMountedRef.current) return;

      setData({
        devices: response.devices || {},
        nodes: response.nodes || {},
        devlinks: response.devlinks || [],
        nodelinks: response.nodelinks || [],
        timestamp: response.timestamp,
      });
      setLastUpdate(new Date());
    } catch (err) {
      if (!isMountedRef.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load map data');
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // Lightweight status refresh (only updates states)
  const refreshStatus = useCallback(async () => {
    if (!data) return;

    try {
      const response = await api.getMapStatus();

      if (!isMountedRef.current) return;

      setData(prev => {
        if (!prev) return prev;

        // Update device states
        const updatedDevices = { ...prev.devices };
        Object.entries(response.devices as Record<number, { state: DeviceState; lastonline: number }>).forEach(
          ([id, status]) => {
            const deviceId = Number(id);
            if (updatedDevices[deviceId]) {
              updatedDevices[deviceId] = {
                ...updatedDevices[deviceId],
                state: status.state,
                lastonline: status.lastonline,
              };
            }
          }
        );

        // Update node states
        const updatedNodes = { ...prev.nodes };
        Object.entries(response.nodes as Record<number, { state: DeviceState; lastonline: number }>).forEach(
          ([id, status]) => {
            const nodeId = Number(id);
            if (updatedNodes[nodeId]) {
              updatedNodes[nodeId] = {
                ...updatedNodes[nodeId],
                state: status.state,
                lastonline: status.lastonline,
              };
            }
          }
        );

        return {
          ...prev,
          devices: updatedDevices,
          nodes: updatedNodes,
          timestamp: response.timestamp,
        };
      });

      setLastUpdate(new Date());
    } catch (err) {
      console.warn('Failed to refresh map status:', err);
      // Don't set error for status refresh failures - just log
    }
  }, [data]);

  // Initial load
  useEffect(() => {
    isMountedRef.current = true;
    refresh();

    return () => {
      isMountedRef.current = false;
    };
  }, [refresh]);

  // Auto-refresh interval
  useEffect(() => {
    if (!autoRefresh || !data) return;

    intervalRef.current = window.setInterval(() => {
      refreshStatus();
    }, refreshInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [autoRefresh, refreshInterval, refreshStatus, data]);

  return {
    data,
    loading,
    error,
    refresh,
    refreshStatus,
    lastUpdate,
  };
}

// Helper hook for filtered data
export function useFilteredMapData(
  data: MapDataState | null,
  filters: MapFilters = { ...defaultMapFilters }
) {
  const filteredDevices = data?.devices
    ? Object.values(data.devices).filter(device => {
        if (!filters.showDevices) return false;
        const deviceState = Number(device.state);
        if (filters.showOnlyProblems && deviceState !== 2) return false;
        if (filters.showOnlyOnline && deviceState !== 1) return false;
        if (filters.showOnlyOffline && deviceState !== 2) return false;
        return true;
      })
    : [];

  const filteredNodes = data?.nodes
    ? Object.values(data.nodes).filter(node => {
        if (!filters.showNodes) return false;
        const nodeState = Number(node.state);
        if (filters.showOnlyProblems && nodeState !== 2) return false;
        if (filters.showOnlyOnline && nodeState !== 1) return false;
        if (filters.showOnlyOffline && nodeState !== 2) return false;
        // API may return linktype as string
        const linkTypeNum = Number(node.linktype) as 0 | 1 | 2;
        if (!filters.linkTypes.includes(linkTypeNum)) return false;
        return true;
      })
    : [];

  const filteredDevlinks = data?.devlinks
    ? data.devlinks.filter(link => {
        if (!filters.showDeviceLinks) return false;
        // API may return type as string, convert to number for comparison
        const linkTypeNum = Number(link.type) as 0 | 1 | 2;
        if (!filters.linkTypes.includes(linkTypeNum)) return false;
        return true;
      })
    : [];

  const filteredNodelinks = data?.nodelinks
    ? data.nodelinks.filter(link => {
        if (!filters.showNodeLinks) return false;
        // API may return type as string, convert to number for comparison
        const linkTypeNum = Number(link.type) as 0 | 1 | 2;
        if (!filters.linkTypes.includes(linkTypeNum)) return false;
        return true;
      })
    : [];

  return {
    devices: filteredDevices,
    nodes: filteredNodes,
    devlinks: filteredDevlinks,
    nodelinks: filteredNodelinks,
  };
}

// Re-export defaultMapFilters for convenience
export { defaultMapFilters };
