# Dokumentacja Referencyjna LMS dla Aplikacji Mobilnej

## Cel Dokumentu

Referencja dla techników tworzących aplikację mobilną. Zawiera informacje o strukturze bazy danych, statusach i mechanizmach LMS potrzebnych w terenie.

**Pełna dokumentacja API:** [API.md](./API.md)

---

## Struktura Bazy Danych

### Tabela `customers` - Klienci

| Pole | Typ | Opis |
|------|-----|------|
| `id` | INT(11) | ID klienta (PRIMARY KEY) |
| `name` | VARCHAR(128) | Imię |
| `lastname` | VARCHAR(128) | Nazwisko |
| `status` | SMALLINT | Status klienta (patrz niżej) |
| `type` | SMALLINT | 0 = osoba prywatna, 1 = firma |
| `ten` | VARCHAR(50) | NIP (dla firm) |
| `ssn` | VARCHAR(50) | PESEL (dla osób) |
| `deleted` | TINYINT(1) | 0 = aktywny, 1 = usunięty |

#### Statusy Klientów

```php
CSTATUS_INTERESTED = 1      // Zainteresowany
CSTATUS_WAITING = 2         // Oczekujący
CSTATUS_CONNECTED = 3       // Podłączony (AKTYWNY)
CSTATUS_DISCONNECTED = 4    // Rozłączony
CSTATUS_DEBT_COLLECTION = 5 // Windykacja
```

**Dla aplikacji:** Status `3` = aktywny klient z usługą.

---

### Tabela `nodes` - Komputery/Urządzenia Klientów

| Pole | Typ | Opis |
|------|-----|------|
| `id` | INT(11) | ID komputera (PRIMARY KEY) |
| `name` | VARCHAR(32) | Nazwa komputera |
| `ownerid` | INT(11) | ID klienta (FK → customers.id) |
| `ipaddr` | INT UNSIGNED | Adres IP (binarny, użyj `INET_NTOA()`) |
| `netid` | INT(11) | ID sieci (FK → networks.id) |
| `lastonline` | INT | Unix timestamp ostatniej aktywności |
| `warning` | TINYINT(1) | Flaga powiadomienia (Notice) |
| `access` | TINYINT(1) | 1 = dostęp włączony, 0 = zablokowany |
| `longitude` | DECIMAL(10,6) | GPS - długość geograficzna |
| `latitude` | DECIMAL(10,6) | GPS - szerokość geograficzna |

#### Stany Komputera

| Pole | Wartość | Znaczenie |
|------|---------|-----------|
| `access` | 1 | Komputer podłączony (connected) - ma dostęp do sieci |
| `access` | 0 | Komputer odłączony (disconnected) - zablokowany dostęp |
| `warning` | 1 | **Powiadomienie włączone** - klient widzi komunikat (np. o płatności) |
| `warning` | 0 | Brak powiadomienia |
| `lastonline` | timestamp | Ostatnia aktywność - do określenia online/offline |

**Uwaga o `warning`:** To jest mechanizm "Notice" w LMS - służy do wyświetlania komunikatów klientom (np. przypomnienie o płatności). NIE oznacza problemu technicznego. W interfejsie LMS nazywa się "Notices" / "Powiadomienia".

#### Status Online/Offline

Komputer jest **online** jeśli `lastonline` jest w ciągu ostatnich 15 minut:

```sql
CASE
    WHEN lastonline > UNIX_TIMESTAMP() - 900 THEN 'online'
    WHEN lastonline = 0 THEN 'never'
    ELSE 'offline'
END AS online_status
```

---

### Tabela `networks` - Sieci

| Pole | Typ | Opis |
|------|-----|------|
| `id` | INT(11) | ID sieci |
| `name` | VARCHAR(128) | Nazwa sieci |
| `address` | INT UNSIGNED | Adres sieci (binarny) |
| `mask` | VARCHAR(16) | Maska podsieci |
| `disabled` | TINYINT(1) | 1 = wyłączona |

---

### Tabela `macs` - Adresy MAC

| Pole | Typ | Opis |
|------|-----|------|
| `mac` | VARCHAR(17) | Adres MAC (format: "00:11:22:33:44:55") |
| `nodeid` | INT(11) | ID komputera (FK → nodes.id) |

