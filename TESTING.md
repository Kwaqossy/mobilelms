# Instrukcja testowania PWA dla techników LMS

## 1. Przygotowanie środowiska

### Backend (API PHP)
API jest dostępne pod ścieżką `/api` w głównym katalogu LMS.

### Frontend (React PWA)
Aplikacja znajduje się w `/var/www/html/lms/webapp/lms-frontend`

## 2. Testowanie w trybie deweloperskim

### Opcja A: Dev server (zalecane do testów)
```bash
cd /var/www/html/lms/webapp/lms-frontend
npm run dev
```

Aplikacja będzie dostępna pod adresem: `http://localhost:5173/app/`

**Uwaga**: W trybie dev musisz skonfigurować proxy lub zmienić URL API w `src/services/api.ts` na pełny adres serwera.

### Opcja B: Build produkcyjny
```bash
cd /var/www/html/lms/webapp/lms-frontend
npm run build
```

Zbudowane pliki znajdą się w `dist/`. Musisz je skopiować do odpowiedniego katalogu serwera webowego.

## 3. Konfiguracja serwera webowego

### Apache - przykładowa konfiguracja

Dodaj do konfiguracji Apache (np. `/etc/apache2/sites-available/lms.conf`):

```apache
<VirtualHost *:80>
    ServerName lms.org.pl
    
    # API endpoint
    Alias /api /var/www/html/lms/lms/api
    <Directory /var/www/html/lms/lms/api>
        Options -Indexes
        AllowOverride All
        Require all granted
    </Directory>
    
    # PWA Frontend
    Alias /app /var/www/html/lms/webapp/lms-frontend/dist
    <Directory /var/www/html/lms/webapp/lms-frontend/dist>
        Options -Indexes
        AllowOverride All
        Require all granted
        FallbackResource /app/index.html
    </Directory>
    
    # Główny LMS
    DocumentRoot /var/www/html/lms/lms
    <Directory /var/www/html/lms/lms>
        Options -Indexes
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>
```

### Nginx - przykładowa konfiguracja

```nginx
server {
    listen 80;
    server_name lms.org.pl;
    
    # API endpoint
    location /api {
        alias /var/www/html/lms/lms/api;
        try_files $uri $uri/ /api/index.php?$query_string;
        fastcgi_pass unix:/var/run/php/php-fpm.sock;
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $request_filename;
    }
    
    # PWA Frontend
    location /app {
        alias /var/www/html/lms/webapp/lms-frontend/dist;
        try_files $uri $uri/ /app/index.html;
    }
    
    # Główny LMS
    root /var/www/html/lms/lms;
    index index.php;
    
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }
    
    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php-fpm.sock;
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
    }
}
```

## 4. Testowanie funkcjonalności

### 4.1 Logowanie
1. Otwórz aplikację w przeglądarce: `http://twoj-serwer.pl/app/`
2. Zostaniesz przekierowany do `/login`
3. Wprowadź dane użytkownika LMS
4. Po zalogowaniu powinieneś zobaczyć token JWT w localStorage (DevTools → Application → Local Storage)

### 4.2 Moduł Klientów
1. Kliknij "Klienci" w dolnym menu
2. Sprawdź listę klientów
3. Kliknij "Dodaj" aby przetestować kreator dodawania klienta
4. Przetestuj geolokalizację (wymaga HTTPS lub localhost)
5. Kliknij na klienta aby zobaczyć szczegóły
6. Sprawdź przycisk "Nawiguj" (otwiera Google Maps)

### 4.3 Moduł Zgłoszeń
1. Kliknij "Zgłoszenia" w dolnym menu
2. Sprawdź listę zgłoszeń
3. Zmień filtr statusu
4. Kliknij na zgłoszenie aby zobaczyć szczegóły
5. Przetestuj zmianę statusu

### 4.4 Moduł Węzłów
1. Kliknij "Węzły" w dolnym menu
2. Sprawdź listę węzłów
3. Kliknij na węzeł aby zobaczyć szczegóły
4. Kliknij "Edytuj"
5. Przetestuj skaner kodów (przycisk "📷 Skanuj" przy polu MAC)
6. Przetestuj pobieranie współrzędnych GPS

### 4.5 Mapa
1. Kliknij "Mapa" w dolnym menu
2. Sprawdź czy węzły z współrzędnymi są widoczne na mapie
3. Kliknij na marker aby zobaczyć szczegóły

## 5. Testowanie PWA (Progressive Web App)

### 5.1 Instalacja na urządzeniu mobilnym
1. Otwórz aplikację w Chrome/Edge na telefonie
2. Menu → "Zainstaluj aplikację" / "Add to Home Screen"
3. Aplikacja powinna zainstalować się jako natywna

### 5.2 Testowanie offline (podstawowe)
- Service Worker jest automatycznie zarejestrowany przez vite-plugin-pwa
- Podstawowe zasoby są cache'owane
- Pełna funkcjonalność offline wymaga dodatkowej konfiguracji

## 6. Debugowanie

### Sprawdzanie logów API
```bash
tail -f /var/log/apache2/error.log
# lub
tail -f /var/log/nginx/error.log
```

### Sprawdzanie logów przeglądarki
- Otwórz DevTools (F12)
- Sprawdź zakładkę Console dla błędów JavaScript
- Sprawdź zakładkę Network dla błędów API

### Testowanie API bezpośrednio
```bash
# Test logowania
curl -X POST http://twoj-serwer.pl/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"haslo"}'

# Test pobierania klientów (wymaga tokenu)
curl http://twoj-serwer.pl/api/clients?token=TWÓJ_TOKEN_JWT
```

## 7. Typowe problemy

### Problem: "Unauthorized: Token not provided"
- Sprawdź czy token jest zapisany w localStorage
- Sprawdź czy nagłówek Authorization jest wysyłany (DevTools → Network)

### Problem: API zwraca 404
- Sprawdź konfigurację serwera webowego
- Sprawdź czy plik `/var/www/html/lms/lms/api/index.php` istnieje
- Sprawdź uprawnienia do plików

### Problem: Aplikacja nie ładuje się
- Sprawdź czy build się powiódł (`npm run build`)
- Sprawdź czy pliki w `dist/` są dostępne
- Sprawdź konsolę przeglądarki dla błędów

### Problem: Skaner nie działa
- Wymaga HTTPS (lub localhost)
- Wymaga dostępu do kamery
- Sprawdź uprawnienia przeglądarki

## 8. Testowanie na telefonie

### Opcja A: Przez sieć lokalną
1. Znajdź IP serwera: `hostname -I`
2. Na telefonie otwórz: `http://IP-SERWERA/app/`
3. **Uwaga**: HTTPS może być wymagane dla niektórych funkcji (geolokalizacja, kamera)

### Opcja B: Tunneling (ngrok, localtunnel)
```bash
# Przykład z ngrok
ngrok http 80
# Użyj wygenerowanego URL
```

## 9. Checklist testów

- [ ] Logowanie działa
- [ ] Lista klientów się ładuje
- [ ] Dodawanie klienta działa (wizard)
- [ ] Geolokalizacja działa
- [ ] Lista zgłoszeń się ładuje
- [ ] Zmiana statusu zgłoszenia działa
- [ ] Lista węzłów się ładuje
- [ ] Edycja węzła działa
- [ ] Skaner kodów działa
- [ ] Mapa wyświetla węzły
- [ ] PWA instaluje się na telefonie
- [ ] Bottom navigation działa
- [ ] Responsywność na różnych rozdzielczościach

