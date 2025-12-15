# 🐛 Troubleshooting - Rozwiązywanie Problemów

## Biała strona + błąd "expected expression, got '<'"

### Problem

Biała strona w przeglądarce i błąd w konsoli:
```
SyntaxError: expected expression, got '<'
```

### Przyczyna

Błąd oznacza, że przeglądarka próbuje załadować plik JavaScript, ale zamiast tego dostaje HTML (prawdopodobnie stronę błędu 404 lub redirect).

**Możliwe przyczyny:**
1. **Stary cache Service Workera** - próbuje załadować stare pliki z `/app/` ścieżkami
2. **Stary cache przeglądarki** - ma zapisany stary `index.html` z `/app/` ścieżkami
3. **Nieprawidłowy build** - pliki nie zostały przebudowane po zmianie `base` w `vite.config.ts`

### Rozwiązanie

#### Krok 1: Wyczyść cache przeglądarki

**Chrome/Edge:**
1. Otwórz DevTools (F12)
2. Kliknij prawym przyciskiem na ikonę odświeżania
3. Wybierz "Wyczyść cache i twarde odświeżenie" (Clear cache and hard reload)

**Firefox:**
1. Otwórz DevTools (F12)
2. Kliknij prawym przyciskiem na ikonę odświeżania
3. Wybierz "Pusty cache i twarde odświeżenie"

