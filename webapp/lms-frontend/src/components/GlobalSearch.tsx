import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Input } from './ui';
import {
  FaSearch,
  FaUser,
  FaServer,
  FaTicketAlt,
  FaTimes,
  FaSpinner
} from 'react-icons/fa';

interface CustomerResult {
  id: number;
  name: string;
  lastname: string;
  address: string;
  ten?: string;
}

interface NodeResult {
  id: number;
  name: string;
  ipaddr?: string;
  mac?: string;
  owner?: string;
  description?: string;
  action?: string;
  ownerid: number;
}

interface TicketResult {
  id: number;
  subject: string;
  queue: string;
  status: number;
  createtime: number;
}

interface SearchResults {
  customers: CustomerResult[];
  nodes: NodeResult[];
  tickets: TicketResult[];
}

interface GlobalSearchProps {
  autoFocus?: boolean;
  onClose?: () => void;
  variant?: 'inline' | 'modal';
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({
  autoFocus = false,
  onClose,
  variant = 'inline'
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults>({ customers: [], nodes: [], tickets: [] });
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Flatten results for keyboard navigation
  const flatResults = [
    ...results.customers.map(c => ({ type: 'customer' as const, data: c })),
    ...results.nodes.map(n => ({ type: 'node' as const, data: n })),
    ...results.tickets.map(t => ({ type: 'ticket' as const, data: t })),
  ];

  // Debounced search
  useEffect(() => {
    if (query.length < 2) {
      setResults({ customers: [], nodes: [], tickets: [] });
      setIsOpen(false);
      return;
    }

    const timeout = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.globalSearch(query);
        setResults(data.results || { customers: [], nodes: [], tickets: [] });
        setIsOpen(true);
        setSelectedIndex(-1);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [query]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto focus
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const navigateToResult = useCallback((type: string, id: number, action?: string) => {
    setIsOpen(false);
    setQuery('');
    onClose?.();

    switch (type) {
      case 'customer':
        navigate(action || `/clients/${id}`);
        break;
      case 'node':
        navigate(action || `/nodes/${id}`);
        break;
      case 'ticket':
        navigate(action || `/tickets/${id}`);
        break;
    }
  }, [navigate, onClose]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || flatResults.length === 0) {
      if (e.key === 'Escape') {
        onClose?.();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, flatResults.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < flatResults.length) {
          const item = flatResults[selectedIndex];
          navigateToResult(item.type, item.data.id, 'action' in item.data ? item.data.action : undefined);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        onClose?.();
        break;
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults({ customers: [], nodes: [], tickets: [] });
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const hasResults = results.customers.length > 0 || results.nodes.length > 0 || results.tickets.length > 0;

  const containerStyle: React.CSSProperties = variant === 'modal' ? {
    position: 'relative',
    width: '100%',
  } : {
    position: 'relative',
    width: '100%',
  };

  const dropdownStyle: React.CSSProperties = {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: 'var(--color-background)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--border-radius-lg)',
    boxShadow: 'var(--shadow-lg)',
    maxHeight: '60vh',
    overflowY: 'auto',
    zIndex: 1000,
    marginTop: 'var(--spacing-2)',
  };

  let currentIndex = -1;

  return (
    <div ref={containerRef} style={containerStyle}>
      <div style={{ position: 'relative' }}>
        <Input
          ref={inputRef}
          type="search"
          placeholder="Szukaj klientów, komputerów, zgłoszeń..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => query.length >= 2 && hasResults && setIsOpen(true)}
          style={{
            paddingLeft: 'calc(var(--spacing-4) + 24px)',
            paddingRight: query ? 'calc(var(--spacing-4) + 24px)' : 'var(--spacing-4)',
            width: '100%'
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 'var(--spacing-4)',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--color-text-secondary)',
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {loading ? (
            <span style={{ display: 'inline-flex', animation: 'spin 1s linear infinite' }}><FaSpinner /></span>
          ) : (
            <FaSearch />
          )}
        </div>
        {query && (
          <button
            onClick={clearSearch}
            style={{
              position: 'absolute',
              right: 'var(--spacing-3)',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              padding: 'var(--spacing-1)',
              cursor: 'pointer',
              color: 'var(--color-text-secondary)',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <FaTimes />
          </button>
        )}
      </div>

      {isOpen && (
        <div style={dropdownStyle}>
          {!hasResults && query.length >= 2 && !loading && (
            <div style={{
              padding: 'var(--spacing-6)',
              textAlign: 'center',
              color: 'var(--color-text-secondary)'
            }}>
              Brak wyników dla "{query}"
            </div>
          )}

          {/* Customers */}
          {results.customers.length > 0 && (
            <div>
              <div style={{
                padding: 'var(--spacing-2) var(--spacing-4)',
                backgroundColor: 'var(--color-background-secondary)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-2)',
              }}>
                <FaUser /> Klienci ({results.customers.length})
              </div>
              {results.customers.map((customer) => {
                currentIndex++;
                const itemIndex = currentIndex;
                return (
                  <div
                    key={`customer-${customer.id}`}
                    onClick={() => navigateToResult('customer', customer.id)}
                    style={{
                      padding: 'var(--spacing-3) var(--spacing-4)',
                      cursor: 'pointer',
                      backgroundColor: selectedIndex === itemIndex
                        ? 'var(--color-primary-light)'
                        : 'transparent',
                      borderBottom: '1px solid var(--color-border-light)',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={() => setSelectedIndex(itemIndex)}
                  >
                    <div style={{
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-text-primary)',
                    }}>
                      {customer.name} {customer.lastname}
                    </div>
                    <div style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-text-secondary)',
                      marginTop: '2px',
                    }}>
                      {customer.address}
                      {customer.ten && ` • NIP: ${customer.ten}`}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Nodes */}
          {results.nodes.length > 0 && (
            <div>
              <div style={{
                padding: 'var(--spacing-2) var(--spacing-4)',
                backgroundColor: 'var(--color-background-secondary)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-2)',
              }}>
                <FaServer /> Komputery ({results.nodes.length})
              </div>
              {results.nodes.map((node) => {
                currentIndex++;
                const itemIndex = currentIndex;
                const chipStyle = {
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 8px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-surface-variant)',
                  color: 'var(--color-text-primary)',
                  fontFamily: 'monospace',
                  fontSize: 'var(--font-size-sm)',
                  marginRight: '8px',
                } as const;
                const labelStyle = {
                  textTransform: 'uppercase',
                  fontSize: '10px',
                  letterSpacing: '0.04em',
                  color: 'var(--color-text-secondary)',
                  fontFamily: 'inherit',
                } as const;
                return (
                  <div
                    key={`node-${node.id}`}
                    onClick={() => navigateToResult('node', node.id, node.action)}
                    style={{
                      padding: 'var(--spacing-3) var(--spacing-4)',
                      cursor: 'pointer',
                      backgroundColor: selectedIndex === itemIndex
                        ? 'var(--color-primary-light)'
                        : 'transparent',
                      borderBottom: '1px solid var(--color-border-light)',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={() => setSelectedIndex(itemIndex)}
                  >
                    <div style={{
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-text-primary)',
                    }}>
                      {node.name}
                    </div>
                    <div style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-text-secondary)',
                      marginTop: '2px',
                    }}>
                      {node.description ? (
                        node.description
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                          <span style={labelStyle}>IP</span>
                          <span style={chipStyle}>{node.ipaddr ?? '-'}</span>
                          <span style={labelStyle}>MAC</span>
                          <span style={chipStyle}>{node.mac ?? '-'}</span>
                        </div>
                      )}
                    </div>
                    {node.owner && !node.description && (
                      <div style={{
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--color-text-tertiary)',
                        marginTop: '2px',
                      }}>
                        Klient: {node.owner}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Tickets */}
          {results.tickets.length > 0 && (
            <div>
              <div style={{
                padding: 'var(--spacing-2) var(--spacing-4)',
                backgroundColor: 'var(--color-background-secondary)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-2)',
              }}>
                <FaTicketAlt /> Zgłoszenia ({results.tickets.length})
              </div>
              {results.tickets.map((ticket) => {
                currentIndex++;
                const itemIndex = currentIndex;
                const statusLabels: Record<number, string> = {
                  0: 'Nowe',
                  1: 'Otwarte',
                  2: 'Rozwiązane',
                  3: 'Martwe',
                };
                return (
                  <div
                    key={`ticket-${ticket.id}`}
                    onClick={() => navigateToResult('ticket', ticket.id)}
                    style={{
                      padding: 'var(--spacing-3) var(--spacing-4)',
                      cursor: 'pointer',
                      backgroundColor: selectedIndex === itemIndex
                        ? 'var(--color-primary-light)'
                        : 'transparent',
                      borderBottom: '1px solid var(--color-border-light)',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={() => setSelectedIndex(itemIndex)}
                  >
                    <div style={{
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-text-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--spacing-2)',
                    }}>
                      <span style={{ color: 'var(--color-text-secondary)' }}>#{ticket.id}</span>
                      {ticket.subject}
                    </div>
                    <div style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-text-secondary)',
                      marginTop: '2px',
                    }}>
                      {ticket.queue} • {statusLabels[ticket.status] || 'Nieznany'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Keyboard hint */}
          {hasResults && (
            <div style={{
              padding: 'var(--spacing-2) var(--spacing-4)',
              backgroundColor: 'var(--color-background-secondary)',
              fontSize: 'var(--font-size-xs)',
              color: 'var(--color-text-tertiary)',
              display: 'flex',
              justifyContent: 'center',
              gap: 'var(--spacing-4)',
            }}>
              <span>↑↓ Nawiguj</span>
              <span>↵ Wybierz</span>
              <span>Esc Zamknij</span>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default GlobalSearch;
