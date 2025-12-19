import { FaCircle, FaDesktop, FaNetworkWired, FaServer, FaWifi } from 'react-icons/fa';

export type NodeType = 'computer' | 'router' | 'switch' | 'server' | 'ap' | 'other';

export interface NodeTypeOption {
  value: NodeType;
  label: string;
  icon: React.ReactNode;
  description: string;
}

export const NODE_TYPE_OPTIONS: NodeTypeOption[] = [
  {
    value: 'computer',
    label: 'Komputer',
    icon: <FaDesktop />,
    description: 'Komputer stacjonarny lub laptop'
  },
  {
    value: 'router',
    label: 'Router',
    icon: <FaNetworkWired />,
    description: 'Router sieciowy'
  },
  {
    value: 'switch',
    label: 'Switch',
    icon: <FaNetworkWired />,
    description: 'Przełącznik sieciowy'
  },
  {
    value: 'server',
    label: 'Serwer',
    icon: <FaServer />,
    description: 'Serwer'
  },
  {
    value: 'ap',
    label: 'Access Point',
    icon: <FaWifi />,
    description: 'Punkt dostępowy WiFi'
  },
  {
    value: 'other',
    label: 'Inne',
    icon: <FaCircle />,
    description: 'Inne urządzenie sieciowe'
  }
];
