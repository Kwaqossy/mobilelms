# 📝 Projektowanie Formularzy - Dokumentacja

## 🎯 Cel

Zaprojektowanie formularzy w aplikacji mobilnej zgodnie z oryginalnym LMS, zapewniając pełną zgodność danych i funkcjonalności.

---

## 📋 Analiza Formularza Dodawania Klienta w LMS

### Struktura Formularza Oryginalnego

Formularz w LMS (`customeradd.html`) składa się z następujących sekcji:

#### 1. **Sekcja Podstawowa (Lewa kolumna - góra)**

**Dane identyfikacyjne:**
- `lastname` - Nazwisko/Nazwa firmy (wymagane)
- `name` - Imię (wymagane dla osób prywatnych)
- `extid` - Identyfikator zewnętrzny (opcjonalne)
- `altname` - Nazwa alternatywna (opcjonalne)

**Status i klasyfikacja:**
- `status` - Status klienta (dropdown z `$_CSTATUSES`)
- `origin` - Źródło (dropdown z `$_ORIGINS`)
- `flags[]` - Flagi klienta (multi-select)
- `divisionid` - Dywizja (jeśli dostępne)
- `group[]` - Grupy klientów (multi-select, może być wymagane)

**Typ osoby prawnej:**
- `type` - Radio button: Osoba prywatna (`CTYPES_PRIVATE = 0`) / Firma (`CTYPES_COMPANY = 1`)

#### 2. **Dokumenty Tożsamości (Lewa kolumna - środek)**

**Dla osób prywatnych:**
- `ict` - Typ dokumentu tożsamości (dropdown)
- `icn` - Numer dokumentu tożsamości
- `icexpires` - Data ważności dokumentu (lub "bezterminowo")
- `ssn` - PESEL

**Dla firm:**
- `ten` - NIP (z przyciskiem GUS)
- `regon` - REGON (z przyciskiem GUS)
- `rbe` - Numer w rejestrze (KRS/CEIDG) (z przyciskiem GUS)
- `rbename` - Nazwa organu rejestrującego

#### 3. **Adresy (Lewa kolumna - dół)**

**Adres rozliczeniowy (BILLING_ADDRESS):**
- `location_address_type` = BILLING_ADDRESS
- `location_street_name` - Ulica
- `location_house` - Numer domu
- `location_flat` - Numer lokalu
- `location_zip` - Kod pocztowy
- `location_city_name` - Miasto
- `location_state_name` - Województwo
- `location_country_id` - Kraj
- `teryt` - TERYT (jeśli wymagane)
- `location_postoffice` - Poczta (opcjonalne)

**Adres korespondencyjny (POSTAL_ADDRESS):**
- Podobne pola jak adres rozliczeniowy
- Może być taki sam jak rozliczeniowy

**Dodatkowe adresy (LOCATION_ADDRESS):**
- Możliwość dodania wielu adresów lokalizacji
- Każdy z podobnymi polami

#### 4. **Kontakty (Lewa kolumna - dół)**

**Typy kontaktów:**
- Telefon (`CONTACT_LANDLINE`, `CONTACT_MOBILE`)
- Email (`CONTACT_EMAIL`)
- Fax (`CONTACT_FAX`)
- GG (`CONTACT_GG`)
- Skype (`CONTACT_SKYPE`)
- WWW (`CONTACT_URL`)
- ICQ (`CONTACT_ICQ`)
- Jabber (`CONTACT_JABBER`)
- Inne

**Każdy kontakt ma:**
- `type` - Typ kontaktu
- `contact` - Wartość (numer/email/URL)
- `name` - Nazwa kontaktu (opcjonalne)

#### 5. **PIN i Płatności (Lewa kolumna - dół)**

- `pin` - Kod PIN (wymagane, auto-generowany)
- `paytime` - Termin płatności w dniach (dropdown: -1, 0, 7, 10, 14, 21, 30, 60, 90)
- `paytype` - Typ płatności (dropdown)
- `cutoffstop` - Data zawieszenia odcięcia (opcjonalne)
- `cutoffstopindefinitely` - Zawieszenie bezterminowe (checkbox)

#### 6. **Zgody (Lewa kolumna - dół)**

- Różne zgody (RODO, marketing, faktury elektroniczne, etc.)
- Każda zgoda: Brak / Zgoda / Brak zgody

