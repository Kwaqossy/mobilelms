# 📋 TODO Lista - LMS Mobile PWA

## 🎯 Priorytety

- 🔴 **Wysoki** - Blokuje pracę, krytyczne
- 🟡 **Średni** - Ważne, ale nie blokuje
- 🟢 **Niski** - Nice to have, optymalizacje

---

## ✅ ZROBIONE (potwierdzone w kodzie)

### Backend

- [x] **Error handling** - `send_error()` używane w handlerach (`lms/api/index.php`)

### Frontend

- [x] **ErrorBoundary** - używany w `src/main.tsx`
- [x] **Token refresh** - `useTokenRefresh` w `AppShell`
- [x] **CollapsibleSection** - komponent istnieje i jest używany
- [x] **AddressForm** - komponent istnieje i jest używany

---

## 🔴 WYSOKI PRIORYTET

### Backend (PHP)

- [ ] **Endpoint GUS API** (🔴)
  - Problem: Brak możliwości wyszukiwania firm po NIP/REGON w aplikacji mobilnej
  - Rozwiązanie: Endpoint `/api/gus/search?type={ten|regon|rbe}&query={id}` wykorzystujący `Utils::getGusRegonData()`
  - Plik: `lms/api/index.php` - dodać routing i handler
  - Status: **Częściowo** - jest `/api/gus/search` dla `type=ten` (NIP); brak `regon` i `rbe`
  - Zobacz: `docs/FORMS_DESIGN.md` - sekcja "Integracja z GUS API"

- [ ] **Rozbudowa endpointu POST /api/clients** (🔴)
  - Problem: Obecny endpoint obsługuje tylko podstawowe pola, brak zgodności z oryginalnym formularzem LMS
  - Rozwiązanie: Dodać obsługę wszystkich pól z formularza LMS:
    - Wiele adresów (rozliczeniowy, korespondencyjny, lokalizacje)
    - Wiele kontaktów (telefon, email, fax, etc.)
    - Dokumenty tożsamości (PESEL, NIP, REGON, dokumenty)
    - PIN (auto-generacja)
    - Płatności (paytime, paytype, cutoffstop)
    - Zgody (consents)
    - Flagi, grupy, dywizje
    - Pola opcjonalne (info, message, notes, documentmemo)
  - Plik: `lms/api/index.php` - `handle_create_client()`
  - Status: **Częściowo** - obsługa wielu adresów/kontaktów, consents, flags, PIN, płatności już jest; wymaga weryfikacji pełnej zgodności pól
  - Zobacz: `docs/FORMS_DESIGN.md` - sekcja "Szczegółowa Lista Pól"

- [ ] **Walidacja zgodna z LMS** (🔴)
  - Problem: Brak walidacji pól zgodnej z oryginalnym LMS
  - Rozwiązanie: 
    - Sprawdzenie wymaganych pól dla osoby/firmy
    - Walidacja NIP, REGON, PESEL
    - Walidacja kodu pocztowego
    - Walidacja email, telefon
    - Sprawdzenie konfiguracji `customers.natural_person_required_properties` i `customers.legal_person_required_properties`
  - Plik: `lms/api/index.php` - `handle_create_client()`
  - Status: **Częściowo** - istnieje `validate_customer_data()`; zakres do potwierdzenia względem LMS

- [ ] **Refaktoryzacja inicjalizacji DB/Auth** (🔴)
  - Problem: Inicjalizacja w każdym handlerze jest redundantna
  - Rozwiązanie: Middleware/helper function
  - Plik: `lms/api/index.php`
  - Status: Do zrobienia

- [ ] **Walidacja inputów** (🔴)
  - Problem: Brak centralnej walidacji
  - Rozwiązanie: Helper functions dla walidacji (email, phone, etc.)
  - Plik: `lms/api/index.php` lub nowy `lms/api/validators.php`
  - Status: **Częściowo** - walidacja istnieje w `validate_customer_data()`; brak wydzielonych helperów

- [ ] **JWT secret key** (🔴)
  - Problem: Hardcoded w kodzie
  - Rozwiązanie: Przenieś do config (`/etc/lms/lms.ini`) lub env
  - Plik: `lms/api/index.php` linia 19
  - Status: **Częściowo** - odczyt z configu jest, ale istnieje fallback na domyślny klucz

