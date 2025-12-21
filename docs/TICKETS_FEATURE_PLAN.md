# Plan Implementacji: Moduł Zgłoszeń (Helpdesk) dla PWA

**Data:** 2024-12-21
**Wersja:** 1.0
**Autor:** Claude Code
**Status:** Planowane

---

## 1. Cel i Kontekst

### 1.1 Cel
Zaimplementować funkcjonalność zgłoszeń (helpdesk) w aplikacji mobilnej LMS, umożliwiając technikom terenowym:
- Przeglądanie przypisanych zgłoszeń
- Zmianę statusu zgłoszeń w terenie
- Dodawanie notatek do zgłoszeń
- Tworzenie nowych zgłoszeń

### 1.2 Użytkownik docelowy
**Technik terenowy** pracujący w trudnych warunkach:
- Słońce, deszcz, zimno
- Rękawiczki, jednorękowa obsługa
- Słaba lub brak łączności
- Potrzeba szybkich akcji

### 1.3 Filozofia UX
Zgodnie z `docs/UX_PRINCIPLES.md`:
- Minimalna liczba kroków
- Duże, czytelne przyciski
- Szybkie akcje jednym kliknięciem
- Offline mode dla krytycznych operacji

---

## 2. Analiza Istniejącego Systemu LMS

### 2.1 Struktura Bazy Danych

**Główne tabele:**
- `rttickets` - zgłoszenia (33 pola)
- `rtqueues` - kolejki zgłoszeń
- `rtmessages` - wiadomości/notatki
- `rtcategories` - kategorie
- `rtrights` - uprawnienia do kolejek
- `rtticketwatchers` - obserwatorzy

### 2.2 Statusy Zgłoszeń (RT_STATES)

| Wartość | Stała | Opis | Kolor UI |
|---------|-------|------|----------|
| 0 | RT_NEW | Nowe | Czerwony |
| 1 | RT_OPEN | Otwarte/W trakcie | Żółty |
| 2 | RT_RESOLVED | Rozwiązane | Zielony |
| 3 | RT_DEAD | Martwe/Odrzucone | Szary |
| 4 | RT_SCHEDULED | Zaplanowane | Niebieski |
| 5 | RT_WAITING | Oczekujące | Brązowy |
| 7 | RT_VERIFIED | Zweryfikowane | Zielony (ciemny) |

### 2.3 Priorytety (RT_PRIORITY)

| Wartość | Stała | Opis | Ikona UI |
|---------|-------|------|----------|
| 3 | RT_PRIORITY_CRITICAL | Krytyczne | Czerwona flaga |
| 2 | RT_PRIORITY_URGENT | Pilne | Pomarańczowa flaga |
| 1 | RT_PRIORITY_HIGHER | Ważne | Żółta flaga |
| 0 | RT_PRIORITY_NORMAL | Normalne | Brak flagi |
| -1 do -3 | RT_PRIORITY_LOW/VERYLOW/IDLE | Niski | Szara flaga |

### 2.4 Istniejące API Endpoints

**Już zaimplementowane:**
- `GET /tickets` - lista zgłoszeń
- `GET /tickets/{id}` - szczegóły zgłoszenia
- `PATCH /tickets/{id}/status` - zmiana statusu
- `GET /queues` - lista kolejek

### 2.5 LMS Manager

`LMSHelpdeskManager` oferuje pełny zestaw funkcji:
- `GetQueueContents()` - lista zgłoszeń z filtrowaniem
- `GetTicketContents()` - szczegóły zgłoszenia
- `TicketAdd()` - tworzenie zgłoszenia
- `TicketChange()` - aktualizacja zgłoszenia
- `TicketMessageAdd()` - dodanie wiadomości/notatki
- `GetUserRightsRT()` - sprawdzanie uprawnień

---

## 3. Plan Implementacji

### FAZA 1: MVP (Podstawowa funkcjonalność)

#### 3.1.1 Backend - Nowe/Rozszerzone Endpointy

**A) Rozszerzenie GET /tickets**
```
Query params:
- status: -1 (nierozwiązane), 0-7 (konkretny), -2 (wszystkie)
- owner: "me" | user_id | "unassigned"
- queue_id: int
- priority: -3 do 3
- deadline: "overdue" | "today" | "week"
- limit, offset: paginacja
- sort: "deadline" | "priority" | "createtime"
```

**B) POST /tickets (nowy)**
```json
Request:
{
  "queue_id": 1,
  "subject": "Awaria internetu",
  "body": "Klient zgłasza brak połączenia od rana",
  "customer_id": 123,
  "priority": 2,
  "requestor_name": "Jan Kowalski",
  "requestor_phone": "600123456"
}

Response: 201
{
  "id": 456,
  "subject": "Awaria internetu",
  "state": 0,
  "createtime": 1735000000
}
```

