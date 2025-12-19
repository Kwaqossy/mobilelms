# 📊 Dashboard - Dokumentacja

## 🎯 Przegląd

Dashboard to główna strona aplikacji mobilnej LMS, zaprojektowana specjalnie dla techników terenowych. Zapewnia szybki przegląd sytuacji i dostęp do najważniejszych funkcji.

**Ścieżka:** `/` (główna strona)

---

## 🏗️ Struktura Dashboardu

### 1. Sekcja Powitalna

Wyświetla powitanie z imieniem użytkownika (jeśli dostępne) oraz krótki opis.

### 2. Globalne Wyszukiwanie

**Komponent:** `SearchBar.tsx`

- Wyszukiwanie w klientach, węzłach, zgłoszeniach
- Autocomplete (do rozbudowy)
- Przekierowanie do odpowiedniej sekcji po wyszukaniu

### 3. Quick Actions

**Komponent:** `QuickActions.tsx`

Szybkie akcje w formie gridu przycisków:
- **Skaner** - Otwiera skaner kodów QR/Barcode
- **Dodaj klienta** - Przekierowanie do formularza dodawania klienta
- **Mapa** - Otwiera mapę z lokalizacjami
- **Wyszukaj** - Fokus na search bar
- **Nowe zgłoszenie** - Przekierowanie do zgłoszeń

### 4. Widgety Statystyk

**Komponent:** `StatsWidget.tsx`

Wyświetla kluczowe statystyki w formie kart:
- **Nowe zgłoszenia** - Liczba nowych zgłoszeń (czerwony)
- **Otwarte zgłoszenia** - Liczba otwartych zgłoszeń (pomarańczowy)
- **Węzły** - Całkowita liczba węzłów (niebieski)
- **Klienci** - Całkowita liczba klientów (niebieski)

Każdy widget jest klikalny i przekierowuje do odpowiedniej sekcji.

### 5. Pilne Zadania

**Komponent:** `UrgentTasks.tsx`

Lista pilnych zadań wymagających natychmiastowej uwagi:
- **Zgłoszenia z deadline** - Zgłoszenia z deadline w ciągu 24h
- **Węzły z ostrzeżeniem** - Węzły z flagą `warning = 1`

Każde zadanie wyświetla:
- Typ (zgłoszenie/węzeł)
- Tytuł/nazwę
- Deadline (jeśli dotyczy)
- Status
- Nazwę klienta

Kliknięcie przekierowuje do szczegółów.

### 6. Dodatkowe Informacje

Karta z dodatkowymi statystykami:
- Węzły online
- Węzły z ostrzeżeniem
- Rozwiązane zgłoszenia

### 7. Szybki Dostęp

Przyciski do szybkiego przejścia do głównych sekcji:
- Wszyscy klienci
- Wszystkie zgłoszenia
- Wszystkie węzły
- Mapa

---

## 🔌 API

### Endpoint: `/api/dashboard/stats`

**Metoda:** `GET`

**Autoryzacja:** Wymagana (JWT token)

**Response:**
```json
{
  "tickets": {
    "new": 5,
    "open": 12,
    "resolved": 45,
    "total": 62
  },
  "nodes": {
    "total": 234,
    "active": 220,
    "inactive": 14,
    "online": 180,
    "with_warning": 3
  },
  "customers": {
    "total": 156,
    "active": 142
  },
  "urgent": [
    {
      "type": "ticket",
      "id": 123,
      "subject": "Brak internetu",
      "deadline": 1735689600,
      "state": 1,
      "customername": "Jan Kowalski"
    }
  ]
}
```

**Implementacja:** `lms/api/index.php` → `handle_dashboard_stats()`

**Wykorzystuje:**
- `LMS->RTStats()` - Statystyki zgłoszeń
- `LMS->CustomerStats()` - Statystyki klientów
- `LMS->NodeStats()` - Statystyki węzłów
- Bezpośrednie zapytania SQL dla pilnych zadań

---

## 🎨 Komponenty

### StatsWidget

**Plik:** `webapp/lms-frontend/src/components/dashboard/StatsWidget.tsx`

**Props:**
- `value: number | string` - Wartość do wyświetlenia
- `label: string` - Etykieta
- `icon?: IconType | React.ReactNode` - Ikona (opcjonalna)
- `color?: 'primary' | 'success' | 'warning' | 'error' | 'info'` - Kolor
- `onClick?: () => void` - Callback przy kliknięciu

**Przykład:**
```tsx
<StatsWidget
  value={5}
  label="Nowe zgłoszenia"
  icon={FaTicketAlt}
  color="error"
  onClick={() => navigate('/tickets?status=0')}
/>
```

### QuickActions

**Plik:** `webapp/lms-frontend/src/components/dashboard/QuickActions.tsx`

Wyświetla grid z przyciskami szybkich akcji. Każdy przycisk ma:
- Ikona
- Etykieta
- Akcja (callback)

### UrgentTasks

**Plik:** `webapp/lms-frontend/src/components/dashboard/UrgentTasks.tsx`

**Props:**
- `tasks: UrgentTask[]` - Lista pilnych zadań

**Interface UrgentTask:**
```typescript
interface UrgentTask {
  type: 'ticket' | 'node';
  id: number;
  subject?: string;
  name?: string;
  deadline?: number;
  state?: number;
  customername?: string;
}
```

### SearchBar

**Plik:** `webapp/lms-frontend/src/components/dashboard/SearchBar.tsx`

**Props:**
- `onSearch?: (query: string) => void` - Callback przy wyszukiwaniu
- `placeholder?: string` - Placeholder dla inputa

---

## 📱 Responsywność

Dashboard jest w pełni responsywny:

- **Mobile (< 768px):** 1 kolumna, widgety pełnej szerokości
- **Tablet (768px+):** 2 kolumny dla widgetów
- **Desktop (1200px+):** 3 kolumny dla widgetów

---

## 🔄 Aktualizacja Danych

Dashboard pobiera dane przy każdym załadowaniu. W przyszłości można dodać:
- Pull-to-refresh
- Auto-refresh co X minut
- WebSocket dla real-time updates

---

## 🎯 Priorytetyzacja Informacji

Informacje na dashboardzie są uporządkowane według ważności:

1. **Pilne zadania** - Najważniejsze, na górze
2. **Statystyki** - Przegląd sytuacji
3. **Quick actions** - Szybkie akcje
4. **Dodatkowe informacje** - Kontekst
5. **Szybki dostęp** - Linki do sekcji

---

## 🚀 Rozbudowa

### Planowane funkcje:

1. **Ostatnie aktywności** - Lista ostatnich działań użytkownika
2. **Filtry statystyk** - Filtrowanie po dacie, kategorii
3. **Wykresy** - Wizualizacja trendów
4. **Powiadomienia** - Push notifications dla pilnych zadań
5. **Personalizacja** - Możliwość dostosowania widgetów

---

**Ostatnia aktualizacja:** 2025-01-27




