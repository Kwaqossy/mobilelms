import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Card, CardHeader, CardBody, Input, Button } from './ui';
import { FaSignInAlt } from 'react-icons/fa';

const Login: React.FC = () => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      console.log('Login attempt:', { username });
      const data = await api.login({ username, password });
      console.log('Login response:', { hasToken: !!data.token, data });

      if (data.token) {
        localStorage.setItem('jwt_token', data.token);
        console.log('Token saved to localStorage:', !!localStorage.getItem('jwt_token'));
        if (data.user) {
          localStorage.setItem('user_data', JSON.stringify(data.user));
          // Store credentials for token refresh (w praktyce powinien być endpoint /refresh)
          localStorage.setItem('user_credentials', JSON.stringify({ username, password }));
        }
        navigate('/'); // Redirect to dashboard
      } else {
        setError('Nieprawidłowa nazwa użytkownika lub hasło.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Wystąpił błąd podczas logowania. Spróbuj ponownie.';
      setError(errorMessage);
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ marginTop: 'var(--spacing-8)' }}>
      <div style={{ maxWidth: '400px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-6)' }}>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'bold', color: 'var(--color-primary)' }}>LMS Mobile</h1>
          <p style={{ color: 'var(--color-text-secondary)' }}>Zaloguj się do systemu</p>
        </div>

        <Card>
          <CardHeader>
            <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
              <FaSignInAlt /> Logowanie
            </h3>
          </CardHeader>
          <CardBody>
            {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.5rem' }}>
              <Input
                label="Nazwa użytkownika"
                id="usernameInput"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={loading}
                autoFocus
                placeholder="Wpisz login"
              />

              <Input
                label="Hasło"
                type="password"
                id="passwordInput"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                placeholder="Wpisz hasło"
              />

              <Button type="submit" variant="primary" block disabled={loading} style={{ marginTop: '0.5rem' }}>
                {loading ? 'Logowanie...' : 'Zaloguj się'}
              </Button>
            </form>
          </CardBody>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 'var(--spacing-4)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>
          &copy; 2024 LAN Management System
        </div>
      </div>
    </div>
  );
};

export default Login;
