import { useEffect, useRef } from 'react';
import { api } from '../services/api';

const TOKEN_EXPIRY_BUFFER = 5 * 60 * 1000; // 5 minut przed wygaśnięciem
const TOKEN_EXPIRY_TIME = 3600 * 1000; // 1 godzina (3600 sekund)

/**
 * Hook do automatycznego odświeżania tokenu JWT przed wygaśnięciem
 * Token jest ważny przez 1 godzinę, więc odświeżamy go po 55 minutach
 */
export const useTokenRefresh = () => {
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokenTimestampRef = useRef<number | null>(null);

  useEffect(() => {
    const checkAndRefreshToken = async () => {
      const token = localStorage.getItem('jwt_token');
      const tokenTimestamp = tokenTimestampRef.current;

      if (!token) {
        // Brak tokenu - nie ma co odświeżać
        return;
      }

      // Sprawdź czy token istnieje i czy jest stary
      if (tokenTimestamp) {
        const now = Date.now();
        const tokenAge = now - tokenTimestamp;
        const timeUntilExpiry = TOKEN_EXPIRY_TIME - tokenAge;

        // Jeśli token wygasa za mniej niż 5 minut, spróbuj odświeżyć
        if (timeUntilExpiry < TOKEN_EXPIRY_BUFFER && timeUntilExpiry > 0) {
          try {
            // Pobierz dane użytkownika z localStorage (zapisywane przy logowaniu)
            const userCredentials = localStorage.getItem('user_credentials');
            if (userCredentials) {
              const { username, password } = JSON.parse(userCredentials);
              
              // Logowanie ponowne (w rzeczywistości backend powinien mieć endpoint /refresh)
              // Na razie używamy login jako workaround
              const response = await api.login({ username, password });
              
              if (response.token) {
                localStorage.setItem('jwt_token', response.token);
                tokenTimestampRef.current = Date.now();
                console.log('Token refreshed successfully');
              }
            }
          } catch (error) {
            console.error('Failed to refresh token:', error);
            // Jeśli odświeżenie nie powiodło się, usuń token i przekieruj do logowania
            localStorage.removeItem('jwt_token');
            localStorage.removeItem('user_credentials');
            window.location.href = '/login';
          }
        }
      } else {
        // Pierwsze uruchomienie - zapisz timestamp
        tokenTimestampRef.current = Date.now();
      }
    };

    // Sprawdzaj co minutę
    const interval = setInterval(checkAndRefreshToken, 60 * 1000);
    
    // Sprawdź od razu
    checkAndRefreshToken();

    // Cleanup
    return () => {
      clearInterval(interval);
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  // Funkcja do ręcznego odświeżenia tokenu
  const refreshToken = async () => {
    const userCredentials = localStorage.getItem('user_credentials');
    if (!userCredentials) {
      throw new Error('No user credentials found');
    }

    const { username, password } = JSON.parse(userCredentials);
    const response = await api.login({ username, password });
    
    if (response.token) {
      localStorage.setItem('jwt_token', response.token);
      tokenTimestampRef.current = Date.now();
      return response.token;
    }
    
    throw new Error('Failed to refresh token');
  };

  return { refreshToken };
};