**C) POST /tickets/{id}/messages (nowy)**
```json
Request:
{
  "body": "Zdiagnozowano uszkodzony switch w budynku.",
  "type": "note"  // "note" = wewnętrzna notatka, "reply" = odpowiedź
}

Response: 201
{
  "id": 789,
  "ticketid": 456,
  "body": "...",
  "createtime": 1735001000,
  "username": "Jan Technik"
}
```

**D) PATCH /tickets/{id} (rozszerzenie)**
```json
Request:
{
  "owner": 5,           // przypisz do użytkownika
  "priority": 3,        // zmień priorytet
  "deadline": 1735100000 // ustaw deadline
}
```

**E) POST /tickets/{id}/assign (nowy)**
```json
Request: {} // puste = przypisz do mnie

Response: 200
{
  "id": 456,
  "owner": 5,
  "ownername": "Jan Technik",
  "state": 1  // automatycznie zmienia na OPEN jeśli było NEW
}
```

#### 3.1.2 Frontend - Komponenty

**A) Rozszerzenie TicketList.tsx**
- Filtry: status, kolejka, "tylko moje"
- Sortowanie: deadline, priorytet
- Pull-to-refresh
- Empty state z ilustracją
- FAB (Floating Action Button) "Nowe zgłoszenie"

**B) Rozszerzenie TicketDetail.tsx**
- Sekcje: Info, Klient, Historia
- Quick Actions: Zadzwoń, Nawiguj, Zmień status
- Dane klienta: telefon (tap=dzwoń), adres (tap=nawigacja)
- Timeline wiadomości
- Przycisk "Dodaj notatkę"

**C) Nowy: TicketQuickActions.tsx**
```tsx
// Duże przyciski do szybkich akcji
<TicketQuickActions
  ticket={ticket}
  onStatusChange={handleStatus}
  onCall={handleCall}
  onNavigate={handleNavigate}
/>
```

**D) Nowy: TicketCreateForm.tsx**
- Wizard lub single-page form
- Wybór klienta (wyszukiwarka)
- Wybór kolejki
- Temat i opis
- Priorytet (opcjonalny)

**E) Nowy: TicketAddNote.tsx**
- Modal/bottom sheet
- Pole tekstowe
- Opcjonalnie: załącznik (foto)
- Przycisk "Zapisz"

#### 3.1.3 Integracja Dashboard

- Widget "Moje zgłoszenia" (liczba nowych/otwartych)
- Lista pilnych zgłoszeń (deadline < 24h)
- QuickAction "Zobacz zgłoszenia"

---

### FAZA 2: Rozszerzenia

#### 3.2.1 Zaawansowane filtrowanie
- Kategorie zgłoszeń
- Zakres dat
- Wyszukiwanie po treści

#### 3.2.2 Mapa zgłoszeń
- Zgłoszenia z lokalizacją na mapie
- Kolorowanie po priorytecie
- Optymalizacja trasy

#### 3.2.3 Załączniki
- Dodawanie zdjęć do notatek
- Galeria w szczegółach zgłoszenia
- Podgląd załączników

#### 3.2.4 Powiązania
- Zgłoszenia klienta (w ClientDetail)
- Zgłoszenia węzła (w NodeDetail)
- Hierarchia zgłoszeń (parent/child)

---

### FAZA 3: Offline Mode

#### 3.3.1 Cache danych
- Lista zgłoszeń w IndexedDB
- Szczegóły otwartych zgłoszeń
- Dane kolejek i kategorii

#### 3.3.2 Kolejka akcji offline
```typescript
interface OfflineAction {
  id: string;
  type: 'status_change' | 'add_note' | 'assign';
  ticketId: number;
  payload: any;
  timestamp: number;
  synced: boolean;
}
```

#### 3.3.3 Synchronizacja
- Automatyczna przy powrocie online
- Rozwiązywanie konfliktów (last-write-wins)
- Notyfikacja o zsynchronizowanych akcjach

---

## 4. Architektura Techniczna

### 4.1 Backend (PHP)

**Plik:** `lms/api/index.php`

**Nowe handlery:**
```php
function handle_create_ticket() { ... }
function handle_add_ticket_message($id) { ... }
function handle_update_ticket($id) { ... }
function handle_assign_ticket($id) { ... }
```

**Uprawnienia:**
- `helpdesk_operation` - wszystkie operacje na zgłoszeniach

### 4.2 Frontend (React/TypeScript)

