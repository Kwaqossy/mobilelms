# 🏗️ Architektura Systemu

## 📐 Przegląd Architektury

System składa się z trzech głównych warstw:

```
┌─────────────────────────────────────────┐
│         Frontend (React PWA)            │
│  /var/www/html/lms/webapp/lms-frontend  │
│  - React 18 + TypeScript                │
│  - Vite + VitePWA                       │
│  - Service Worker (offline)             │
└──────────────┬──────────────────────────┘
               │ HTTP/REST (JWT)
               │
┌──────────────▼──────────────────────────┐
│      Backend API (PHP)                  │
│  /var/www/html/lms/lms/api/index.php    │
│  - JWT Authentication                   │
│  - RESTful endpoints                    │
│  - Business logic routing               │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      LMS Core (PHP)                     │
│  /var/www/html/lms/lms/lib/             │
│  - LMSCustomerManager                   │
│  - LMSNodeManager                       │
│  - LMSHelpdeskManager                   │
│  - Database abstraction                 │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      MySQL Database                     │
│  - customers, nodes, tickets, etc.      │
└─────────────────────────────────────────┘
```

---

## 🔄 Przepływ Żądania

### 1. Logowanie

```
User → Frontend (Login.tsx)
  → POST /api/login {username, password}
  → Backend (handle_login)
  → Auth::Authenticate()
  → JWT::encode()
  → Frontend (zapisuje token w localStorage)
```

### 2. Pobieranie danych (np. lista klientów)

```
User → Frontend (Dashboard.tsx)
  → GET /api/clients (Header: Authorization: Bearer <token>)
  → Backend (middleware JWT verify)
  → handle_get_clients()
  → LMSCustomerManager::GetCustomerList()
  → SQL query → MySQL
  → JSON response → Frontend
```

### 3. Dodawanie klienta

```
User → Frontend (ClientAddWizard.tsx)
  → POST /api/clients {name, address, contact, node}
  → Backend (handle_create_client)
  → LMSCustomerManager::CustomerAdd()
  → Transaction: INSERT customer → INSERT address → INSERT contact → INSERT node
  → JSON response {id, success}
```

---

## 🎯 Wzorce Projektowe

### Backend (PHP)

#### 1. **Router Pattern**
```php
// lms/api/index.php
$route = parse_route($_SERVER['REQUEST_URI']);
switch ($route) {
    case '/login': handle_login(); break;
    case '/clients': handle_get_clients(); break;
    // ...
}
```

#### 2. **Manager Pattern**
```php
// Używamy istniejących managerów LMS
$customerManager = new LMSCustomerManager($DB, $auth, $SYSLOG);
$customerManager->CustomerAdd($data);
```

#### 3. **Middleware Pattern**
```php
// JWT Authentication middleware
if ($route !== '/login') {
    $token = extract_token();
    verify_jwt($token);
    // Kontynuuj do handlera
}
```

### Frontend (React)

#### 1. **Component Composition**
```tsx
// Layout
<AppShell>
  <BottomNav />
  <Routes>
    <Route path="/" element={<Dashboard />} />
  </Routes>
</AppShell>
```

#### 2. **Service Layer**
```tsx
// services/api.ts - centralizacja wywołań API
export const api = {
  getClients: async () => { /* ... */ },
  createClient: async (data) => { /* ... */ }
};
```

#### 3. **Custom Hooks** (do rozbudowy)
```tsx
// hooks/useApi.ts (przyszłość)
const { data, loading, error } = useApi('/clients');
```

---

## 🗄️ Struktura Bazy Danych

### Kluczowe Tabele

```sql
customers          -- Klienci
├── id
├── name, lastname
├── status
└── deleted

customer_addresses -- Relacja klient-adres
├── customer_id
└── address_id

addresses          -- Adresy
├── id
├── street_name, house, flat
├── zip, city_name
└── longitude, latitude (GPS)

nodes              -- Węzły sieciowe
├── id
├── customer_id
├── name, ip, mac
└── longitude, latitude

rt_tickets         -- Zgłoszenia (Request Tracker)
├── id
├── queue_id
├── status, priority
└── owner_id
```