Jeden komputer może mieć wiele adresów MAC.

---

### Tabela `addresses` - Adresy

| Pole | Typ | Opis |
|------|-----|------|
| `id` | INT(11) | ID adresu |
| `street` | VARCHAR(255) | Ulica |
| `house` | VARCHAR(20) | Numer domu |
| `flat` | VARCHAR(20) | Numer mieszkania |
| `zip` | VARCHAR(10) | Kod pocztowy |
| `city` | VARCHAR(100) | Miasto |

Powiązane z klientami przez tabelę `customer_addresses`.

---

### Tabela `customercontacts` - Kontakty

| Pole | Typ | Opis |
|------|-----|------|
| `customerid` | INT(11) | ID klienta |
| `contact` | VARCHAR(255) | Wartość (telefon, email) |
| `type` | INT(11) | Typ kontaktu |

#### Typy Kontaktów

```php
CONTACT_MOBILE = 1        // Telefon komórkowy
CONTACT_FAX = 2           // Fax
CONTACT_LANDLINE = 4      // Telefon stacjonarny
CONTACT_EMAIL = 8         // Email
CONTACT_INVOICES = 16     // Kontakt do faktur
```

---

## Relacje

```
customers
  ├── customer_addresses → addresses
  ├── customercontacts
  └── nodes
       ├── macs
       └── → networks (przez netid)
```

---

## Przykładowe Zapytania SQL

### Komputery klienta z pełnym statusem

```sql
SELECT
    n.id,
    n.name,
    INET_NTOA(n.ipaddr) AS ip_address,
    (SELECT mac FROM macs WHERE nodeid = n.id LIMIT 1) AS mac,
    n.lastonline,
    CASE
        WHEN n.lastonline > UNIX_TIMESTAMP() - 900 THEN 'online'
        WHEN n.lastonline = 0 THEN 'never'
        ELSE 'offline'
    END AS online_status,
    CASE WHEN n.access = 1 THEN 'connected' ELSE 'disconnected' END AS access_status,
    n.warning AS notice_enabled,
    n.longitude,
    n.latitude
FROM nodes n
WHERE n.ownerid = ?
  AND n.deleted = 0
ORDER BY n.name;
```

### Aktywni klienci z liczbą komputerów online

```sql
SELECT
    c.id,
    CONCAT(c.lastname, ' ', c.name) AS customername,
    c.status,
    COUNT(n.id) AS computers_count,
    SUM(CASE WHEN n.lastonline > UNIX_TIMESTAMP() - 900 THEN 1 ELSE 0 END) AS online_count
FROM customers c
LEFT JOIN nodes n ON c.id = n.ownerid AND n.deleted = 0
WHERE c.deleted = 0 AND c.status = 3
GROUP BY c.id
ORDER BY c.lastname, c.name;
```

### Statystyki węzłów (jak NodeStats w LMS)

```sql
SELECT
    COUNT(*) AS total,
    SUM(CASE WHEN access = 1 THEN 1 ELSE 0 END) AS connected,
    SUM(CASE WHEN access = 0 THEN 1 ELSE 0 END) AS disconnected,
    SUM(CASE WHEN lastonline > UNIX_TIMESTAMP() - 900 THEN 1 ELSE 0 END) AS online,
    SUM(CASE WHEN warning = 1 THEN 1 ELSE 0 END) AS with_notice
FROM vnodes
WHERE ownerid > 0;
```

---

## Ważne Uwagi Techniczne

1. **Adresy IP** są przechowywane jako INT (binarnie):
   - Odczyt: `INET_NTOA(ipaddr)` → "192.168.1.100"
   - Zapis: `INET_ATON('192.168.1.100')` → INT

2. **Timestamps** - wszystkie daty w formacie Unix timestamp

3. **Soft Delete** - zawsze sprawdzaj `deleted = 0`

4. **Nie modyfikuj tabel bezpośrednio** - używaj API lub managerów LMS

5. **Próg online** (15 min / 900s) może być konfigurowalny w LMS

---

## Powiązana Dokumentacja

- **[API.md](./API.md)** - Pełna dokumentacja REST API
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Architektura systemu
- **[DASHBOARD.md](./DASHBOARD.md)** - Dokumentacja dashboardu

---

**Ostatnia aktualizacja:** 2025-12-16