#### 7. **Pola Opcjonalne (Prawa kolumna)**

- `info` - Informacje dodatkowe (WYSIWYG)
- `message` - Uwagi (WYSIWYG)
- `notes` - Notatki (WYSIWYG)
- `documentmemo` - Memo dokumentów (WYSIWYG)

---

## 🎨 Propozycja Projektu Formularza Mobilnego

### Filozofia Projektu

**Zasady:**
1. **Zgodność z oryginalnym LMS** - Wszystkie pola muszą być dostępne
2. **Progresywne ujawnianie** - Podstawowe pola widoczne, zaawansowane ukryte/rozwijane
3. **Kontekstowe pola** - Pola zmieniają się w zależności od typu klienta (osoba/firma)
4. **Walidacja zgodna z LMS** - Te same reguły walidacji
5. **Integracja GUS** - Automatyczne wypełnianie danych z GUS

### Struktura Formularza (Mobile)

#### **Krok 1: Typ i Podstawowe Dane**

**Widoczne od razu:**
- Typ klienta (Osoba/Firma) - Radio buttons
- Nazwisko/Nazwa firmy (wymagane)
- Imię (wymagane dla osób, ukryte dla firm)
- Status (dropdown, domyślnie: Połączony)
- Źródło (dropdown, opcjonalne)

**Ukryte/rozwijane (przycisk "Więcej opcji"):**
- Identyfikator zewnętrzny
- Nazwa alternatywna
- Flagi klienta
- Dywizja
- Grupy klientów

#### **Krok 2: Dokumenty Tożsamości**

**Dla osób prywatnych:**
- Typ dokumentu (dropdown)
- Numer dokumentu
- Data ważności (lub "bezterminowo")
- PESEL

**Dla firm:**
- NIP (z przyciskiem "🔍 Wyszukaj w GUS")
- REGON (z przyciskiem "🔍 Wyszukaj w GUS")
- Numer w rejestrze (z przyciskiem "🔍 Wyszukaj w GUS")
- Nazwa organu rejestrującego

**Ukryte/rozwijane:**
- Dodatkowe informacje o dokumencie

#### **Krok 3: Adres Rozliczeniowy**

**Widoczne:**
- Ulica
- Numer domu
- Numer lokalu
- Kod pocztowy
- Miasto
- Województwo
- Kraj (domyślnie: Polska)

**Ukryte/rozwijane:**
- TERYT (jeśli wymagane)
- Poczta
- Współrzędne GPS (auto-pobierane)

**Przycisk:** "📍 Pobierz z GPS" (geolokalizacja)

#### **Krok 4: Adres Korespondencyjny**

**Opcje:**
- Checkbox: "Tak samo jak adres rozliczeniowy"
- Lub osobne pola (jak w kroku 3)

**Ukryte/rozwijane:**
- Dodatkowe adresy lokalizacji (przycisk "Dodaj adres")

#### **Krok 5: Kontakty**

**Widoczne:**
- Telefon (wymagane)
- Email (wymagane)

**Ukryte/rozwijane (przycisk "Dodaj kontakt"):**
- Fax
- GG
- Skype
- WWW
- Inne typy

#### **Krok 6: PIN i Płatności**

**Widoczne:**
- PIN (auto-generowany, można zmienić)
- Termin płatności (domyślnie: -1 = domyślny)
- Typ płatności

**Ukryte/rozwijane:**
- Zawieszenie odcięcia (data lub bezterminowo)

#### **Krok 7: Zgody**

**Widoczne:**
- Najważniejsze zgody (RODO, faktury elektroniczne)

**Ukryte/rozwijane:**
- Wszystkie zgody (przycisk "Pokaż wszystkie zgody")

#### **Krok 8: Informacje Dodatkowe (Opcjonalne)**

**Ukryte/rozwijane (przycisk "Dodatkowe informacje"):**
- Informacje dodatkowe (textarea)
- Uwagi (textarea)
- Notatki (textarea)
- Memo dokumentów (textarea)

#### **Krok 9: Podsumowanie**

- Przegląd wszystkich danych
- Możliwość edycji każdej sekcji
- Przycisk "Zapisz klienta"

---

## 🔌 Integracja z GUS API

### Obecna Implementacja w LMS

**Moduł:** `lms/modules/gusapi.php`
**Funkcja:** `Utils::getGusRegonData($type, $id)`

