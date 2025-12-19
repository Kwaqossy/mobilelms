import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import { Input } from '../ui';

interface SearchBarProps {
  onSearch?: (query: string) => void;
  placeholder?: string;
}

const SearchBar: React.FC<SearchBarProps> = ({ 
  onSearch, 
  placeholder = 'Szukaj klientów, węzłów, zgłoszeń...' 
}) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      if (onSearch) {
        onSearch(query);
      } else {
        // Domyślne zachowanie - przekieruj do odpowiedniej sekcji
        // Można rozbudować o inteligentne wykrywanie typu wyszukiwania
        navigate(`/clients?search=${encodeURIComponent(query)}`);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: 'var(--spacing-4)' }}>
      <div style={{ position: 'relative' }}>
        <Input
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            paddingLeft: 'calc(var(--spacing-4) + 24px + var(--spacing-2))',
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
            pointerEvents: 'none'
          }}
        >
          <FaSearch />
        </div>
      </div>
    </form>
  );
};

export default SearchBar;




