# 🗺️ Mapa Sieci - Dokumentacja

## Cel i Zastosowanie

Mapa sieci to narzędzie diagnostyczne dla techników terenowych i administratorów, umożliwiające szybki podgląd topologii sieci i stanu urządzeń bezpośrednio z telefonu. Jest to wersja read-only, bez funkcji edycji - przeznaczona wyłącznie do podglądu i diagnostyki.

**Kluczowe zastosowania:**
- Szybka diagnoza stanu sieci w terenie
- Wizualizacja topologii (urządzenia, węzły klienckie, połączenia)
- Identyfikacja urządzeń offline/problemowych
- Weryfikacja połączeń między urządzeniami
- Ping diagnostyczny z poziomu mapy

---

## Dostęp

**URL:** `/map`
**Widoczność:** Dostępna z Bottom Navigation (ikona mapy)

---

## Wyświetlane Elementy

### 🔷 Urządzenia sieciowe (Devices)
- **Markery:** Kwadratowe, 32x32px (zoptymalizowane pod dotyk)
- **Kolory:**
  - 🟢 **Zielony** - Urządzenie online
  - 🔴 **Czerwony** - Urządzenie offline
  - ⚪ **Szary** - Status nieznany
- **Popup zawiera:**
  - Nazwa urządzenia
  - Lokalizacja (miejscowość, ulica, budynek)
  - Status online/offline + czas ostatniego logowania
  - Przycisk "Ping" do testowania łączności

### 🔵 Węzły klienckie (Nodes)
- **Markery:** Okrągłe, 22x22px
- **Kolory:** Identyczne jak urządzenia
- **Popup zawiera:**
  - Imię i nazwisko klienta
  - Adres IP węzła
  - Nazwa urządzenia nadrzędnego
  - Status + czas ostatniego logowania

### 📡 Sektory radiowe (Radio Sectors)
- **Wizualizacja:** Wielokąty (polygons) pokazujące zasięg sektorów
- **Kolor:** Niebieski z przezroczystością
- **Tooltip:** Nazwa sektora, częstotliwość, azymut, szerokość wiązki

### 🔗 Połączenia między urządzeniami (Device Links)
- **Typ wizualizacji:** Linie łączące urządzenia
- **Kolory według typu:**
  - 🔴 **Czerwony** - Światłowód (fiber)
  - 🔵 **Niebieski** - Bezprzewodowe (wireless)
  - 🟢 **Zielony** - Kablowe/miedziane (wire)
- **Grubość linii:** Zależy od prędkości łącza
  - 1 Mb/s: 1px
  - 10 Mb/s: 2px
  - 100 Mb/s: 3px
  - 1 Gb/s: 4px
  - 10 Gb/s: 6px
- **Tooltip:** Typ połączenia, prędkość, technologia

### 🔗 Połączenia węzłów (Node Links)
- **Typ wizualizacji:** Linie przerywane łączące węzły z urządzeniami
- **Styl:** Cienka linia (1px), przerywana (dash: 3, gap: 6)
- **Kolor:** Według typu połączenia (jak Device Links)
- **Tooltip:** Typ połączenia, prędkość

---

## Filtrowanie i Kontrolki

### Filtry
- **Pokaż urządzenia** - Włącz/wyłącz markery urządzeń
- **Pokaż węzły** - Włącz/wyłącz markery węzłów klienckich
- **Pokaż połączenia urządzeń** - Włącz/wyłącz linie między urządzeniami
- **Pokaż połączenia węzłów** - Włącz/wyłącz linie węzeł→urządzenie
- **Pokaż sektory radiowe** - Włącz/wyłącz wielokąty sektorów
- **Typ połączeń:**
  - Światłowód (fiber)
  - Bezprzewodowe (wireless)
  - Kablowe (wire)

### Szybkie filtry
- **"Tylko problemy" (🔴)** - Pokazuje tylko urządzenia/węzły offline
- **Licznik problemów** - Wyświetla liczbę urządzeń offline w nawiasie

### Odświeżanie
- **Auto-refresh:** Co 30 sekund (tylko statusy, bez przeładowania całej mapy)
- **Przycisk Odśwież** - Ręczne pełne przeładowanie danych
- **Znacznik czasu** - Pokazuje "Zaktualizowano: X min temu"

---

## Funkcja Ping

**Dostęp:** Przycisk "Ping" w popup urządzenia

**Działanie:**
1. Kliknięcie "Ping" uruchamia test łączności z serwera do urządzenia
2. Wykonywane są 3 pingi (konfigurowalnie)
3. Wyniki pokazują:
   - Status: Success/Failed
   - Statystyki: min/avg/max/mdev (ms)
   - Packet loss (%)
   - Surowy output polecenia ping

