# 🚀 Wdrożenie (Deployment)

## 📋 Wymagania Systemowe

### Serwer

- **OS:** Debian 11+ / Ubuntu 20.04+
- **PHP:** 7.4+ (z rozszerzeniami: `json`, `pdo_mysql`, `mbstring`)
- **MySQL:** 5.7+ / MariaDB 10.3+
- **Apache:** 2.4+ (z mod_rewrite)
- **Node.js:** 18+ (tylko do buildowania frontendu)
- **Composer:** 2.0+ (dla zależności PHP)

### Klient (Development)

- **Node.js:** 18+
- **npm/yarn:** Najnowsza wersja

---

## 🔧 Instalacja

### 1. Backend (PHP)

#### Krok 1: Sprawdź instalację LMS

```bash
# Sprawdź czy LMS jest zainstalowany
ls -la /var/www/html/lms/lms/

# Sprawdź konfigurację
cat /etc/lms/lms.ini
```

**Domena:** Backend API działa na `https://lms.kobas.pl/api`

#### Krok 2: Zainstaluj zależności PHP

```bash
cd /var/www/html/lms/lms
composer install
```

#### Krok 3: Sprawdź JWT secret key

```bash
# Edytuj lms/api/index.php
# Zmień $jwt_secret_key na bezpieczny, losowy ciąg znaków
# LUB przenieś do konfiguracji (zobacz TODO.md)
```

**⚠️ WAŻNE:** Zmień domyślny JWT secret key przed wdrożeniem na produkcję!

---

### 2. Frontend (React)

#### Krok 1: Zainstaluj zależności

```bash
cd /var/www/html/lms/webapp/lms-frontend
npm install
```

#### Krok 2: Zbuduj aplikację

```bash
npm run build
```

Pliki produkcyjne będą w katalogu `dist/`.

#### Krok 3: Sprawdź konfigurację Vite i API URL

```bash
# Sprawdź vite.config.ts
# Upewnij się, że base: '/' jest ustawione (dla mobilelms.kobas.pl)
cat webapp/lms-frontend/vite.config.ts | grep base

# Sprawdź API URL w services/api.ts
# Powinno być: const API_URL = '/api' (względna ścieżka)
# LUB: const API_URL = 'https://lms.kobas.pl/api' (bezwzględna)
cat webapp/lms-frontend/src/services/api.ts | grep API_URL
```

**Domena:** Frontend PWA działa na `https://mobilelms.kobas.pl`

---

### 3. Apache Configuration

#### Krok 1: Sprawdź konfigurację domen

```bash
# Frontend PWA (mobilelms.kobas.pl)
cat /etc/apache2/sites-available/mobilelms.kobas.pl-ssl.conf

# Backend API (lms.kobas.pl)
cat /etc/apache2/sites-available/lms.kobas.pl-ssl.conf
```

**Konfiguracja:**

**Frontend (`mobilelms.kobas.pl`):**
- DocumentRoot: `/var/www/html/lms/webapp/lms-frontend/dist`
- SPA routing: wszystkie requesty → `index.html`

**Backend (`lms.kobas.pl`):**
- DocumentRoot: `/var/www/html/lms/lms`
- API dostępne pod: `https://lms.kobas.pl/api`
- Routing API: `/api/*` → `/var/www/html/lms/lms/api/index.php`

#### Krok 2: Włącz mod_rewrite

```bash
sudo a2enmod rewrite
sudo systemctl restart apache2
```

#### Krok 3: Sprawdź uprawnienia

```bash
# Upewnij się, że Apache ma dostęp do plików
sudo chown -R www-data:www-data /var/www/html/lms/webapp/lms-frontend/dist
sudo chmod -R 755 /var/www/html/lms/webapp/lms-frontend/dist
```

---

## 🔄 Aktualizacja (Update)

### Frontend

```bash
cd /var/www/html/lms/webapp/lms-frontend

# Pobierz najnowsze zmiany (jeśli używasz git)
git pull

# Zainstaluj nowe zależności (jeśli są)
npm install

# Zbuduj nową wersję
npm run build

# Restart Apache (opcjonalnie, jeśli zmieniono konfigurację)
sudo systemctl restart apache2
```

