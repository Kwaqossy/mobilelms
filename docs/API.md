# 🔌 Dokumentacja API

## 📋 Przegląd

RESTful API dla aplikacji mobilnej LMS. Wszystkie endpointy (oprócz `/api/login`) wymagają autoryzacji JWT.

**Base URL:** `https://lms.kobas.pl/api`  
**Content-Type:** `application/json`  
**Authorization:** `Bearer <token>`

**Uwaga:** Frontend PWA działa na `https://mobilelms.kobas.pl` i komunikuje się z API na `https://lms.kobas.pl/api`.

---

## 🔐 Autoryzacja

### Login

**POST** `/api/login`

Autentykuje użytkownika i zwraca JWT token.

**Request:**
```json
{
  "username": "kwaq",
  "password": "haslo123"
}
```

**Response (200):**
```json
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "user": {
    "id": 1,
    "username": "kwaq",
    "login": "kwaq"
  }
}
```

**Response (400/401):**
```json
{
  "error": "Wrong password or login."
}
```

**Uwaga:** Token jest ważny przez **1 godzinę**. Po wygaśnięciu należy zalogować się ponownie.

---

## 📊 Dashboard

### Statystyki dashboardu

**GET** `/api/dashboard/stats`

Pobiera statystyki dla dashboardu: zgłoszenia, węzły, klienci oraz pilne zadania.

**Request:**
```bash
GET /api/dashboard/stats
Authorization: Bearer <token>
```