**Typy wyszukiwania:**
- `GUS_REGON_API_SEARCH_TYPE_TEN = 1` - Wyszukiwanie po NIP
- `GUS_REGON_API_SEARCH_TYPE_REGON = 2` - Wyszukiwanie po REGON
- `GUS_REGON_API_SEARCH_TYPE_RBE = 3` - Wyszukiwanie po numerze rejestru

**Endpoint:** `?m=gusapi&searchtype={type}&searchdata={id}`

**Response:**
```json
[
  {
    "lastname": "Nazwa firmy",
    "name": "",
    "rbename": "Nazwa organu rejestrującego",
    "rbe": "Numer w rejestrze",
    "regon": "123456789",
    "ten": "1234567890",
    "addresses": [
      {
        "location_state_name": "mazowieckie",
        "location_city_name": "Warszawa",
        "location_street_name": "ul. Testowa",
        "location_house": "1",
        "location_flat": "2",
        "location_zip": "00-000",
        "location_postoffice": "",
        "location_state": 1,
        "location_city": 123,
        "location_street": 456
      }
    ]
  }
]
```

### Implementacja w API Mobilnym

**Nowy endpoint:** `GET /api/gus/search?type={type}&query={nip|regon|rbe}`

**Przykład:**
```bash
GET /api/gus/search?type=ten&query=1234567890
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "lastname": "Nazwa firmy",
      "name": "",
      "rbename": "Sąd Rejonowy",
      "rbe": "KRS 123456",
      "regon": "123456789",
      "ten": "1234567890",
      "addresses": [...]
    }
  ],
  "warning": null
}
```

**Błędy:**
```json
{
  "success": false,
  "error": "Bad REGON API user key"
}
// lub
{
  "success": false,
  "warning": "No data found in REGON database"
}
```

### Implementacja w Frontend

**Komponent:** `GusSearchButton.tsx`

**Funkcjonalność:**
1. Przycisk obok pola NIP/REGON/RBE
2. Po kliknięciu:
   - Sprawdza czy pole nie jest puste
   - Wywołuje API `/api/gus/search`
   - Pokazuje loading state
   - Jeśli wiele wyników → dialog wyboru
   - Jeśli jeden wynik → auto-wypełnienie formularza
   - Jeśli błąd → komunikat

**Przykład użycia:**
```tsx
<Input
  label="NIP"
  value={formData.taxid}
  onChange={(e) => setFormData({...formData, taxid: e.target.value})}
/>
<GusSearchButton
  type="ten"
  query={formData.taxid}
  onSuccess={(data) => {
    // Auto-wypełnienie formularza
    setFormData({
      ...formData,
      lastname: data.lastname,
      taxid: data.ten,
      regon: data.regon,
      rbe: data.rbe,
      rbename: data.rbename,
      address: data.addresses[0]
    });
  }}
/>
```

---

## 📐 Projekt Komponentów

### ClientAddForm.tsx (Główny komponent)

**Struktura:**
```tsx
<ClientAddForm>
  <FormStepper steps={9} currentStep={step} />
  
  {step === 1 && <BasicDataStep />}
  {step === 2 && <IdentityDocumentsStep />}
  {step === 3 && <BillingAddressStep />}
  {step === 4 && <PostalAddressStep />}
  {step === 5 && <ContactsStep />}
  {step === 6 && <PinAndPaymentsStep />}
  {step === 7 && <ConsentsStep />}
  {step === 8 && <AdditionalInfoStep />}
  {step === 9 && <SummaryStep />}
  
  <FormNavigation 
    onNext={handleNext}
    onPrev={handlePrev}
    onSubmit={handleSubmit}
  />
</ClientAddForm>
```

### CollapsibleSection.tsx

**Komponent dla ukrytych/rozwijanych sekcji:**

```tsx
<CollapsibleSection
  title="Więcej opcji"
  defaultCollapsed={true}
>
  {/* Ukryte pola */}
</CollapsibleSection>
```

### GusSearchButton.tsx

**Komponent przycisku GUS:**

```tsx
<GusSearchButton
  type="ten" | "regon" | "rbe"
  query={string}
  onSuccess={(data) => void}
  onError={(error) => void}
/>
```

### AddressForm.tsx

**Komponent formularza adresu:**

```tsx
<AddressForm
  address={Address}
  onChange={(address) => void}
  showGpsButton={true}
  showTeryt={boolean}
/>
```

