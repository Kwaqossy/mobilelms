# Nowy formularz dodawania węzła - Dokumentacja

## Przegląd

Nowy formularz dodawania węzła (`AddNodeFormNew.tsx`) to przebudowany, zoptymalizowany komponent do dodawania urządzeń sieciowych (węzłów) dla klientów w systemie LMS. Formularz został zaprojektowany jako 3-krokowy wizard z real-time validation, auto-save drafts i mobile-first UX.

## Lokalizacja plików

### Komponenty główne
- `/webapp/lms-frontend/src/components/nodes/AddNodeFormNew.tsx` - główny komponent formularza
- `/webapp/lms-frontend/src/components/nodes/NodeTypeSelector.tsx` - selektor typu urządzenia
- `/webapp/lms-frontend/src/components/nodes/MacAddressInput.tsx` - input dla adresu MAC z obsługą skanera

### Utilities
- `/webapp/lms-frontend/src/utils/nodeValidation.ts` - funkcje walidacji

### Routing
- `/webapp/lms-frontend/src/App.tsx` - dodano routing do `/clients/:id/add-node`

## Struktura Multi-Step Wizard

### Krok 1: Podstawowe informacje
**Pola wymagane:**
- Nazwa węzła (text input)
  - Minimum 2 znaki
  - Maximum 100 znaków
  - Walidacja: `validateNodeName()`

- Typ urządzenia (select dropdown)
  - Opcje: Komputer, Router, Switch, Serwer, Access Point, Inne
  - Walidacja: `validateNodeType()`
  - Pokazuje ikonę i opis wybranego typu

- Sieć (select dropdown)
  - Pobierane dynamicznie z API
  - Walidacja: `validateNetworkId()`

**Progress:** Krok 1 z 3

### Krok 2: Adresacja sieciowa
**Pola wymagane:**
- Adres IP (text input)
  - Format: xxx.xxx.xxx.xxx
  - Walidacja zakresu 0-255 dla każdego oktetu
  - Walidacja: `validateIPAddress()`
  - Sugestie wolnych IP z wybranej sieci (klikalne)

- Adresy MAC (minimum 1 wymagany)
  - Format: AA:BB:CC:DD:EE:FF
  - Auto-formatowanie podczas wpisywania
  - Walidacja: `validateMACAddresses()`
  - Przycisk "Skanuj kod" dla każdego pola MAC
  - Przycisk "Usuń MAC" (dla MAC 2+)
  - Przycisk "Dodaj kolejny MAC"
  - Wykrywanie duplikatów

**Features:**
- Live formatting MAC addresses
- Barcode/QR scanner integration
- Dynamic MAC field management

**Progress:** Krok 2 z 3

### Krok 3: Informacje dodatkowe (OPCJONALNE)
**Pola opcjonalne:**
- Lokalizacja GPS
  - Przycisk "Pobierz lokalizację GPS"
  - Automatyczne pobieranie współrzędnych z urządzenia
  - Walidacja zakresu: latitude -90 do 90, longitude -180 do 180
  - Pokazanie pobranych współrzędnych
  - Przycisk "Wyczyść lokalizację"

- Lokalizacja tekstowa (text input)
  - Opis tekstowy lokalizacji (np. "Piętro 2, pokój 201")

- Notatki/Info (textarea)
  - Dodatkowe informacje o węźle

**Actions:**
- Przycisk "Pomiń" - od razu zapisuje bez wypełniania
- Przycisk "Zapisz węzeł" - zapisuje z wypełnionymi danymi

**Progress:** Krok 3 z 3 (opcjonalne)

## Funkcjonalności

### Real-time Validation
Każde pole jest walidowane:
- **onChange** - czyszczenie błędów podczas wpisywania
- **onBlur** - walidacja po opuszczeniu pola
- **onSubmit** - finalna walidacja przed zapisem

Błędy są pokazywane inline pod każdym polem z czerwonym kolorem.

### Auto-save Draft
Formularz automatycznie zapisuje się do localStorage po każdej zmianie:
- Klucz: `addNodeDraft_${customerId}`
- Zapisywane dane: `formData` + `step`
- Przy powrocie: pytanie użytkownika czy wznowić
- Czyszczenie: po pomyślnym zapisie

### Barcode Scanner
Dla każdego pola MAC dostępny jest skaner:
- Modal z kamerą
- Obsługa QR kodów i kodów kreskowych
- Automatyczne wypełnienie pola MAC po skanowaniu
- Próba ekstrakcji MAC z dłuższego tekstu

### GPS Location
Pobieranie lokalizacji z urządzenia:
- `navigator.geolocation.getCurrentPosition()`
- High accuracy mode
- Timeout 10 sekund
- Loading state podczas pobierania
- Error handling przy braku uprawnień

### Progress Indicator
- Progress bar (% wypełnienia)
- Tekst "Krok X z 3"
- Oznaczenie kroków opcjonalnych
- Szacowany czas pozostały (~0.5 min/krok)

### Available IP Suggestions
Po wybraniu sieci:
- System sugeruje 5 wolnych adresów IP
- Klikalne suggesty - auto-wypełnienie pola
- Bazuje na zakresie sieci

## Walidacja

### Funkcje walidacji (`nodeValidation.ts`)

