# 📋 Integracja KSeF z LMS

## Przegląd

Krajowy System e-Faktur (KSeF) to platforma Ministerstwa Finansów do wystawiania i przechowywania faktur ustrukturyzowanych.

**Harmonogram:**
- Od **01.02.2026** - obowiązkowy dla dużych podatników
- Od **01.04.2026** - obowiązkowy dla wszystkich

---

## Architektura Integracji

```
┌─────────────────┐     ┌────────────────────┐     ┌──────────────┐
│   LMS Modules   │────▶│  LMSKSeFManager    │────▶│   KSeF API   │
│  (invoice.php)  │     │  (PHP wrapper)     │     │  (MF.gov.pl) │
└─────────────────┘     └────────────────────┘     └──────────────┘
         │                       │
         │                       ▼
         │              ┌────────────────────┐
         └─────────────▶│   ksefdocuments    │
                        │   ksefdivisions    │
                        └────────────────────┘
```

---

## Struktura Bazy Danych

### Tabela `ksefdivisions`
Przechowuje tokeny autoryzacyjne KSeF per oddział.

| Kolumna | Typ | Opis |
|---------|-----|------|
| divisionid | int(11) | FK do `divisions.id` |
| token | varchar(70) | Token autoryzacyjny KSeF (64 znaki hex) |

### Tabela `ksefdocuments`
Przechowuje status wysłanych faktur.

| Kolumna | Typ | Opis |
|---------|-----|------|
| docid | int(11) | FK do `documents.id` |
| refnumber | varchar(40) | Reference number sesji |
| elemrefnumber | varchar(40) | Reference number faktury |
| ksefnumber | varchar(40) | Numer KSeF faktury (np. 1234567890-20251223-ABCDEF123456-01) |
| status | smallint | Status: 0=oczekuje, 1=wysłane, 2=zaakceptowane, 3=błąd |
| statusdescription | text | Opis błędu (jeśli wystąpił) |
| hash | varchar(130) | Hash faktury |

---

## Komponenty PHP

### LMSKSeFManager
Główny manager obsługujący operacje KSeF.

**Lokalizacja:** `lms/lib/LMSManagers/LMSKSeFManager.php`

```php
class LMSKSeFManager extends LMSManager implements LMSKSeFManagerInterface
{
    public function sendInvoice($docid);
    public function sendInvoices(array $docids);
    public function getInvoiceStatus($docid);
    public function syncInvoiceStatuses();
    public function downloadUPO($docid);
    public function generateQRCode($docid);
    public function getKSeFToken($divisionid);
}
```

### LMSKSeFManagerInterface
Interfejs definiujący kontrakt.

**Lokalizacja:** `lms/lib/LMSManagers/LMSKSeFManagerInterface.php`

---

## Konfiguracja

### Token KSeF w Oddziale
1. Przejdź do: **Konfiguracja → Oddziały**
2. Wybierz oddział → **Edytuj**
3. W polu **„Token KSeF"** wpisz 64-znakowy token hex
4. Zapisz

### lms.ini (opcjonalne)
```ini
[ksef]
; Środowisko: test lub prod
environment = test

; Automatyczna synchronizacja statusów (minuty)
sync_interval = 60

; Logowanie szczegółowe
debug = false
```

---

## Moduły

### /modules/ksefstatus.php
Panel statusu KSeF.

**Uprawnienia:** `ksef_manage`

**Funkcje:**
- Lista faktur wysłanych do KSeF
- Statusy i numery KSeF
- Pobieranie UPO
- Ręczna synchronizacja

### /modules/ksefsend.php
Wysyłanie faktur do KSeF.

**Uprawnienia:** `ksef_send`

---

## Skrypty CLI

### lms-ksef-sync.php
Synchronizacja statusów faktur z KSeF.

```bash
# Uruchomienie ręczne
php /var/www/html/lms/lms/bin/lms-ksef-sync.php

# Cron (co godzinę)
0 * * * * php /var/www/html/lms/lms/bin/lms-ksef-sync.php
```

### lms-ksef-send.php
Masowe wysyłanie faktur.

```bash
# Wszystkie niewysłane faktury
php /var/www/html/lms/lms/bin/lms-ksef-send.php

# Konkretne faktury
php /var/www/html/lms/lms/bin/lms-ksef-send.php --ids=123,456,789
```

---

## API KSeF

### Środowiska

| Środowisko | URL |
|------------|-----|
| Testowe | `https://ksef-test.mf.gov.pl/api/v2/` |
| Produkcyjne | `https://ksef.mf.gov.pl/api/v2/` |

### Dokumentacja API
- [Oficjalna dokumentacja KSeF 2.0](https://ksef-test.mf.gov.pl/docs/v2/)
- [Portal wsparcia dla integratorów](https://ksef.podatki.gov.pl/ksef-na-okres-obligatoryjny/wsparcie-dla-integratorow)

---

## Schemat Faktury FA(3)

Od 01.02.2026 obowiązuje schemat FA(3).

**Kluczowe pola:**
| Pole FA(3) | Źródło LMS | Opis |
|------------|------------|------|
| `P_1` | `documents.cdate` | Data wystawienia |
| `P_2` | `documents.fullnumber` | Numer faktury |
| `P_11` | `invoicecontents.value` | Wartość netto |
| `P_12` | `taxes.value` | Stawka VAT |
| `NrEwidencyjny` | `documents.ten` | NIP nabywcy |

---

## Troubleshooting

### Błąd: „Invalid token format"
Token KSeF musi mieć dokładnie 64 znaki heksadecymalne (0-9, A-F).

### Błąd: „Session authorization failed"
1. Sprawdź czy token jest prawidłowy
2. Sprawdź czy token nie wygasł
3. Upewnij się, że używasz właściwego środowiska (test/prod)

### Błąd: „Invoice validation failed"
Struktura XML nie jest zgodna ze schematem FA(3). Sprawdź logi w `/var/log/apache2/error.log`.

---

## Zależności

- **PHP 8.1+** (wymagane przez n1ebieski/ksef-php-client)
- **Biblioteka:** `composer require n1ebieski/ksef-php-client`
- **OpenSSL** (szyfrowanie)

---

## Linki

- [Schemat FA(3) - PDF](https://www.gov.pl/web/finanse/krajowy-system-e-faktur)
- [GitHub: ksef-php-client](https://github.com/n1ebieski/ksef-php-client)
- [Aplikacja Podatnika KSeF](https://ksef.mf.gov.pl/)
