# Szybki start - testowanie PWA LMS

## Najszybszy sposób testowania

### 1. Uruchom dev server (dla szybkich testów)
```bash
cd /var/www/html/lms/webapp/lms-frontend
npm run dev
```
Otwórz w przeglądarce: `http://localhost:5173/app/`

**UWAGA**: W trybie dev musisz zmienić URL API w `src/services/api.ts`:
```typescript
const API_URL = 'http://twoj-serwer.pl/api';  // zamiast '/api'
```

### 2. Build produkcyjny
```bash
cd /var/www/html/lms/webapp/lms-frontend
npm run build
```

Pliki gotowe do wdrożenia są w: `webapp/lms-frontend/dist/`

### 3. Test API
```bash
# Użyj skryptu testowego
./test-api.sh http://twoj-serwer.pl/api

# Lub ręcznie:
curl -X POST http://twoj-serwer.pl/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"haslo"}'
```

### 4. Konfiguracja Apache (minimalna)
Dodaj do konfiguracji Apache:
```apache
Alias /api /var/www/html/lms/lms/api
Alias /app /var/www/html/lms/webapp/lms-frontend/dist
```

### 5. Test na telefonie
1. Znajdź IP serwera: `hostname -I`
2. Na telefonie: `http://IP-SERWERA/app/`
3. Menu przeglądarki → "Zainstaluj aplikację"

## Pełna dokumentacja
Zobacz `TESTING.md` dla szczegółowej instrukcji.