**Zastosowanie:**
- Szybka weryfikacja łączności
- Diagnoza problemów sieciowych
- Pomiar opóźnień (latency)

---

## Architektura Techniczna

### Backend (PHP)

**Endpoint 1: GET /api/map**
- Zwraca pełne dane mapy (urządzenia, węzły, połączenia, sektory)
- Źródła danych:
  - `netdevices` - Urządzenia sieciowe
  - `vnodes` - Węzły klienckie
  - `netlinks` + `netlinkpoints` - Połączenia i ich geometria
  - `netradiosectors` - Sektory radiowe
- **Filtrowanie:** Tylko urządzenia i węzły z koordynatami GPS
- **Format odpowiedzi:**
```json
{
  "devices": {
    "1": {
      "id": 1,
      "name": "Router-Centrum",
      "location": "Warszawa",
      "street": "Marszałkowska",
      "building": "15",
      "latitude": 52.2297,
      "longitude": 21.0122,
      "state": 1,
      "lastonline": 1734710000
    }
  },
  "nodes": { ... },
  "devlinks": [ ... ],
  "nodelinks": [ ... ],
  "radiosectors": [ ... ],
  "timestamp": 1734710000
}
```

**Endpoint 2: GET /api/map/status**
- Zwraca tylko statusy urządzeń i węzłów (lightweight)
- Wykorzystywany do auto-refresh co 30s
- Oszczędza transfer danych (nie pobiera geometrii, nazw itp.)

**Endpoint 3: POST /api/ping**
- Wykonuje ping z serwera do hosta
- Parametry: `host` (IP/hostname), `count` (liczba pingów, domyślnie 3)
- Zwraca wynik: status, statystyki, raw output

### Frontend (React + TypeScript + Leaflet)

**Główne komponenty:**

1. **MapView.tsx** - Wrapper route'a `/map`
2. **NetworkMap.tsx** - Główny komponent mapy
   - Inicjalizacja Leaflet
   - Obsługa filtrów i auto-refresh
   - Renderowanie wszystkich warstw
3. **useMapData.ts** - Hook do pobierania i filtrowania danych
   - `refresh()` - Pełne przeładowanie
   - `refreshStatus()` - Tylko statusy (lightweight)
   - Auto-refresh co 30s
4. **Komponenty renderujące:**
   - `DeviceMarker.tsx` - Markery urządzeń
   - `NodeMarker.tsx` - Markery węzłów
   - `DeviceLinkLine.tsx` - Linie połączeń urządzeń
   - `NodeLinkLine.tsx` - Linie połączeń węzłów
   - `RadioSectorPolygon.tsx` - Wielokąty sektorów
   - `PingPopup.tsx` - Popup z funkcją ping
5. **MapFilters.tsx** - Panel filtrów
6. **MapLegend.tsx** - Legenda (opcjonalnie wyłączona dla prostoty)

**Typy TypeScript (src/types/map.ts):**
```typescript
export interface MapDevice {
  id: number;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  state: DeviceState; // 0=unknown, 1=online, 2=offline
  lastonline: number;
}

export interface DeviceLink {
  id: number;
  src: number;
  dst: number;
  type: LinkType; // 0=wire, 1=wireless, 2=fiber
  speed: number;
  typename: string;
  speedname: string;
  points: Record<number, { lat: number; lon: number }>;
}

export const LINK_COLORS = {
  0: '#00cc00', // wire - green
  1: '#0066ff', // wireless - blue
  2: '#ff0000', // fiber - red
};
```

**Biblioteki:**
- `react-leaflet` - React wrapper dla Leaflet
- `leaflet` - Biblioteka map OpenStreetMap
- `@turf/turf` - Obliczenia geospatial (sektory radiowe)

---

## Rozwiązane Problemy Techniczne

### Problem 1: Niewidoczne połączenia (devlinks)
**Objawy:** Połączenia między urządzeniami nie były renderowane na mapie
**Przyczyna:** PHP API zwraca wszystkie wartości jako stringi (`type: "1"`), a frontend porównywał z tablicą liczb `[0, 1, 2]`
**Rozwiązanie:** Dodanie konwersji `Number(link.type)` w filtrach i komponentach

### Problem 2: Sortowanie punktów połączeń
**Objawy:** Geometria połączeń była niepoprawna
**Przyczyna:** `Object.entries()` nie gwarantuje kolejności dla kluczy numerycznych
**Rozwiązanie:** Jawne sortowanie numeryczne: `.sort(([a], [b]) => Number(a) - Number(b))`