---

## ✅ Checklist Implementacji

### Backend

- [ ] **Endpoint GUS API** - `GET /api/gus/search`
  - Wykorzystać istniejący `Utils::getGusRegonData()`
  - Zwracać dane w formacie JSON
  - Obsługa błędów (bad key, no data, etc.)

- [ ] **Rozbudowa endpointu `/api/clients` (POST)**
  - Dodać obsługę wszystkich pól z formularza LMS
  - Walidacja zgodna z LMS
  - Obsługa wielu adresów
  - Obsługa wielu kontaktów
  - Obsługa zgód (consents)
  - Obsługa flag klienta

- [ ] **Walidacja pól**
  - Sprawdzenie wymaganych pól dla osoby/firmy
  - Walidacja NIP, REGON, PESEL
  - Walidacja kodu pocztowego
  - Walidacja email, telefon

### Frontend

- [ ] **Redesign ClientAddWizard.tsx**
  - Podział na 9 kroków zgodnie z projektem
  - Wszystkie pola z oryginalnego formularza
  - Ukryte/rozwijane sekcje dla rzadko używanych pól

- [ ] **Komponent CollapsibleSection**
  - Sekcje zwijane/rozwijane
  - Animacja
  - Ikona wskaźnika

- [ ] **Komponent GusSearchButton**
  - Przycisk z ikoną
  - Loading state
  - Dialog wyboru (jeśli wiele wyników)
  - Auto-wypełnienie formularza

- [ ] **Komponent AddressForm**
  - Wszystkie pola adresu
  - Przycisk GPS
  - Walidacja kodu pocztowego
  - Auto-uzupełnianie (jeśli dostępne)

- [ ] **Komponent ContactsForm**
  - Lista kontaktów
  - Dodawanie/usuwanie kontaktów
  - Różne typy kontaktów

- [ ] **Komponent ConsentsForm**
  - Lista zgód
  - Radio buttons (Brak/Zgoda/Brak zgody)
  - Checkbox "Zaznacz wszystkie"

- [ ] **Walidacja formularza**
  - Walidacja po stronie klienta
  - Komunikaty błędów
  - Wymagane pola oznaczone *

- [ ] **Podsumowanie (Summary)**
  - Przegląd wszystkich danych
  - Możliwość edycji każdej sekcji
  - Wizualizacja hierarchiczna

---

## 🎯 Priorytety Implementacji

### 🔴 Wysoki Priorytet

1. **Endpoint GUS API** - Krytyczne dla firm
2. **Podstawowe pola** - Nazwa, typ, status, adres, kontakt
3. **Walidacja** - Zgodność z LMS
4. **Integracja GUS w formularzu** - Przyciski wyszukiwania

### 🟡 Średni Priorytet

5. **Wszystkie pola dokumentów** - PESEL, NIP, REGON, dokumenty
6. **Wiele adresów** - Adres rozliczeniowy, korespondencyjny, lokalizacje
7. **Wiele kontaktów** - Telefon, email, fax, etc.
8. **PIN i płatności** - Auto-generacja PIN, terminy płatności

### 🟢 Niski Priorytet

9. **Zgody** - Wszystkie typy zgód
10. **Pola opcjonalne** - Info, uwagi, notatki, memo
11. **Flagi i grupy** - Zaawansowane opcje
12. **Dywizje** - Jeśli używane

---

## 📝 Szczegółowa Lista Pól

### Pola Wymagane (Osoba Prywatna)

- `lastname` - Nazwisko
- `name` - Imię
- `status` - Status (domyślnie: 3 = Połączony)
- `pin` - PIN (auto-generowany)
- Adres rozliczeniowy:
  - `location_city_name` - Miasto
- Kontakt:
  - Telefon lub Email (przynajmniej jeden)

### Pola Wymagane (Firma)

- `lastname` - Nazwa firmy
- `status` - Status (domyślnie: 3 = Połączony)
- `pin` - PIN (auto-generowany)
- Adres rozliczeniowy:
  - `location_city_name` - Miasto
- Kontakt:
  - Telefon lub Email (przynajmniej jeden)

### Pola Opcjonalne (Osoba Prywatna)