### Backend

```bash
cd /var/www/html/lms/lms

# Pobierz najnowsze zmiany (jeśli używasz git)
git pull

# Zainstaluj nowe zależności PHP
composer install

# Restart Apache (aby załadować nowy kod PHP)
sudo systemctl restart apache2
```

---

## 🔐 Bezpieczeństwo

### 1. HTTPS

**Wymagane w produkcji!**

```bash
# Zainstaluj certyfikaty SSL (Let's Encrypt)
sudo apt install certbot python3-certbot-apache
sudo certbot --apache -d mobilelms.kobas.pl  # Frontend PWA
sudo certbot --apache -d lms.kobas.pl        # Backend API + LMS
```

### 2. JWT Secret Key

**⚠️ KRYTYCZNE:** Zmień domyślny JWT secret key!

```php
// lms/api/index.php
// ❌ NIE UŻYWAJ TEGO W PRODUKCJI:
$jwt_secret_key = 'TWOJ_BARDZO_SEKRETNY_KLUCZ_JWT';

// ✅ DOBRE: Przenieś do konfiguracji
$jwt_secret_key = ConfigHelper::getConfig('api.jwt_secret') 
    ?: getenv('JWT_SECRET') 
    ?: 'LOSOWY_KLUCZ_64_ZNAKI';
```

**Generowanie bezpiecznego klucza:**
```bash
openssl rand -hex 32
```

### 3. Uprawnienia plików

```bash
# API - tylko do odczytu dla www-data
sudo chmod 644 /var/www/html/lms/lms/api/index.php

# Frontend - tylko do odczytu
sudo chmod -R 755 /var/www/html/lms/webapp/lms-frontend/dist
```

### 4. Firewall

```bash
# Zezwól tylko na HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

---

## 🧪 Testowanie po wdrożeniu

### 1. Test logowania

```bash
curl -X POST https://lms.kobas.pl/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"kwaq","password":"haslo"}'
```

Powinien zwrócić token JWT.

### 2. Test API z tokenem

```bash
TOKEN="<token_z_poprzedniego_kroku>"

curl -H "Authorization: Bearer $TOKEN" \
  https://lms.kobas.pl/api/clients
```

Powinien zwrócić listę klientów.

### 3. Test frontendu

1. Otwórz `https://mobilelms.kobas.pl` w przeglądarce
2. Sprawdź czy aplikacja się ładuje
3. Zaloguj się
4. Sprawdź czy lista klientów się ładuje
5. Sprawdź w DevTools → Network czy requesty idą do `https://lms.kobas.pl/api`

### 4. Test PWA

1. Otwórz aplikację w Chrome na telefonie
2. Menu → "Dodaj do ekranu głównego"
3. Sprawdź czy aplikacja działa w trybie standalone

---

## 📊 Monitoring

### Logi Apache

```bash
# Błędy
sudo tail -f /var/log/apache2/error.log

# Access log
sudo tail -f /var/log/apache2/access.log
```

### Logi PHP / API

**Lokalizacja:** `/var/log/apache2/php_errors.log`

```bash
# Ostatnie wpisy
tail -50 /var/log/apache2/php_errors.log

# Monitorowanie w czasie rzeczywistym
tail -f /var/log/apache2/php_errors.log

# Filtrowanie po słowie kluczowym
grep "JWT" /var/log/apache2/php_errors.log
grep "Login" /var/log/apache2/php_errors.log
```

**Backup logi:** Jeśli główny plik nie działa, sprawdź `/tmp/lms_api_errors.log`

**Format logów:**
```
[YYYY-MM-DD HH:MM:SS] Wiadomość | Context: {"klucz":"wartość"}
```