### Frontend (React)

- [ ] **Redesign formularza dodawania klienta** (🔴)
  - Problem: Obecny ClientAddWizard jest zbyt uproszczony, brak zgodności z oryginalnym formularzem LMS
  - Rozwiązanie: Przeprojektować na 9 kroków zgodnie z oryginalnym formularzem:
    1. Typ i podstawowe dane
    2. Dokumenty tożsamości
    3. Adres rozliczeniowy
    4. Adres korespondencyjny
    5. Kontakty
    6. PIN i płatności
    7. Zgody
    8. Informacje dodatkowe (opcjonalne)
    9. Podsumowanie
  - Plik: `src/components/clients/ClientAddWizard.tsx`
  - Status: **W trakcie** - istnieje `ClientAddWizardNew` i jest podłączony w routerze
  - Zobacz: `docs/FORMS_DESIGN.md` - pełna dokumentacja

- [ ] **Komponent GusSearchButton** (🔴)
  - Problem: Brak integracji z GUS API w formularzu
  - Rozwiązanie: Przycisk obok pól NIP/REGON/RBE, wywołuje API, auto-wypełnia formularz
  - Plik: Nowy `src/components/clients/GusSearchButton.tsx`
  - Status: **Częściowo** - komponent istnieje; w formularzu używany jest `GusSearchInput`
  - Zobacz: `docs/FORMS_DESIGN.md` - sekcja "Integracja z GUS API"

- [ ] **Komponent ContactsForm** (🟡)
  - Problem: Potrzebujemy zarządzania wieloma kontaktami
  - Rozwiązanie: Lista kontaktów z możliwością dodawania/usuwania, różne typy
  - Plik: Nowy `src/components/clients/ContactsForm.tsx`
  - Status: Do zrobienia

- [ ] **Komponent ConsentsForm** (🟡)
  - Problem: Potrzebujemy zarządzania zgodami
  - Rozwiązanie: Lista zgód z radio buttons (Brak/Zgoda/Brak zgody)
  - Plik: Nowy `src/components/clients/ConsentsForm.tsx`
  - Status: Do zrobienia

- [ ] **Offline detection** (🟡)
  - Problem: Brak informacji o stanie połączenia
  - Rozwiązanie: `navigator.onLine` + event listeners
  - Plik: Nowy `src/hooks/useOnline.ts`
  - Status: Do zrobienia

---

## 🟡 ŚREDNI PRIORYTET

### Backend

- [ ] **Paginacja dla wszystkich list** (🟡)
  - Problem: `/api/clients` ma paginację, ale `/api/tickets` i `/api/nodes` nie
  - Rozwiązanie: Dodać `page` i `limit` do wszystkich endpointów list
  - Pliki: `lms/api/index.php` - `handle_get_tickets()`, `handle_get_nodes()`
  - Status: Do zrobienia

- [ ] **Filtrowanie i sortowanie** (🟡)
  - Problem: Brak możliwości filtrowania (np. klienci po statusie)
  - Rozwiązanie: Query params `?status=3&sort=name`
  - Plik: `lms/api/index.php`
  - Status: Do zrobienia

- [ ] **Rate limiting** (🟡)
  - Problem: Brak ochrony przed spamem requestów
  - Rozwiązanie: Middleware z limitem requestów/minutę
  - Plik: Nowy `lms/api/rate_limit.php`
  - Status: Do zrobienia

- [ ] **Logging requestów** (🟡)
  - Problem: Brak logów API calls (poza SYSLOG)
  - Rozwiązanie: Log do pliku `/var/log/lms/api.log`
  - Plik: `lms/api/index.php`
  - Status: **Częściowo** - `api_log()` zapisuje do `/var/log/apache2/php_errors.log` (brak dedykowanego `/var/log/lms/api.log`)

### Frontend

- [ ] **Pull-to-refresh** (🟡)
  - Problem: Brak możliwości odświeżenia przez przeciągnięcie
  - Rozwiązanie: Biblioteka `react-pull-to-refresh` lub custom hook
  - Pliki: `src/components/Dashboard.tsx`, `src/components/tickets/TicketList.tsx`
  - Status: Do zrobienia