- `ssn` - PESEL
- `ict` - Typ dokumentu
- `icn` - Numer dokumentu
- `icexpires` - Data ważności dokumentu
- `extid` - Identyfikator zewnętrzny
- `altname` - Nazwa alternatywna
- `origin` - Źródło
- `flags[]` - Flagi
- `divisionid` - Dywizja
- `group[]` - Grupy
- `paytime` - Termin płatności
- `paytype` - Typ płatności
- `cutoffstop` - Data zawieszenia odcięcia
- `info` - Informacje dodatkowe
- `message` - Uwagi
- `notes` - Notatki
- `documentmemo` - Memo dokumentów
- Zgody (consents)

### Pola Opcjonalne (Firma)

- `ten` - NIP
- `regon` - REGON
- `rbe` - Numer w rejestrze
- `rbename` - Nazwa organu rejestrującego
- `extid` - Identyfikator zewnętrzny
- `altname` - Nazwa alternatywna
- `origin` - Źródło
- `flags[]` - Flagi
- `divisionid` - Dywizja
- `group[]` - Grupy
- `paytime` - Termin płatności
- `paytype` - Typ płatności
- `cutoffstop` - Data zawieszenia odcięcia
- `info` - Informacje dodatkowe
- `message` - Uwagi
- `notes` - Notatki
- `documentmemo` - Memo dokumentów
- Zgody (consents)

---

## 🔄 Przepływ Integracji GUS

```mermaid
sequenceDiagram
    participant U as Użytkownik
    participant F as Frontend
    participant API as Backend API
    participant GUS as GUS API
    
    U->>F: Wpisuje NIP i klika "🔍 GUS"
    F->>API: GET /api/gus/search?type=ten&query=1234567890
    API->>GUS: Utils::getGusRegonData(TEN, "1234567890")
    GUS-->>API: Dane firmy
    API->>API: Przetworzenie danych
    API-->>F: JSON z danymi firmy
    F->>F: Jeśli wiele wyników → Dialog wyboru
    F->>F: Jeśli jeden wynik → Auto-wypełnienie
    F->>U: Formularz wypełniony
```

---

## 🎨 Przykładowy Layout Formularza

### Krok 1: Typ i Podstawowe Dane

```
┌─────────────────────────────────────┐
│  Typ klienta                        │
│  ○ Osoba prywatna  ● Firma         │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Nazwa firmy *                      │
│  [________________________]         │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Status                             │
│  [Połączony        ▼]               │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  [▼ Więcej opcji]                   │
│  ┌───────────────────────────────┐ │
│  │ Identyfikator zewnętrzny      │ │
│  │ Nazwa alternatywna             │ │
│  │ Flagi, Dywizja, Grupy         │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
```

### Krok 2: Dokumenty (Firma)

```
┌─────────────────────────────────────┐
│  NIP                                │
│  [1234567890]  [🔍 GUS]             │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  REGON                              │
│  [123456789]  [🔍 GUS]              │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  [▼ Rejestr]                        │
│  ┌───────────────────────────────┐ │
│  │ Numer w rejestrze            │ │
│  │ [KRS 123456]  [🔍 GUS]        │ │
│  │ Nazwa organu                 │ │
│  │ [Sąd Rejonowy...]            │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
```

---

## 🚀 Plan Implementacji

### Faza 1: Backend - GUS API (🔴 Wysoki)

1. Dodać endpoint `/api/gus/search`
2. Wykorzystać `Utils::getGusRegonData()`
3. Zwracać dane w formacie JSON
4. Obsługa błędów

### Faza 2: Backend - Rozbudowa POST /api/clients (🔴 Wysoki)

1. Dodać obsługę wszystkich pól
2. Walidacja zgodna z LMS
3. Obsługa wielu adresów
4. Obsługa wielu kontaktów
5. Obsługa zgód

### Faza 3: Frontend - Podstawowy Formularz (🔴 Wysoki)

1. Redesign ClientAddWizard na 9 kroków
2. Podstawowe pola (kroki 1-3)
3. Walidacja
4. Integracja GUS

### Faza 4: Frontend - Zaawansowane Funkcje (🟡 Średni)

1. Wiele adresów
2. Wiele kontaktów
3. PIN i płatności
4. Zgody

### Faza 5: Frontend - Pola Opcjonalne (🟢 Niski)

1. CollapsibleSection
2. Pola opcjonalne (info, uwagi, notatki)
3. Flagi i grupy
4. Podsumowanie z edycją

---

**Ostatnia aktualizacja:** 2025-01-27