**Mobile (Android Chrome):**
1. Otwórz DevTools (chrome://inspect)
2. W DevTools: Application → Clear storage → Clear site data

#### Krok 2: Wyłącz/zaktualizuj Service Worker

**W DevTools:**
1. Otwórz **Application** → **Service Workers**
2. Kliknij **Unregister** dla starego Service Workera
3. Odśwież stronę (Ctrl+F5)

**Lub programowo:**
```javascript
// W konsoli przeglądarki
navigator.serviceWorker.getRegistrations().then(registrations => {
  registrations.forEach(registration => registration.unregister());
  location.reload();
});
```

#### Krok 3: Sprawdź czy build jest aktualny

```bash
# Sprawdź datę modyfikacji plików
ls -la /var/www/html/lms/webapp/lms-frontend/dist/

# Sprawdź czy index.html ma poprawne ścieżki (bez /app/)
cat /var/www/html/lms/webapp/lms-frontend/dist/index.html | grep -E "(href|src)="

# Powinno być:
# href="/vite.svg" (NIE /app/vite.svg)
# src="/assets/..." (NIE /app/assets/...)
```

#### Krok 4: Przebuduj frontend (jeśli potrzebne)

```bash
cd /var/www/html/lms/webapp/lms-frontend
npm run build

# Sprawdź czy build się powiódł
ls -la dist/
```

#### Krok 5: Sprawdź konfigurację Apache

```bash
# Sprawdź czy mobilelms.kobas.pl jest włączone
sudo a2ensite mobilelms.kobas.pl-ssl.conf
sudo systemctl reload apache2

# Sprawdź logi
sudo tail -f /var/log/apache2/mobilelms.kobas.pl-error.log
```

#### Krok 6: Sprawdź czy pliki są dostępne

```bash
# Test index.html
curl -I https://mobilelms.kobas.pl/

# Test JS
curl -I https://mobilelms.kobas.pl/assets/index-*.js

# Test CSS
curl -I https://mobilelms.kobas.pl/assets/index-*.css
```

Wszystkie powinny zwracać `200 OK`.

---

## CORS Error

### Problem

```
Access to fetch at 'https://lms.kobas.pl/api/login' from origin 'https://mobilelms.kobas.pl' has been blocked by CORS policy
```

### Rozwiązanie

1. **Sprawdź nagłówki CORS w backendzie:**
   ```bash
   curl -H "Origin: https://mobilelms.kobas.pl" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     https://lms.kobas.pl/api/login \
     -v
   ```

2. **Sprawdź czy CORS jest w `lms/api/index.php`:**
   ```php
   header('Access-Control-Allow-Origin: https://mobilelms.kobas.pl');
   ```

3. **Restart Apache:**
   ```bash
   sudo systemctl restart apache2
   ```

---

## API zwraca 404

### Problem

Requesty do API zwracają 404 Not Found.

### Rozwiązanie

1. **Sprawdź czy request idzie do właściwej domeny:**
   - ✅ `https://lms.kobas.pl/api/login`
   - ❌ `https://mobilelms.kobas.pl/api/login` (NIE!)

2. **Sprawdź konfigurację Apache dla `lms.kobas.pl`:**
   ```bash
   cat /etc/apache2/sites-available/lms.kobas.pl-ssl.conf
   ```

3. **Sprawdź routing w `lms/api/index.php`:**
   ```bash
   # Powinien być routing dla /api/*
   ```

---

## Frontend nie ładuje się (404)

### Problem

`https://mobilelms.kobas.pl` zwraca 404.

### Rozwiązanie

1. **Sprawdź czy pliki są zbudowane:**
   ```bash
   ls -la /var/www/html/lms/webapp/lms-frontend/dist/
   ```

2. **Sprawdź konfigurację Apache:**
   ```bash
   cat /etc/apache2/sites-available/mobilelms.kobas.pl-ssl.conf
   ```

3. **Sprawdź czy domena jest włączona:**
   ```bash
   sudo a2ensite mobilelms.kobas.pl-ssl.conf
   sudo systemctl reload apache2
   ```

4. **Sprawdź logi:**
   ```bash
   sudo tail -f /var/log/apache2/mobilelms.kobas.pl-error.log
   ```

---

## Service Worker nie działa

### Problem

PWA nie działa offline lub nie instaluje się.

### Rozwiązanie

1. **Sprawdź czy Service Worker jest zarejestrowany:**
   - DevTools → Application → Service Workers

2. **Sprawdź manifest:**
   ```bash
   curl https://mobilelms.kobas.pl/manifest.webmanifest
   ```

3. **Sprawdź czy HTTPS działa:**
   - Service Worker wymaga HTTPS (lub localhost)

4. **Sprawdź `vite.config.ts`:**
   ```typescript
   base: '/',  // NIE '/app/'
   ```

---

## Token expiration - 401 Unauthorized

### Problem

Po zalogowaniu, po chwili wszystkie requesty zwracają 401.

### Rozwiązanie

1. **Token wygasa po 1 godzinie** - to normalne
2. **Dodaj auto-refresh token** (zobacz TODO.md)
3. **Lub przekieruj do logowania:**
   ```typescript
   // W api.ts
   if (res.status === 401) {
     localStorage.removeItem('jwt_token');
     window.location.href = '/login';
   }
   ```

---

## System Logowania API

### Lokalizacja logów

Logi API są zapisywane w:
- **Główny plik:** `/var/log/apache2/php_errors.log`
- **Backup:** `/tmp/lms_api_errors.log` (jeśli główny plik nie jest zapisywalny)

### Funkcja `api_log()`

API używa funkcji `api_log()` zamiast standardowego `error_log()`. Funkcja zapisuje logi na trzy sposoby:
1. Przez standardowy `error_log()` PHP
2. Bezpośrednio do pliku `/var/log/apache2/php_errors.log`
3. Do `/tmp/lms_api_errors.log` jako backup (jeśli główny plik nie działa)

### Użycie w kodzie

```php
// Podstawowe użycie
api_log('Wiadomość logowania');

// Z kontekstem (dodatkowe informacje)
api_log('JWT Middleware - Token found', [
    'token_preview' => substr($token, 0, 20) . '...',
    'user_id' => $user_id
]);
```

### Format logów

Każdy wpis w logu ma format:
```
[YYYY-MM-DD HH:MM:SS] Wiadomość | Context: {"klucz":"wartość"}
```

Przykład:
```
[2025-12-15 22:58:54] JWT Middleware - Token found | Context: {"token_preview":"eyJ0eXAiOiJKV1QiLCJh...","user_id":"1"}
```

### Przeglądanie logów

#### Ostatnie wpisy
```bash
tail -50 /var/log/apache2/php_errors.log
```

#### Monitorowanie w czasie rzeczywistym
```bash
tail -f /var/log/apache2/php_errors.log
```

#### Filtrowanie po słowie kluczowym
```bash
# Wszystkie logi związane z JWT
grep "JWT" /var/log/apache2/php_errors.log

# Wszystkie logi logowania
grep "Login" /var/www/html/lms/lms/api/index.php

# Ostatnie 20 linii z błędami
grep -i "error" /var/log/apache2/php_errors.log | tail -20
```

#### Sprawdzanie backup logów
```bash
# Jeśli główny plik nie działa, sprawdź backup
tail -50 /tmp/lms_api_errors.log
```

### Co jest logowane

#### Każdy request
- Start requesta (URI, Method)
- Routing (jakie endpoint został wywołany)

#### JWT Middleware
- Start middleware
- Sprawdzanie nagłówków Authorization
- Znalezienie tokena (lub jego brak)
- Próba dekodowania tokena
- Sukces/niepowodzenie autoryzacji
- Błędy dekodowania JWT (z szczegółami)

#### Logowanie użytkownika (`handle_login()`)
- Wywołanie funkcji
- Długość otrzymanych danych
- Błędy parsowania JSON
- Sukces logowania (user_id, username, token preview)
- Niepowodzenie logowania (przyczyna)
- Wyjątki i błędy

#### Inne
- Ostrzeżenia o konfiguracji (np. domyślny JWT secret key)
- Fatal errors
- Błędy bazy danych

### Rozwiązywanie problemów z logami

#### Problem: Logi nie są zapisywane

**Sprawdź uprawnienia:**
```bash
# Sprawdź uprawnienia pliku
ls -la /var/log/apache2/php_errors.log

# Napraw uprawnienia (jeśli potrzebne)
sudo chmod 666 /var/log/apache2/php_errors.log
sudo chown www-data:www-data /var/log/apache2/php_errors.log

# Sprawdź uprawnienia katalogu
ls -ld /var/log/apache2/
sudo chmod 755 /var/log/apache2/
```

**Sprawdź czy www-data może zapisywać:**
```bash
sudo -u www-data touch /var/log/apache2/php_errors.log
sudo -u www-data echo "TEST" >> /var/log/apache2/php_errors.log
```

**Sprawdź backup logi:**
```bash
tail -50 /tmp/lms_api_errors.log
```

#### Problem: Logi są puste mimo że API działa

1. **Sprawdź czy funkcja `api_log()` jest wywoływana:**
   ```bash
   # Sprawdź czy są jakieś wpisy
   wc -l /var/log/apache2/php_errors.log
   ```

2. **Przetestuj logowanie ręcznie:**
   ```bash
   curl -s "https://lms.kobas.pl/api/test?debug=1" > /dev/null
   tail -10 /var/log/apache2/php_errors.log
   ```

3. **Sprawdź czy Apache używa właściwego użytkownika:**
   ```bash
   ps aux | grep apache | head -3
   # Powinno pokazać www-data
   ```

### Najczęstsze zapytania do logów

#### Sprawdzenie czy token jest odbierany
```bash
grep "JWT Middleware - Token found" /var/log/apache2/php_errors.log | tail -10
```

#### Sprawdzenie błędów autoryzacji
```bash
grep "JWT decode error" /var/log/apache2/php_errors.log | tail -10
```

#### Sprawdzenie logowań (sukces)
```bash
grep "Login successful" /var/log/apache2/php_errors.log | tail -10
```

#### Sprawdzenie logowań (błędy)
```bash
grep "Login failed\|Login error" /var/log/apache2/php_errors.log | tail -10
```

#### Sprawdzenie wszystkich requestów w ostatniej godzinie
```bash
grep "$(date '+%Y-%m-%d %H')" /var/log/apache2/php_errors.log
```

### Rotacja logów

Logi mogą rosnąć w czasie. Rozważ skonfigurowanie rotacji:

```bash
# Sprawdź rozmiar pliku
du -h /var/log/apache2/php_errors.log

# Jeśli jest duży, możesz go wyczyścić (OSTROŻNIE!)
# Najpierw zrób backup:
cp /var/log/apache2/php_errors.log /var/log/apache2/php_errors.log.backup
# Potem wyczyść:
> /var/log/apache2/php_errors.log
```

Lub skonfiguruj logrotate (zaawansowane).

---

## NetworkError przy logowaniu

### Problem

Błąd "NetworkError when attempting to fetch resource" przy próbie logowania.

### Rozwiązanie

#### 1. Naprawiono obsługę OPTIONS (CORS preflight)
- Przeniesiono obsługę OPTIONS na sam początek pliku `lms/api/index.php`
- Teraz OPTIONS request zwraca 200 OK z odpowiednimi nagłówkami CORS

#### 2. Ulepszona obsługa błędów w frontendzie
- Dodano `credentials: 'include'` do wszystkich requestów fetch
- Lepsze logowanie błędów sieciowych
- Informacyjne komunikaty błędów dla użytkownika

#### 3. Sprawdzenie konfiguracji

**Backend (lms.kobas.pl):**
```bash
# Test OPTIONS (preflight)
curl -v -X OPTIONS https://lms.kobas.pl/api/login \
  -H "Origin: https://mobilelms.kobas.pl" \
  -H "Access-Control-Request-Method: POST"

# Powinien zwrócić:
# HTTP/1.1 200 OK
# Access-Control-Allow-Origin: https://mobilelms.kobas.pl
```

**Frontend (mobilelms.kobas.pl):**
- Sprawdź w DevTools → Network czy requesty idą do `https://lms.kobas.pl/api/login`
- Sprawdź czy nie ma błędów CORS w konsoli

#### 4. Możliwe przyczyny NetworkError

1. **Brak połączenia internetowego**
   - Sprawdź czy przeglądarka ma dostęp do internetu
   - Sprawdź czy `https://lms.kobas.pl` jest dostępny

2. **Błędny URL API**
   - Sprawdź `VITE_API_URL` w `.env` lub używa domyślnego `https://lms.kobas.pl/api`
   - Sprawdź w DevTools → Network jaki URL jest używany

3. **Problem z certyfikatem SSL**
   - Sprawdź czy certyfikat dla `lms.kobas.pl` jest ważny
   - Sprawdź czy przeglądarka nie blokuje połączenia

4. **Problem z routingiem Apache**
   - Sprawdź czy `/api/*` jest poprawnie przekierowane do `/var/www/html/lms/lms/api/index.php`
   - Sprawdź logi Apache: `tail -f /var/log/apache2/error.log`

5. **Problem z CORS**
   - Sprawdź czy Origin w requestach to `https://mobilelms.kobas.pl`
   - Sprawdź czy backend zwraca odpowiednie nagłówki CORS

#### 5. Debugowanie

**W przeglądarce (DevTools):**
1. Otwórz DevTools (F12)
2. Przejdź do zakładki Network
3. Spróbuj się zalogować
4. Sprawdź request do `/api/login`:
   - Status code
   - Headers (szczególnie CORS headers)
   - Response body
   - Console errors

**W konsoli przeglądarki:**
```javascript
// Test bezpośrednio w konsoli
fetch('https://lms.kobas.pl/api/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'test', password: 'test' })
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
```

#### 6. Sprawdzenie logów

```bash
# Logi Apache
tail -f /var/log/apache2/error.log

# Logi PHP (jeśli włączone)
tail -f /var/log/php*.log

# Sprawdź czy API jest dostępne
curl -v https://lms.kobas.pl/api/login
```

**Status po naprawie:**
- ✅ OPTIONS request zwraca 200 OK
- ✅ CORS headers są poprawnie ustawione
- ✅ Frontend ma lepszą obsługę błędów

---

## Checklist Debugowania

Gdy masz problem:

- [ ] **Wyczyść cache przeglądarki** (Ctrl+Shift+Delete)
- [ ] **Wyłącz Service Worker** (DevTools → Application → Service Workers → Unregister)
- [ ] **Sprawdź logi API** (`tail -f /var/log/apache2/php_errors.log`)
- [ ] **Sprawdź logi Apache** (`tail -f /var/log/apache2/*-error.log`)
- [ ] **Sprawdź Network tab** w DevTools (czy requesty idą do właściwych URL)
- [ ] **Sprawdź Console** w DevTools (czy są błędy JavaScript)
- [ ] **Sprawdź czy build jest aktualny** (`ls -la dist/`)
- [ ] **Sprawdź konfigurację** (`vite.config.ts`, `api.ts`)
- [ ] **Restart Apache** (`sudo systemctl restart apache2`)

---

**Ostatnia aktualizacja:** 2025-12-15