### Problem 3: Przeładowany interfejs na telefonie
**Status:** W trakcie optymalizacji
**Planowane zmiany:**
- Usunięcie legendy (admini znają kolory)
- Minimalizacja ramek i marginesów
- Uproszczenie panelu filtrów
- Większe touch targets

---

## Wydajność i Optymalizacja

### Strategia odświeżania
1. **Pierwsze załadowanie:** GET /api/map (pełne dane)
2. **Co 30s:** GET /api/map/status (tylko statusy)
3. **Ręczne odświeżenie:** GET /api/map (pełne dane)

### Transfer danych
- **Pełna mapa:** ~50-200 KB (zależy od liczby urządzeń)
- **Status only:** ~5-10 KB
- **Kompresja:** Gzip włączony na serwerze Apache

### Rendering
- **Filtrowanie:** Wykonywane w `useFilteredMapData` hook
- **Memoizacja:** `useMemo` dla licznika problemów
- **Lazy rendering:** Tylko widoczne elementy (obsługiwane przez Leaflet)

---

## Testowanie

### Dane testowe
W bazie dodano 15 urządzeń z koordynatami GPS w obszarze Warszawy:
- Devices: id 1-15
- GPS: Centrum Warszawy (52.2297, 21.0122) ± random offset
- 14 połączeń między urządzeniami (różne typy i prędkości)

### Scenariusze testowe
1. **Podstawowe renderowanie:**
   - [ ] Wszystkie urządzenia są widoczne
   - [ ] Wszystkie połączenia są widoczne
   - [ ] Kolory zgodne z typem połączenia
2. **Filtrowanie:**
   - [ ] Wyłączenie urządzeń ukrywa markery
   - [ ] Filtr "tylko problemy" pokazuje tylko offline
   - [ ] Filtr typu połączeń działa poprawnie
3. **Auto-refresh:**
   - [ ] Co 30s aktualizują się statusy
   - [ ] Znacznik czasu się zmienia
   - [ ] Brak przeładowania całej strony
4. **Ping:**
   - [ ] Popup ping otwiera się
   - [ ] Ping wykonuje się i zwraca wyniki
   - [ ] Obsługa błędów (timeout, unreachable)
5. **Mobile UX:**
   - [ ] Dotyk popupów działa
   - [ ] Zoom/pan działa płynnie
   - [ ] Przyciski są wystarczająco duże
   - [ ] Interface nie jest przeładowany

---

## Roadmap

### Planowane ulepszenia
- [ ] Usunięcie legendy dla uproszczenia UI
- [ ] Minimalizacja ramek i marginesów na mobile
- [ ] Pull-to-refresh
- [ ] Grupowanie urządzeń (clustering) dla dużej liczby markerów
- [ ] Offline cache mapy (Service Worker)
- [ ] Deep link do szczegółów urządzenia/węzła
- [ ] Eksport mapy do PNG/PDF

### NIE planowane (celowo pominięte)
- ❌ Edycja pozycji urządzeń (to jest w oryginalnym LMS)
- ❌ Edycja geometrii połączeń (to jest w oryginalnym LMS)
- ❌ Dodawanie nowych urządzeń z mapy
- ❌ Zaawansowane narzędzia pomiarowe

---

## FAQ

**Q: Dlaczego mapa jest read-only?**
A: Mapa mobilna służy do diagnostyki w terenie. Edycja topologii wymaga większego ekranu i odbywa się w oryginalnym LMS na komputerze.

**Q: Dlaczego auto-refresh nie przeładowuje całej mapy?**
A: Używamy lekkiego endpointu `/api/map/status` który zwraca tylko statusy (online/offline), bez geometrii. Oszczędza to transfer i przyspiesza odświeżanie.

**Q: Co jeśli urządzenie nie ma GPS?**
A: Nie zostanie wyświetlone na mapie. Backend filtruje tylko urządzenia i węzły z koordynatami.

**Q: Jak często są aktualizowane dane o statusie urządzeń?**
A: Frontend odświeża co 30s. Backend pobiera `lastonline` z bazy - to zależy od częstotliwości pollingu w LMS (domyślnie co 5 min).

**Q: Czy mapa działa offline?**
A: Częściowo - kafelki mapy (OpenStreetMap) wymagają internetu. Dane o urządzeniach mogą być cache'owane przez Service Worker (TODO).

---

**Ostatnia aktualizacja:** 2025-12-20