**Response (200):**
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
    },
    {
      "type": "node",
      "id": 45,
      "name": "Router główny",
      "customername": "Jan Kowalski"
    }
  ]
}
```

**Response (401):**
```json
{
  "error": "Unauthorized: Token expired"
}
```

**Uwaga:** Endpoint wykorzystuje istniejące metody LMS:
- `RTStats()` - statystyki zgłoszeń
- `CustomerStats()` - statystyki klientów
- `NodeStats()` - statystyki węzłów

Pilne zadania obejmują:
- Zgłoszenia z deadline w ciągu 24h
- Węzły z ostrzeżeniem (warning = 1)

---

## 🔍 GUS API

### Wyszukiwanie w GUS

**GET** `/api/gus/search`

Wyszukuje dane firmy/osoby w bazie GUS REGON na podstawie NIP, REGON lub numeru rejestru.

**Query Parameters:**
- `type` (string, wymagane) - Typ wyszukiwania: `ten` (NIP), `regon` (REGON), `rbe` (numer rejestru)
- `query` (string, wymagane) - Wartość do wyszukania (NIP, REGON lub numer rejestru)

**Request:**
```bash
GET /api/gus/search?type=ten&query=1234567890
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "lastname": "Nazwa firmy sp. z o.o.",
      "name": "",
      "rbename": "Sąd Rejonowy",
      "rbe": "KRS 123456",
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
  ],
  "count": 1
}
```

**Response (404):**
```json
{
  "warning": "No data found in REGON database"
}
```

**Response (500):**
```json
{
  "error": "Bad REGON API user key. Check phpui.gusapi_key in lms.ini"
}
```

**Uwaga:** 
- Wymaga skonfigurowanego klucza GUS API w `lms.ini`: `phpui.gusapi_key`
- Jeśli zwróconych jest wiele wyników (np. wiele lokalizacji), wszystkie są zwracane w tablicy `data`
- Funkcja wykorzystuje `Utils::getGusRegonData()` z LMS

**Przykład użycia w frontend:**
```typescript
const result = await api.searchGus('ten', '1234567890');
if (result.success && result.data.length > 0) {
  // Auto-wypełnienie formularza danymi z GUS
  setFormData({
    lastname: result.data[0].lastname,
    taxid: result.data[0].ten,
    regon: result.data[0].regon,
    // ...
  });
}
```

---

## 👥 Klienci

### Lista klientów

**GET** `/api/clients`

Pobiera listę klientów z opcjonalnym wyszukiwaniem i paginacją.

**Query Parameters:**
- `search` (string, opcjonalne) - Wyszukiwana fraza (nazwa, adres, NIP)
- `page` (int, opcjonalne, domyślnie 1) - Numer strony
- `limit` (int, opcjonalne, domyślnie 20) - Liczba wyników na stronę

**Request:**
```bash
GET /api/clients?search=kowalski&page=1
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": "123",
    "name": "Jan",
    "lastname": "Kowalski",
    "customername": "Kowalski Jan",
    "status": "3",
    "ssn": "",
    "taxid": "1234567890",
    "regon": "",
    "deleted": "0"
  }
]
```

**Response (401):**
```json
{
  "error": "Unauthorized: Token expired"
}
```

---

### Szczegóły klienta

**GET** `/api/clients/{id}`

Pobiera szczegóły klienta wraz z adresami i kontaktami.

**Request:**
```bash
GET /api/clients/123
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "id": 123,
  "name": "Jan",
  "lastname": "Kowalski",
  "status": 3,
  "addresses": [
    {
      "id": 1,
      "street": "ul. Testowa",
      "house": "1",
      "flat": "2",
      "zip": "00-000",
      "city": "Warszawa",
      "longitude": "21.0122",
      "latitude": "52.2297"
    }
  ],
  "contacts": [
    {
      "type": "phone",
      "contact": "+48123456789"
    },
    {
      "type": "email",
      "contact": "jan@example.com"
    }
  ]
}
```

---

### Edycja klienta

**PUT** `/api/clients/{id}`

Aktualizuje dane klienta (podstawowe, adresy, kontakty).

**Request:**
```json
{
  "name": "Jan",
  "lastname": "Kowalski",
  "status": 3,
  "type": 0,
  "ssn": "12345678901",
  "address": {
    "street": "ul. Nowa",
    "house": "10"
    // ... inne pola adresu
  },
  "contacts": [
    // ... opcjonalnie lista kontaktów do aktualizacji
  ]
}
```

**Response (200):**
```json
{
  "id": 123,
  "success": true
}
```

---

### Dodawanie klienta

**POST** `/api/clients`

Tworzy nowego klienta z pełną obsługą wszystkich pól zgodnie z oryginalnym formularzem LMS.

**Request (podstawowy - backward compatible):**
```json
{
  "name": "Jan",
  "lastname": "Kowalski",
  "type": 0,  // 0 = osoba prywatna, 1 = firma
  "status": 3,
  "address": {
    "street": "ul. Testowa",
    "house": "1",
    "flat": "2",
    "zip": "00-000",
    "city": "Warszawa",
    "longitude": "21.0122",
    "latitude": "52.2297"
  },
  "phone": "+48123456789",
  "email": "jan@example.com"
}
```

**Request (pełny - wszystkie pola):**
```json
{
  "name": "Jan",
  "lastname": "Kowalski",
  "altname": "Nazwa alternatywna",
  "type": 0,
  "status": 3,
  "origin": 1,
  "divisionid": 1,
  "flags": [1, 2],
  "group": [1, 2],
  "extids": [{"serviceproviderid": 0, "extid": "EXT123"}],
  
  // Dokumenty tożsamości (osoba prywatna)
  "ssn": "12345678901",
  "ict": 1,
  "icn": "ABC123456",
  "icexpires": 1735689600,
  
  // Dokumenty tożsamości (firma)
  "taxid": "1234567890",
  "regon": "123456789",
  "rbe": "KRS 123456",
  "rbename": "Sąd Rejonowy",
  
  // Adresy (można wiele)
  "addresses": [
    {
      "location_address_type": 1,  // 1 = BILLING_ADDRESS
      "location_street_name": "ul. Testowa",
      "location_house": "1",
      "location_flat": "2",
      "location_zip": "00-000",
      "location_city_name": "Warszawa",
      "location_state_name": "mazowieckie",
      "location_country_id": 1,
      "location_postoffice": "",
      "location_longitude": "21.0122",
      "location_latitude": "52.2297"
    },
    {
      "location_address_type": 0,  // 0 = POSTAL_ADDRESS
      "location_street_name": "ul. Korespondencyjna",
      "location_house": "10",
      "location_zip": "00-001",
      "location_city_name": "Warszawa",
      "location_country_id": 1
    }
  ],
  
  // Kontakty (można wiele)
  "contacts": [
    {"type": 4, "contact": "+48123456789", "name": "Telefon główny"},
    {"type": 8, "contact": "jan@example.com", "name": "Email"},
    {"type": 2, "contact": "+48123456790", "name": "Fax"}
  ],
  
  // PIN i płatności
  "pin": "123456",  // Opcjonalne - auto-generowany jeśli puste
  "paytime": 14,  // -1 = domyślny, 0, 7, 10, 14, 21, 30, 60, 90
  "paytype": 1,
  "cutoffstop": 0,
  "cutoffstopindefinitely": 0,
  
  // Zgody (consents)
  "consents": {
    "1": 1,  // Zgoda
    "2": 0,  // Brak zgody
    "3": -1  // Brak
  },
  
  // Pola opcjonalne
  "info": "Informacje dodatkowe",
  "notes": "Notatki",
  "message": "Uwagi",
  "documentmemo": "Memo dokumentów"
}
```

**Typy kontaktów:**
- `1` = CONTACT_MOBILE (telefon komórkowy)
- `2` = CONTACT_FAX
- `4` = CONTACT_LANDLINE (telefon stacjonarny)
- `8` = CONTACT_EMAIL
- `16` = CONTACT_INVOICES
- `256` = CONTACT_URL
- `512` = CONTACT_IM_GG
- `2048` = CONTACT_IM_SKYPE
- itd.

**Typy adresów:**
- `0` = POSTAL_ADDRESS (adres korespondencyjny)
- `1` = BILLING_ADDRESS (adres rozliczeniowy)
- `2` = LOCATION_ADDRESS (adres lokalizacji)
- `3` = DEFAULT_LOCATION_ADDRESS (domyślny adres lokalizacji)
- `4` = RECIPIENT_ADDRESS (adres odbiorcy)

**Response (201):**
```json
{
  "id": 123,
  "success": true
}
```

**Response (400):**
```json
{
  "error": "Name is required"
}
```

---

### Dodawanie kontaktu do klienta

**POST** `/api/clients/{id}/contacts`

Dodaje kontakt (telefon lub email) do istniejącego klienta.

**Request:**
```json
{
  "type": "phone",  // "phone" lub "email"
  "contact": "+48123456789"
}
```

**Response (201):**
```json
{
  "success": true,
  "id": 456
}
```

---

## 🖥️ Węzły (Nodes)

### Lista węzłów

**GET** `/api/nodes`

Pobiera listę węzłów sieciowych.

**Query Parameters:**
- `client_id` (int, opcjonalne) - Filtruj po ID klienta
- `network_id` (int, opcjonalne) - Filtruj po ID sieci
- `page` (int, opcjonalne) - Numer strony
- `limit` (int, opcjonalne) - Liczba wyników

**Request:**
```bash
GET /api/nodes?client_id=123
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Router główny",
    "ip": "192.168.1.1",
    "mac": "00:11:22:33:44:55",
    "customer_id": 123,
    "network_id": 1,
    "longitude": "21.0122",
    "latitude": "52.2297"
  }
]
```

---

### Szczegóły węzła

**GET** `/api/nodes/{id}`

Pobiera szczegóły węzła.

**Response (200):**
```json
{
  "id": 1,
  "name": "Router główny",
  "ip": "192.168.1.1",
  "mac": "00:11:22:33:44:55",
  "customer_id": 123,
  "network_id": 1,
  "longitude": "21.0122",
  "latitude": "52.2297"
}
```

---

### Edycja węzła

**PATCH** `/api/nodes/{id}`

Aktualizuje dane węzła (nazwa, IP, MAC, współrzędne GPS).

**Request:**
```json
{
  "name": "Router główny - zmieniony",
  "ip": "192.168.1.2",
  "mac": "00:11:22:33:44:66",
  "longitude": "21.0122",
  "latitude": "52.2297"
}
```

**Response (200):**
```json
{
  "success": true,
  "id": 1
}
```

---

### Dodawanie węzła do klienta

**POST** `/api/clients/{id}/nodes`

Dodaje nowy węzeł do klienta.

**Request:**
```json
{
  "name": "Router główny",
  "ip": "192.168.1.1",
  "mac": "00:11:22:33:44:55",
  "network_id": 1,
  "longitude": "21.0122",
  "latitude": "52.2297"
}
```

**Response (201):**
```json
{
  "id": 1,
  "success": true
}
```

---

## 🎫 Zgłoszenia (Tickets)

### Lista zgłoszeń

**GET** `/api/tickets`

Pobiera listę zgłoszeń z opcjonalnym filtrowaniem.

**Query Parameters:**
- `status` (int, opcjonalne) - Filtruj po statusie (1=nowe, 2=otwarte, 3=rozwiązane, 4=zamknięte)
- `queue_id` (int, opcjonalne) - Filtruj po kolejce
- `owner_id` (int, opcjonalne) - Filtruj po właścicielu
- `page` (int, opcjonalne) - Numer strony
- `limit` (int, opcjonalne) - Liczba wyników

**Request:**
```bash
GET /api/tickets?status=2&queue_id=1
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": 1,
    "subject": "Problem z internetem",
    "status": 2,
    "priority": 3,
    "queue_id": 1,
    "owner_id": 1,
    "created": "2025-01-27 10:00:00"
  }
]
```

---

### Szczegóły zgłoszenia

**GET** `/api/tickets/{id}`

Pobiera szczegóły zgłoszenia wraz z historią.

**Response (200):**
```json
{
  "id": 1,
  "subject": "Problem z internetem",
  "status": 2,
  "priority": 3,
  "queue_id": 1,
  "owner_id": 1,
  "customer_id": 123,
  "created": "2025-01-27 10:00:00",
  "history": [
    {
      "id": 1,
      "content": "Zgłoszenie utworzone",
      "created": "2025-01-27 10:00:00",
      "user": "kwaq"
    }
  ]
}
```

---

### Zmiana statusu zgłoszenia

**PATCH** `/api/tickets/{id}/status`

Zmienia status zgłoszenia.

**Request:**
```json
{
  "status": 3  // 1=nowe, 2=otwarte, 3=rozwiązane, 4=zamknięte
}
```

**Response (200):**
```json
{
  "success": true,
  "id": 1
}
```

---

## 🌐 Sieci (Networks)

### Lista sieci

**GET** `/api/networks`

Pobiera listę dostępnych sieci.

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Sieć główna",
    "address": "192.168.1.0/24"
  }
]
```