**Nowe pliki:**
```
src/
├── components/
│   └── tickets/
│       ├── TicketCard.tsx           # Karta na liście
│       ├── TicketStatusBadge.tsx    # Badge statusu
│       ├── TicketPriorityFlag.tsx   # Flaga priorytetu
│       ├── TicketQuickActions.tsx   # Duże przyciski akcji
│       ├── TicketCreateForm.tsx     # Formularz tworzenia
│       ├── TicketMessageList.tsx    # Lista wiadomości
│       ├── TicketAddNote.tsx        # Modal notatki
│       └── TicketFilters.tsx        # Pasek filtrów
├── types/
│   └── tickets.ts                   # TypeScript interfaces
└── hooks/
    └── useTickets.ts                # Custom hook dla zgłoszeń
```

**Rozszerzenia api.ts:**
```typescript
// Tickets
createTicket: async (data: TicketCreateData) => { ... },
addTicketMessage: async (ticketId: number, message: string, type?: string) => { ... },
updateTicket: async (ticketId: number, data: Partial<TicketUpdateData>) => { ... },
assignTicket: async (ticketId: number) => { ... },
```

### 4.3 TypeScript Types

```typescript
// types/tickets.ts

export enum TicketState {
  NEW = 0,
  OPEN = 1,
  RESOLVED = 2,
  DEAD = 3,
  SCHEDULED = 4,
  WAITING = 5,
  VERIFIED = 7
}

export enum TicketPriority {
  IDLE = -3,
  VERY_LOW = -2,
  LOW = -1,
  NORMAL = 0,
  HIGHER = 1,
  URGENT = 2,
  CRITICAL = 3
}

export interface Ticket {
  id: number;
  queueid: number;
  queuename: string;
  subject: string;
  state: TicketState;
  priority: TicketPriority;
  customerid: number | null;
  customername: string | null;
  ownerid: number | null;
  ownername: string | null;
  requestor: string | null;
  requestor_phone: string | null;
  createtime: number;
  modtime: number | null;
  resolvetime: number | null;
  deadline: number | null;
  address: string | null;
  lat: number | null;
  lon: number | null;
}

export interface TicketMessage {
  id: number;
  ticketid: number;
  userid: number | null;
  username: string | null;
  customerid: number | null;
  customername: string | null;
  body: string;
  createtime: number;
  type: number;  // 0=normal, 1=note, 2=owner_change, etc.
}

export interface TicketCreateData {
  queue_id: number;
  subject: string;
  body: string;
  customer_id?: number;
  priority?: TicketPriority;
  requestor_name?: string;
  requestor_phone?: string;
  deadline?: number;
  node_id?: number;
}

export interface TicketFilters {
  status?: number;
  owner?: 'me' | 'unassigned' | number;
  queue_id?: number;
  priority?: TicketPriority;
  deadline?: 'overdue' | 'today' | 'week';
  search?: string;
}
```

---

## 5. UI/UX Szczegóły

### 5.1 Lista Zgłoszeń

```
┌────────────────────────────────────┐
│  🔍 Szukaj...              [Filtr] │
├────────────────────────────────────┤
│  ○ Nowe (5)  ○ W trakcie (3)  ○ Wszystkie │
├────────────────────────────────────┤
│ ┌────────────────────────────────┐ │
│ │ 🔴 #123 Brak internetu         │ │
│ │ Jan Kowalski • ul. Kwiatowa 5  │ │
│ │ ⏰ Dziś 18:00  🔥 Pilne        │ │
│ └────────────────────────────────┘ │
│ ┌────────────────────────────────┐ │
│ │ 🟡 #124 Wolne połączenie       │ │
│ │ Firma XYZ • ul. Główna 10      │ │
│ │ ⏰ Jutro 12:00                 │ │
│ └────────────────────────────────┘ │
│                                    │
│                         [+ Nowe]   │
└────────────────────────────────────┘
```

### 5.2 Szczegóły Zgłoszenia

```
┌────────────────────────────────────┐
│  ← Zgłoszenie #123                 │
├────────────────────────────────────┤
│  🔴 NOWE                 🔥 Pilne  │
│                                    │
│  Brak internetu                    │
│  ───────────────────────────────── │
│  📋 Kolejka: Awarie               │
│  👤 Klient: Jan Kowalski          │
│  📞 Tel: 600 123 456    [Zadzwoń] │
│  📍 ul. Kwiatowa 5      [Nawiguj] │
│  ⏰ Deadline: Dziś 18:00          │
│  ───────────────────────────────── │
│  📝 Opis:                         │
│  Od rana brak połączenia.         │
│  Router miga na czerwono.         │
│                                    │
├────────────────────────────────────┤
│  Historia (2)                  ▼   │
│  ───────────────────────────────── │
│  12:30 • Technik Adam             │
│  "Sprawdzę dziś po 16"            │
│  ───────────────────────────────── │
│  10:15 • Klient                   │
│  "Router się resetował..."        │
│                                    │
├────────────────────────────────────┤
│ ┌──────────┐ ┌──────────────────┐ │
│ │ 📝Notatka│ │ ✅ ROZPOCZNIJ    │ │
│ └──────────┘ └──────────────────┘ │
└────────────────────────────────────┘
```