- [ ] **Skeleton loaders** (🟡)
  - Problem: Podczas ładowania pokazuje się spinner, lepiej skeleton
  - Rozwiązanie: Komponenty skeleton dla list
  - Plik: Nowy `src/components/ui/Skeleton.tsx`
  - Status: **Częściowo** - istnieje `SkeletonLoader.tsx`, brak użycia w listach

- [ ] **Integracja skanera z formularzami** (🟡)
  - Problem: Skaner jest, ale nie auto-wypełnia formularzy
  - Rozwiązanie: Callback z wynikiem skanowania → wypełnienie pola
  - Pliki: `src/components/scanner/BarcodeScanner.tsx`, `src/components/nodes/NodeDetail.tsx`
  - Status: **Częściowo** - skaner wypełnia MAC w `NodeDetail` i `MacAddressInput`
  - Uwaga: Można użyć skanera do skanowania NIP/REGON z dokumentów i automatycznego wyszukiwania w GUS

- [ ] **Walidacja formularza po stronie klienta** (🟡)
  - Problem: Brak walidacji przed wysłaniem do API
  - Rozwiązanie: Walidacja wszystkich pól zgodnie z regułami LMS
  - Plik: `src/components/clients/ClientAddWizard.tsx`
  - Status: Do zrobienia

- [ ] **Nawigacja do Google Maps** (🟡)
  - Problem: Przycisk "Pokaż na mapie" tylko w aplikacji
  - Rozwiązanie: Deep link `geo:lat,lon` lub `https://maps.google.com/?q=lat,lon`
  - Plik: `src/components/maps/MapView.tsx`
  - Status: **Częściowo** - link do Google Maps jest w `NodeDetail`, brak w `MapView`

- [ ] **Ciemny motyw (opcjonalny)** (🟢)
  - Problem: Brak możliwości ręcznego przełączenia
  - Rozwiązanie: Toggle w ustawieniach + localStorage
  - Plik: Nowy `src/components/Settings.tsx`
  - Status: Nice to have

---

## 🟢 NISKI PRIORYTET (Optymalizacje)

### Backend

- [ ] **Cache dla statycznych danych** (🟢)
  - Problem: `/api/networks` jest wywoływane często, dane się nie zmieniają
  - Rozwiązanie: Redis cache lub file cache
  - Plik: `lms/api/index.php` - `handle_get_networks()`
  - Status: Do zrobienia

- [ ] **Batch operations** (🟢)
  - Problem: Brak możliwości masowej edycji (np. zmiana statusu wielu węzłów)
  - Rozwiązanie: `PATCH /api/nodes/batch {ids: [1,2,3], status: 0}`
  - Plik: `lms/api/index.php`
  - Status: Do zrobienia

### Frontend

- [ ] **Virtual scrolling** (🟢)
  - Problem: Długie listy (1000+ elementów) mogą być wolne
  - Rozwiązanie: `react-window` lub `react-virtualized`
  - Pliki: `src/components/Dashboard.tsx`, `src/components/tickets/TicketList.tsx`
  - Status: Do zrobienia (jeśli będzie potrzeba)

- [ ] **Service Worker cache strategy** (🟢)
  - Problem: Obecna strategia to network-first, można lepiej
  - Rozwiązanie: Cache-first dla assets, network-first dla API
  - Plik: `webapp/lms-frontend/vite.config.ts` (VitePWA config)
  - Status: Do zrobienia

- [ ] **Background sync** (🟢)
  - Problem: Offline actions nie są synchronizowane automatycznie
  - Rozwiązanie: Background Sync API dla offline actions
  - Plik: Service Worker
  - Status: Do zrobienia

---

## 🧪 Testy

- [ ] **Unit tests (Backend)** (🟡)
  - Problem: Brak testów jednostkowych
  - Rozwiązanie: PHPUnit dla handler functions
  - Plik: Nowy `lms/api/tests/`
  - Status: Do zrobienia

- [ ] **Unit tests (Frontend)** (🟡)
  - Problem: Brak testów komponentów
  - Rozwiązanie: React Testing Library + Jest
  - Plik: Nowy `webapp/lms-frontend/src/__tests__/`
  - Status: Do zrobienia

- [ ] **E2E tests** (🟢)
  - Problem: Brak testów end-to-end
  - Rozwiązanie: Playwright lub Cypress
  - Plik: Nowy `tests/e2e/`
  - Status: Nice to have

---

