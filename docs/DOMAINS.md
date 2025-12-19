# 🌐 Konfiguracja Domen

## 📋 Przegląd Domen

Projekt używa dwóch domen:

1. **`mobilelms.kobas.pl`** - Frontend PWA (React aplikacja)
2. **`lms.kobas.pl`** - Backend API + główny system LMS

---

## 🔧 Konfiguracja

### Frontend: `mobilelms.kobas.pl`

**Plik konfiguracyjny:** `/etc/apache2/sites-available/mobilelms.kobas.pl-ssl.conf`

```apache
<VirtualHost *:443>
    ServerName mobilelms.kobas.pl
    DocumentRoot /var/www/html/lms/webapp/lms-frontend/dist
    
    # SPA routing - wszystkie requesty → index.html
    <Directory /var/www/html/lms/webapp/lms-frontend/dist>
        RewriteEngine On
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule . /index.html [L]
    </Directory>
</VirtualHost>
```

**Uwaga:** Frontend NIE ma dostępu do `/api` - wszystkie requesty API idą do `lms.kobas.pl/api`.

---

### Backend: `lms.kobas.pl`

**Plik konfiguracyjny:** `/etc/apache2/sites-available/lms.kobas.pl-ssl.conf`

```apache
<VirtualHost *:443>
    ServerName lms.kobas.pl
    DocumentRoot /var/www/html/lms/lms
    
    # API dostępne pod: https://lms.kobas.pl/api
    # Routing: /api/* → /var/www/html/lms/lms/api/index.php
</VirtualHost>
```

---

## 🔄 Komunikacja Frontend ↔ Backend

### Problem CORS

Ponieważ frontend (`mobilelms.kobas.pl`) i backend (`lms.kobas.pl`) są na różnych domenach, może być potrzebna konfiguracja CORS.

**Rozwiązanie:** Backend musi zwracać odpowiednie nagłówki CORS.

**Dodaj do `lms/api/index.php`:**

```php
// CORS headers - pozwól na requesty z mobilelms.kobas.pl
header('Access-Control-Allow-Origin: https://mobilelms.kobas.pl');
header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}
```

---

## 🔧 Konfiguracja Frontend

### API URL

W pliku `webapp/lms-frontend/src/services/api.ts`:

```typescript
// Opcja 1: Bezwzględna ścieżka (zalecane)
const API_URL = 'https://lms.kobas.pl/api';

// Opcja 2: Zmienna środowiskowa (dla różnych środowisk)
const API_URL = import.meta.env.VITE_API_URL || 'https://lms.kobas.pl/api';
```

### Vite Config

W pliku `webapp/lms-frontend/vite.config.ts`:

```typescript
export default defineConfig({
  base: '/',  // Dla mobilelms.kobas.pl (root domain)
  // NIE używaj '/app/' bo frontend jest na root domain
});
```

---

## 🧪 Testowanie

### Test Frontend

```bash
# Otwórz w przeglądarce
https://mobilelms.kobas.pl

# Sprawdź w DevTools → Network
# Requesty API powinny iść do: https://lms.kobas.pl/api/*
```

### Test Backend API

```bash
# Test bezpośrednio
curl https://lms.kobas.pl/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"kwaq","password":"haslo"}'
```

### Test CORS

```bash
# Sprawdź czy CORS działa
curl -H "Origin: https://mobilelms.kobas.pl" \
  -H "Access-Control-Request-Method: POST" \
  -X OPTIONS \
  https://lms.kobas.pl/api/login \
  -v
```

Powinien zwrócić:
```
Access-Control-Allow-Origin: https://mobilelms.kobas.pl
Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS
```

---

## 🐛 Troubleshooting

### Problem: CORS error w przeglądarce

**Błąd:**
```
Access to fetch at 'https://lms.kobas.pl/api/login' from origin 'https://mobilelms.kobas.pl' has been blocked by CORS policy
```

**Rozwiązanie:**
1. Sprawdź czy backend zwraca nagłówki CORS (zobacz wyżej)
2. Sprawdź czy `Access-Control-Allow-Origin` zawiera `https://mobilelms.kobas.pl`
3. Sprawdź logi Apache: `tail -f /var/log/apache2/lms.kobas.pl-error.log`

### Problem: API zwraca 404

**Rozwiązanie:**
1. Sprawdź czy request idzie do właściwej domeny: `https://lms.kobas.pl/api` (NIE `mobilelms.kobas.pl/api`)
2. Sprawdź konfigurację Apache dla `lms.kobas.pl`
3. Sprawdź czy routing w `lms/api/index.php` działa

### Problem: Frontend nie ładuje się

**Rozwiązanie:**
1. Sprawdź czy pliki są zbudowane: `ls -la /var/www/html/lms/webapp/lms-frontend/dist/`
2. Sprawdź konfigurację Apache dla `mobilelms.kobas.pl`
3. Sprawdź logi: `tail -f /var/log/apache2/mobilelms.kobas.pl-error.log`

---

## 📝 Checklist Konfiguracji

- [ ] **Frontend** działa na `https://mobilelms.kobas.pl`
- [ ] **Backend API** działa na `https://lms.kobas.pl/api`
- [ ] **CORS** jest skonfigurowany (jeśli potrzebny)
- [ ] **API_URL** w frontend wskazuje na `https://lms.kobas.pl/api`
- [ ] **Vite base** jest ustawione na `/` (nie `/app/`)
- [ ] **SSL certyfikaty** są ważne dla obu domen
- [ ] **Testy** przechodzą (frontend łączy się z backendem)

---

**Ostatnia aktualizacja:** 2025-01-27