**UWAGA:** Nie modyfikujemy bezpośrednio tabel! Używamy managerów LMS, które obsługują:
- Walidację
- Transakcje
- Logowanie (SYSLOG)
- Uprawnienia

---

## 🔐 Autoryzacja i Bezpieczeństwo

### JWT Token Structure

```json
{
  "iat": 1234567890,
  "exp": 1234571490,
  "sub": "1",
  "data": {
    "username": "kwaq",
    "login": "kwaq"
  }
}
```

### Flow Autoryzacji

1. **Login:** `POST /api/login` → zwraca `{token: "..."}`
2. **Request:** `Authorization: Bearer <token>`
3. **Verify:** Backend dekoduje JWT, sprawdza `exp`, ustawia `AUTH_USER_ID`
4. **Manager:** LMS managers automatycznie sprawdzają uprawnienia

### Bezpieczeństwo

- ✅ **HTTPS** - Wymagane w produkcji
- ✅ **JWT expiration** - 1 godzina
- ✅ **Prepared statements** - Wszystkie zapytania SQL
- ✅ **Input validation** - Po stronie backendu
- ✅ **XSS protection** - React escapuje automatycznie

---

## 📦 Zależności

### Backend (Composer)

```json
{
  "require": {
    "firebase/php-jwt": "^6.0"
  }
}
```

### Frontend (npm)

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-router-dom": "^6.8.0",
    "vite-plugin-pwa": "^1.1.0",
    "leaflet": "^1.9.4",
    "html5-qrcode": "^2.3.8"
  }
}
```

---

## 🌐 Konfiguracja Apache

### Routing

```apache
# /etc/apache2/sites-available/000-default.conf

# Frontend (SPA)
Alias /app/ "/var/www/html/lms/webapp/lms-frontend/dist/"
<Directory "/var/www/html/lms/webapp/lms-frontend/dist/">
    RewriteEngine On
    RewriteBase /app/
    RewriteRule ^index\.html$ - [L]
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule . /app/index.html [L]
</Directory>

# Backend API
Alias /api "/var/www/html/lms/lms/api/index.php"
<Directory "/var/www/html/lms/lms/api/">
    RewriteEngine On
    RewriteCond %{HTTP:Authorization} .
    RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
</Directory>
```

---

## 🔄 Service Worker (PWA)

### Strategia Cache

**Obecna:** Network-first (pobiera z sieci, fallback do cache)

**Do rozbudowy:**
- Cache-first dla statycznych assetów
- Network-first dla API calls
- Background sync dla offline actions

### Manifest

```json
{
  "name": "LMS Mobile",
  "short_name": "LMS",
  "start_url": "/app/",
  "display": "standalone",
  "theme_color": "#2196f3",
  "background_color": "#ffffff"
}
```

---

## 🧪 Testowanie

### Backend

```bash
# Test logowania
# Backend API jest na: https://lms.kobas.pl/api
curl -X POST https://lms.kobas.pl/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"kwaq","password":"..."}'

# Test z tokenem
curl -H "Authorization: Bearer <token>" \
  https://lms.kobas.pl/api/clients
```

### Frontend

```bash
# Development
npm run dev

# Build
npm run build

# Preview production build
npm run preview
```

---

## 📊 Monitoring i Logi

### Backend Logs

- **PHP errors:** `/var/log/apache2/error.log`
- **LMS SYSLOG:** Baza danych `syslogs` (przez `LMSHelpdeskManager`)

### Frontend Logs

- **Console:** DevTools → Console
- **Network:** DevTools → Network (sprawdź statusy HTTP)

---

## 🚀 Skalowalność

### Obecne ograniczenia

- **Backend:** Single-threaded PHP (Apache mod_php)
- **Database:** Single MySQL instance
- **Frontend:** Static files (CDN-ready)

### Możliwe optymalizacje

1. **PHP-FPM** zamiast mod_php
2. **Redis** dla cache JWT tokens
3. **CDN** dla frontend assets
4. **Database replication** (read replicas)

---

**Ostatnia aktualizacja:** 2025-01-27