## 📚 Dokumentacja

- [x] **Dokumentacja projektu** (✅)
  - Status: Gotowe (docs/README.md, ARCHITECTURE.md, etc.)

- [x] **Dokumentacja projektowania formularzy** (✅)
  - Status: Gotowe (docs/FORMS_DESIGN.md)
  - Zawiera: Analizę formularza LMS, projekt formularza mobilnego, integrację GUS, listę pól

- [ ] **API Documentation (OpenAPI/Swagger)** (🟡)
  - Problem: Brak interaktywnej dokumentacji API
  - Rozwiązanie: Swagger UI lub Redoc
  - Plik: Rozbudowa `api_documentation.yaml`
  - Status: Do zrobienia

- [ ] **User Guide** (🟢)
  - Problem: Brak instrukcji dla użytkowników końcowych
  - Rozwiązanie: Screenshots + opis funkcji
  - Plik: Nowy `docs/USER_GUIDE.md`
  - Status: Nice to have

---

## 🐛 Znane Błędy

- [ ] **Token expiration handling** (🔴)
  - Problem: Gdy token wygasa, użytkownik widzi 401, ale nie jest przekierowany do logowania
  - Rozwiązanie: Interceptor w `api.ts` → redirect do `/login`
  - Plik: `src/services/api.ts`
  - Status: **Częściowo** - `useTokenRefresh` przekierowuje na `/login`, brak globalnego interceptora 401

- [ ] **GPS permissions** (🟡)
  - Problem: Brak informacji jeśli użytkownik odmówi dostępu do GPS
  - Rozwiązanie: Error message + fallback (możliwość ręcznego wpisania)
  - Plik: `src/components/nodes/NodeDetail.tsx`
  - Status: Do naprawy

---

## 🎨 UI/UX Improvements

- [ ] **Empty states** (🟡)
  - Problem: Puste listy pokazują tylko "Brak danych"
  - Rozwiązanie: Ilustracje + pomocne teksty
  - Plik: Nowy `src/components/ui/EmptyState.tsx`
  - Status: Do zrobienia

- [ ] **Confirmation dialogs** (🟡)
  - Problem: Brak potwierdzeń dla destrukcyjnych akcji (np. usunięcie)
  - Rozwiązanie: Modal z potwierdzeniem
  - Plik: Nowy `src/components/ui/ConfirmDialog.tsx`
  - Status: Do zrobienia

- [ ] **Toast notifications** (🟡)
  - Problem: Sukcesy/błędy pokazują się przez `alert()`
  - Rozwiązanie: Toast notifications (np. `react-toastify`)
  - Plik: Nowy `src/components/ui/Toast.tsx`
  - Status: Do zrobienia

---

## 📊 Metryki i Monitoring

- [ ] **Analytics** (🟢)
  - Problem: Brak danych o użyciu aplikacji
  - Rozwiązanie: Google Analytics lub własne logi
  - Status: Nice to have

- [ ] **Error tracking** (🟡)
  - Problem: Błędy frontend nie są logowane
  - Rozwiązanie: Sentry lub podobne
  - Status: Do zrobienia

---

## 🔄 Refaktoryzacja

- [ ] **Custom hooks** (🟡)
  - Problem: Duplikacja logiki (loading, error handling)
  - Rozwiązanie: `useApi`, `useClient`, `useTicket` hooks
  - Plik: Nowy `src/hooks/`
  - Status: Do zrobienia

- [ ] **State management** (🟢)
  - Problem: Props drilling w niektórych miejscach
  - Rozwiązanie: Context API lub Zustand (jeśli będzie potrzeba)
  - Status: Nice to have (obecnie nie ma potrzeby)

---

## 📅 Roadmapa

### Q1 2025
- ✅ Podstawowa funkcjonalność PWA
- ✅ API endpoints
- ✅ Mobile-first UI
- ✅ Dashboard z widgetami statystyk
- 🔄 Redesign formularza dodawania klienta
- 🔄 Integracja GUS API
- 🔄 Refaktoryzacja i optymalizacje

### Q2 2025
- 🔄 Offline mode
- 🔄 Background sync
- 🔄 Testy jednostkowe
- 🔄 Monitoring i analytics

---

**Ostatnia aktualizacja:** 2025-12-19  
**Następny przegląd:** 2025-02-01