---

## 📊 Kolejki (Queues)

### Lista kolejek

**GET** `/api/queues`

Pobiera listę kolejek Request Tracker.

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Helpdesk",
    "description": "Główna kolejka zgłoszeń"
  }
]
```

---

## ❌ Błędy

### Format błędu

Wszystkie błędy zwracane są w formacie:

```json
{
  "error": "Opis błędu"
}
```

### Kody statusu HTTP

- **200** - Sukces
- **201** - Utworzono (POST)
- **400** - Błąd walidacji
- **401** - Nieautoryzowany (brak lub nieprawidłowy token)
- **404** - Nie znaleziono
- **500** - Błąd serwera

### Przykłady błędów

**401 Unauthorized:**
```json
{
  "error": "Unauthorized: Token expired"
}
```

**400 Bad Request:**
```json
{
  "error": "Name is required"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Database error: Connection failed"
}
```

---

## 💰 Taryfy i Zobowiązania

### Lista taryf

**GET** `/v1/tariffs`

Pobiera listę dostępnych taryf.

**Query Parameters:**
- `type` (int, opcjonalne) - Filtruj po typie usługi (1=Internet, 2=Telefonia, 3=TV, 4=Inne)

**Request:**
```bash
GET /v1/tariffs?type=1
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "tariffs": [
    {
      "id": 1,
      "name": "Internet Lite",
      "description": "Pakiet podstawowy",
      "value": 30.00,
      "gross_value": 36.90,
      "netvalue": 30.00,
      "netflag": 0,
      "currency": "PLN",
      "downrate": 128,
      "uprate": 64,
      "downceil": 128,
      "upceil": 64,
      "period": null,
      "type": 1,
      "datefrom": 0,
      "dateto": 0,
      "valid": true,
      "taxid": 1,
      "taxvalue": 23
    }
  ]
}
```

**Uwaga:** Prędkości (`downrate`, `uprate`, `downceil`, `upceil`) są w **kbps**.

---

### Lista zobowiązań klienta

**GET** `/v1/customers/{id}/assignments`

Pobiera listę zobowiązań przypisanych do klienta.

**Request:**
```bash
GET /v1/customers/123/assignments
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "assignments": [
    {
      "id": 1,
      "tariffid": 2,
      "tariff_name": "Internet Standard",
      "tariff_type": 1,
      "downrate": 256,
      "uprate": 128,
      "value": 60.00,
      "gross_value": 73.80,
      "currency": "PLN",
      "period": 3,
      "period_name": "monthly",
      "at": 0,
      "datefrom": 0,
      "dateto": 0,
      "suspended": false,
      "invoice": 0,
      "settlement": 0,
      "note": "",
      "nodes": [1, 2]
    }
  ]
}
```

**Okresy rozliczeniowe:**
- `1` = kwartalnie (quarterly)
- `2` = rocznie (yearly)
- `3` = miesięcznie (monthly)
- `4` = jednorazowo (disposable)
- `5` = ciągłe (continuous)

---

### Dodawanie zobowiązania

**POST** `/v1/customers/{id}/assignments`

Tworzy nowe zobowiązanie dla klienta.

**Request:**
```json
{
  "tariffid": 1,
  "period": 3,
  "at": 0,
  "datefrom": 0,
  "dateto": 0,
  "taxid": 1,
  "invoice": 0,
  "settlement": 0,
  "suspended": 0,
  "nodes": [],
  "note": "Zobowiązanie dodane przez PWA"
}
```

**Pola wymagane:**
- `tariffid` (int lub null dla "tariffless liability")
- `taxid` (int) - ID stawki VAT

**Pola opcjonalne:**
- `value` (float) - nadpisana cena (jeśli null, użyta z taryfy)
- `netflag` (int) - czy cena netto (0=brutto, 1=netto)
- `period` (int) - domyślnie 3 (monthly)
- `at` (int) - dzień miesiąca wystawienia faktury (0 = ostatni dzień)
- `datefrom` (timestamp) - data rozpoczęcia (0 = teraz)
- `dateto` (timestamp) - data zakończenia (0 = bez końca)
- `invoice` (int) - czy generować fakturę
- `settlement` (int) - rozliczenie na początek okresu
- `suspended` (int) - czy zawieszone
- `nodes` (array) - IDs węzłów do powiązania
- `note` (string) - notatka
- `paytime` (int) - termin płatności w dniach
- `paytype` (int) - sposób płatności
- `count` (float) - ilość (domyślnie 1)

**Response (201):**
```json
{
  "success": true,
  "assignment_id": 15,
  "message": "Zobowiązanie dodane pomyślnie"
}
```

**Response (400):**
```json
{
  "error": "Tax ID is required"
}
```

**Response (404):**
```json
{
  "error": "Customer not found"
}
```

---

## 🔄 Rate Limiting

**Obecnie:** Brak rate limitingu (do implementacji - zobacz [TODO.md](./TODO.md))

**Planowane:** 100 requestów/minutę na użytkownika

---

## 📝 Uwagi

1. **JWT Token:** Token jest ważny przez 1 godzinę. Po wygaśnięciu należy zalogować się ponownie.

2. **Paginacja:** Domyślnie 20 wyników na stronę. Maksymalnie 100.

3. **Walidacja:** Wszystkie wymagane pola są walidowane po stronie backendu.

4. **Transakcje:** Operacje tworzenia klienta z węzłem są wykonywane w transakcji (all-or-nothing).

5. **Uprawnienia:** LMS automatycznie sprawdza uprawnienia użytkownika przez `LMSCustomerManager`, `LMSNodeManager`, etc.

---

## 🧪 Przykłady użycia

### cURL

```bash
# Login
TOKEN=$(curl -s -X POST https://lms.kobas.pl/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"kwaq","password":"haslo"}' \
  | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# Pobierz klientów
curl -H "Authorization: Bearer $TOKEN" \
  https://lms.kobas.pl/api/clients

# Dodaj klienta
curl -X POST https://lms.kobas.pl/api/clients \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jan",
    "lastname": "Kowalski",
    "address": {
      "street": "ul. Testowa",
      "house": "1",
      "zip": "00-000",
      "city": "Warszawa"
    }
  }'
```

### JavaScript/TypeScript

```typescript
// services/api.ts
const token = localStorage.getItem('jwt_token');

const response = await fetch('/api/clients', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const clients = await response.json();
```

---

**Ostatnia aktualizacja:** 2025-01-27