**Uwaga:** API używa funkcji `api_log()` która zapisuje zarówno przez standardowy `error_log()` jak i bezpośrednio do pliku. Zobacz [TROUBLESHOOTING.md](./TROUBLESHOOTING.md#system-logowania-api) dla szczegółów.

### Logi LMS SYSLOG

```sql
-- W bazie danych
SELECT * FROM syslogs 
WHERE date >= DATE_SUB(NOW(), INTERVAL 1 DAY)
ORDER BY date DESC;
```

---

## 🔄 Backup

### Baza danych

```bash
# Backup MySQL
mysqldump -u lms_user -p lms_database > backup_$(date +%Y%m%d).sql

# Automatyczny backup (cron)
# Dodaj do crontab:
0 2 * * * mysqldump -u lms_user -p lms_database > /backups/lms_$(date +\%Y\%m\%d).sql
```

### Pliki aplikacji

```bash
# Backup kodu
tar -czf lms_backup_$(date +%Y%m%d).tar.gz \
  /var/www/html/lms/webapp/lms-frontend/dist \
  /var/www/html/lms/lms/api
```

---

## 🐛 Troubleshooting

### Problem: 404 dla `/api/login`

**Rozwiązanie:**
```bash
# Sprawdź czy request idzie do właściwej domeny
# API jest na: https://lms.kobas.pl/api/login
# NIE na: https://mobilelms.kobas.pl/api/login

# Sprawdź konfigurację Apache dla lms.kobas.pl
sudo apache2ctl configtest
cat /etc/apache2/sites-available/lms.kobas.pl-ssl.conf

# Sprawdź czy mod_rewrite jest włączony
sudo a2enmod rewrite
sudo systemctl restart apache2
```

### Problem: 401 Unauthorized mimo poprawnego tokena

**Rozwiązanie:**
```bash
# Sprawdź czy Authorization header jest przekazywany
# Sprawdź .htaccess w lms/api/
cat /var/www/html/lms/lms/api/.htaccess

# Sprawdź logi Apache
sudo tail -f /var/log/apache2/error.log
```

### Problem: Frontend nie ładuje się (`mobilelms.kobas.pl` zwraca 404)

**Rozwiązanie:**
```bash
# Sprawdź czy pliki są zbudowane
ls -la /var/www/html/lms/webapp/lms-frontend/dist/

# Sprawdź uprawnienia
sudo chown -R www-data:www-data /var/www/html/lms/webapp/lms-frontend/dist
sudo chmod -R 755 /var/www/html/lms/webapp/lms-frontend/dist

# Sprawdź konfigurację Apache dla mobilelms.kobas.pl
sudo apache2ctl configtest
cat /etc/apache2/sites-available/mobilelms.kobas.pl-ssl.conf

# Sprawdź czy domena jest włączona
sudo a2ensite mobilelms.kobas.pl-ssl.conf
sudo systemctl restart apache2
```

### Problem: Service Worker nie działa (PWA)

**Rozwiązanie:**
```bash
# Sprawdź czy pliki są dostępne przez HTTPS
# Service Worker wymaga HTTPS (lub localhost)
# Frontend musi być na: https://mobilelms.kobas.pl

# Sprawdź manifest
cat /var/www/html/lms/webapp/lms-frontend/dist/manifest.webmanifest

# Sprawdź w DevTools → Application → Service Workers
# Sprawdź czy base URL w vite.config.ts jest '/'
```

---

## 📝 Checklist przed wdrożeniem na produkcję

- [ ] **HTTPS** skonfigurowany i działa
- [ ] **JWT secret key** zmieniony na bezpieczny
- [ ] **Frontend** zbudowany (`npm run build`)
- [ ] **Apache** skonfigurowany i restartowany
- [ ] **Uprawnienia** plików ustawione poprawnie
- [ ] **Firewall** skonfigurowany
- [ ] **Backup** bazy danych wykonany
- [ ] **Testy** endpointów API przeszły
- [ ] **Testy** frontendu w przeglądarce przeszły
- [ ] **PWA** działa (instalacja, offline)
- [ ] **Logi** są zapisywane i dostępne

---

## 🚀 CI/CD (Przyszłość)

### GitHub Actions (przykład)

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Build frontend
        run: |
          cd webapp/lms-frontend
          npm install
          npm run build
      - name: Deploy to server
        run: |
          # rsync lub scp do serwera
```

---

**Ostatnia aktualizacja:** 2025-01-27