```typescript
validateNodeName(name: string): ValidationResult
validateIPAddress(ip: string): ValidationResult
validateMACAddress(mac: string): ValidationResult
validateMACAddresses(macs: string[]): ValidationResult
validateGPSCoordinates(latitude, longitude): ValidationResult
validateNodeType(type: string): ValidationResult
validateNetworkId(netid: number): ValidationResult
formatMACAddress(mac: string): string
```

### ValidationResult interface
```typescript
interface ValidationResult {
  isValid: boolean;
  error?: string;
}
```

## API Integration

### Endpoint
`POST /api/clients/${clientId}/nodes`

### Request Body
```json
{
  "name": "Komputer-01",
  "type": "computer",
  "ip_address": "192.168.1.100",
  "mac_address": "AA:BB:CC:DD:EE:FF",
  "macs": ["AA:BB:CC:DD:EE:FF", "11:22:33:44:55:66"],
  "network_id": 1,
  "latitude": 52.229676,
  "longitude": 21.012229,
  "location": "Piętro 2, pokój 201",
  "info": "Notatki techniczne"
}
```

### Success Response
```json
{
  "id": 123,
  "message": "Node created successfully"
}
```

### Error Response
```json
{
  "error": "IP address already in use"
}
```

## Styl i Design

### CSS Variables używane
```css
--spacing-* (1-20)
--color-primary, --color-error, --color-success
--font-size-* (xs, sm, base, lg, xl, 2xl)
--font-weight-* (normal, medium, semibold, bold)
--radius-* (sm, md, lg, full)
--touch-target-min (44px)
--safe-area-inset-*
```

### Layout
- Max width: 600px na desktop
- Full width na mobile
- Padding: 16px na mobile, zgodnie z safe-area-inset
- Touch targets: minimum 44px

### Responsywność
- Mobile-first design
- Safe area insets dla urządzeń z notchem
- Touch-friendly button sizes
- Responsive grid layout
- Adaptive font sizes

### Dostępność
- Semantic HTML
- Proper labels dla wszystkich inputów
- Focus states
- Error messages z aria-live
- Keyboard navigation
- Touch-friendly targets (min 44px)

## User Experience

### Loading States
- Spinner podczas ładowania sieci
- Disabled pola podczas submit
- Loading text na przyciskach ("Zapisywanie...")
- Loading state dla GPS ("Pobieranie...")

### Success Handling
- Alert "Węzeł został pomyślnie dodany!"
- Automatyczne przekierowanie do szczegółów klienta
- Czyszczenie draft

### Error Handling
- Toast/alert z błędami API
- Inline error messages pod polami
- Validation errors w czerwonym kolorze
- Focus na pierwsze błędne pole

### Nawigacja
- Przycisk "Wróć do klienta" w headerze
- Przycisk "Anuluj" w kroku 1
- Przyciski "Wstecz" / "Dalej" między krokami
- Przycisk "Pomiń" w kroku 3

## Porównanie ze starym formularzem

### Stary formularz (`AddNodeForm.tsx`)
- ❌ Wszystkie pola w jednym kroku
- ❌ Brak walidacji real-time
- ❌ Brak auto-save
- ❌ Brak skanera MAC
- ❌ Brak GPS
- ❌ Brak sugestii IP
- ❌ Jeden adres MAC
- ❌ Plain bootstrap styling

### Nowy formularz (`AddNodeFormNew.tsx`)
- ✅ 3-krokowy wizard
- ✅ Real-time validation
- ✅ Auto-save drafts
- ✅ Barcode/QR scanner dla MAC
- ✅ GPS location picker
- ✅ Sugestie wolnych IP
- ✅ Wiele adresów MAC
- ✅ Custom design system
- ✅ Mobile-optimized
- ✅ Progress indicator
- ✅ Opcjonalny krok 3

## Przykład użycia

```typescript
// Routing w App.tsx
<Route path="/clients/:id/add-node" element={<AddNodeFormNew />} />

// Nawigacja z komponentu klienta
navigate(`/clients/${clientId}/add-node`);

// Link w UI
<Link to={`/clients/${clientId}/add-node`}>Dodaj węzeł</Link>
```

## Testowanie

### Unit tests (TODO)
- [ ] Walidacja pól
- [ ] Formatowanie MAC
- [ ] Draft save/load
- [ ] Form submission

### Integration tests (TODO)
- [ ] Multi-step flow
- [ ] API calls
- [ ] Error handling
- [ ] GPS location

### E2E tests (TODO)
- [ ] Complete form submission
- [ ] Scanner integration
- [ ] Draft recovery

## Rozszerzenia na przyszłość

1. **Duplikat checking** - sprawdzenie czy IP/MAC nie jest zajęty przed submitem
2. **Network info** - pokazanie szczegółów sieci (zakres, maska, gateway)
3. **Bulk add** - dodawanie wielu węzłów jednocześnie
4. **Template system** - zapisane szablony dla typowych konfiguracji
5. **QR code generator** - generowanie QR kodów dla dodanych węzłów
6. **History** - historia dodanych węzłów
7. **Validation rules** - konfigurowalne reguły walidacji per network

## Migracja ze starego formularza

Stary formularz pozostaje dostępny pod `/clients/:id/add-node-old` dla kompatybilności wstecznej. Zalecana jest migracja wszystkich użytkowników na nowy formularz.

## Support

W przypadku problemów lub pytań:
- Sprawdź console.log dla błędów
- Sprawdź localStorage dla zapisanych drafts
- Sprawdź network tab dla API calls
- Zobacz dokumentację walidacji w `nodeValidation.ts`