### 5.3 Quick Actions (po rozpoczęciu)

```
┌────────────────────────────────────┐
│ ┌────────────────────────────────┐ │
│ │      ✅ ROZWIĄŻ ZGŁOSZENIE     │ │
│ │      (duży zielony przycisk)   │ │
│ └────────────────────────────────┘ │
│                                    │
│ ┌───────┐ ┌───────┐ ┌───────┐     │
│ │📝Note │ │📞Dzwoń│ │🗺️ Mapa│     │
│ └───────┘ └───────┘ └───────┘     │
└────────────────────────────────────┘
```

### 5.4 Formularz Tworzenia

```
┌────────────────────────────────────┐
│  ← Nowe zgłoszenie                 │
├────────────────────────────────────┤
│  Kolejka *                         │
│  ┌────────────────────────────┐   │
│  │ Awarie                   ▼ │   │
│  └────────────────────────────┘   │
│                                    │
│  Temat *                           │
│  ┌────────────────────────────┐   │
│  │ Brak internetu             │   │
│  └────────────────────────────┘   │
│                                    │
│  Klient                            │
│  ┌────────────────────────────┐   │
│  │ 🔍 Szukaj klienta...       │   │
│  └────────────────────────────┘   │
│                                    │
│  Opis                              │
│  ┌────────────────────────────┐   │
│  │                            │   │
│  │                            │   │
│  │                            │   │
│  └────────────────────────────┘   │
│                                    │
│  Priorytet: ○Norm ○Ważne ●Pilne   │
│                                    │
│ ┌────────────────────────────────┐ │
│ │        UTWÓRZ ZGŁOSZENIE       │ │
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

---

## 6. Kolejność Implementacji

### Krok 1: Backend - Rozszerzenie API
1. Rozbudowa `GET /tickets` o filtry
2. Implementacja `POST /tickets`
3. Implementacja `POST /tickets/{id}/messages`
4. Implementacja `PATCH /tickets/{id}`
5. Implementacja `POST /tickets/{id}/assign`

### Krok 2: Frontend - Types i API
1. Utworzenie `types/tickets.ts`
2. Rozszerzenie `services/api.ts`

### Krok 3: Frontend - Komponenty podstawowe
1. `TicketStatusBadge.tsx`
2. `TicketPriorityFlag.tsx`
3. `TicketCard.tsx`

### Krok 4: Frontend - Lista i szczegóły
1. Rozszerzenie `TicketList.tsx`
2. Rozszerzenie `TicketDetail.tsx`
3. `TicketQuickActions.tsx`

### Krok 5: Frontend - Tworzenie i notatki
1. `TicketCreateForm.tsx`
2. `TicketAddNote.tsx`
3. `TicketFilters.tsx`

### Krok 6: Integracja
1. Dashboard widgets
2. Integracja z ClientDetail
3. Integracja z NodeDetail

### Krok 7: Polish i testy
1. Empty states
2. Loading states
3. Error handling
4. Testy manualne

---

## 7. Metryki Sukcesu

- **Czas zmiany statusu:** < 3 kliknięcia
- **Czas utworzenia zgłoszenia:** < 30 sekund
- **Czas do pierwszej interakcji:** < 2 sekundy
- **Działanie offline:** podstawowe funkcje dostępne

---

## 8. Ryzyka i Mitigacje

| Ryzyko | Prawdop. | Wpływ | Mitigacja |
|--------|----------|-------|-----------|
| Złożoność LMS Manager | Średnie | Wysoki | Używać istniejących metod, nie wymyślać koła |
| Konflikty offline | Niskie | Średni | Last-write-wins, informuj użytkownika |
| Wydajność długich list | Średnie | Średni | Paginacja, lazy loading |
| Uprawnienia | Niskie | Wysoki | Konsekwentne sprawdzanie `helpdesk_operation` |

---

## 9. Powiązane Dokumenty

- `docs/UX_PRINCIPLES.md` - Zasady UX
- `docs/API.md` - Dokumentacja API
- `docs/ACL.md` - System uprawnień
- `docs/TODO.md` - Lista zadań
- `lms/lib/LMSManagers/LMSHelpdeskManager.php` - Manager zgłoszeń

---

**Następne kroki:**
1. Przegląd i zatwierdzenie planu
2. Rozpoczęcie implementacji od Kroku 1 (Backend)
