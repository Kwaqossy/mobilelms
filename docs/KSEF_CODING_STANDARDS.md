# Standardy Kodowania - Moduł KSeF

## Zasada Nadrzędna

Kod modułu KSeF **MUSI** być w 100% zgodny ze stylem kodowania LMS.

---

## Struktura Plików

```
lms/lib/
├── LMSManagers/
│   ├── LMSKSeFManager.php            # Główny manager
│   └── LMSKSeFManagerInterface.php   # Interfejs
└── KSEF/
    ├── KSeFInvoiceMapper.php         # Mapowanie LMS → FA(3)
    └── KSeFException.php             # Wyjątki

lms/modules/
├── ksef.php                          # Dashboard KSeF
├── ksefsend.php                      # Wysyłanie faktur
└── ksefstatus.php                    # Status faktur

lms/templates/default/ksef/
├── ksefstatus.html
└── ksefsend.html

lms/bin/
├── lms-ksef-sync.php
└── lms-ksef-send.php
```

---

## Wzorce Kodowania

### Manager Class (LMSKSeFManager)

```php
<?php

/*
 * LMS version 1.11-git
 *
 *  (C) Copyright 2001-2025 LMS Developers
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License Version 2 as
 *  published by the Free Software Foundation.
 */

/**
 * LMSKSeFManager
 *
 * Zarządzanie integracją z Krajowym Systemem e-Faktur
 */
class LMSKSeFManager extends LMSManager implements LMSKSeFManagerInterface
{
    /**
     * Wysyła fakturę do KSeF
     *
     * @param int $docid ID dokumentu (faktury)
     * @return array Wynik operacji ['success' => bool, 'refnumber' => string]
     * @throws Exception W przypadku błędu
     */
    public function sendInvoice($docid)
    {
        // Pobierz dane faktury
        $invoice = $this->db->GetRow(
            'SELECT d.*, kd.token AS kseftoken
            FROM documents d
            LEFT JOIN ksefdivisions kd ON kd.divisionid = d.divisionid
            WHERE d.id = ?',
            array($docid)
        );

        if (empty($invoice)) {
            throw new Exception(trans('Invoice not found'));
        }

        if (empty($invoice['kseftoken'])) {
            throw new Exception(trans('KSeF token not configured for division'));
        }

        // Implementacja wysyłki...
        
        // Logowanie
        if ($this->syslog) {
            $args = array(
                SYSLOG::RES_DOC => $docid,
                'action' => 'ksef_send',
            );
            $this->syslog->AddMessage(SYSLOG::RES_DOC, SYSLOG::OPER_UPDATE, $args);
        }
        
        return $result;
    }

    /**
     * Pobiera status faktury z KSeF
     *
     * @param int $docid ID dokumentu
     * @return array Status ['status' => int, 'ksefnumber' => string|null]
     */
    public function getInvoiceStatus($docid)
    {
        return $this->db->GetRow(
            'SELECT * FROM ksefdocuments WHERE docid = ?',
            array($docid)
        );
    }

    /**
     * Pobiera token KSeF dla oddziału
     *
     * @param int $divisionid ID oddziału
     * @return string|null Token lub null
     */
    public function getKSeFToken($divisionid)
    {
        return $this->db->GetOne(
            'SELECT token FROM ksefdivisions WHERE divisionid = ?',
            array($divisionid)
        );
    }
}
```

### Interface

```php
<?php

interface LMSKSeFManagerInterface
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

### Moduł PHP

```php
<?php

/*
 * LMS version 1.11-git
 *
 *  (C) Copyright 2001-2025 LMS Developers
 */

// Sprawdzenie uprawnień
$access = AccessRights::getInstance();
if (!$access->checkAccess('ksef_manage')) {
    $SMARTY->display('noaccess.html');
    die;
}

$layout['pagetitle'] = trans('KSeF Status');

// Pobierz listę faktur z KSeF
$ksefManager = new LMSKSeFManager($DB, $AUTH, $SYSLOG);

$invoices = $DB->GetAll(
    'SELECT d.id, d.fullnumber, d.cdate, d.customerid,
        c.name AS customername,
        kd.status, kd.ksefnumber, kd.refnumber
    FROM documents d
    JOIN ksefdocuments kd ON kd.docid = d.id
    LEFT JOIN customers c ON c.id = d.customerid
    ORDER BY d.cdate DESC'
);

$SMARTY->assign('invoices', $invoices);
$SMARTY->display('ksef/ksefstatus.html');
```

### Szablon Smarty

```smarty
{extends file="default/layout.html"}

{block name="content"}
<div class="box-header">
    <h3>{trans("KSeF Status")}</h3>
</div>

<div class="box-content">
    <table class="tableview">
        <thead>
            <tr>
                <th>{trans("Invoice")}</th>
                <th>{trans("Customer")}</th>
                <th>{trans("Date")}</th>
                <th>{trans("KSeF Number")}</th>
                <th>{trans("Status")}</th>
                <th>{trans("Actions")}</th>
            </tr>
        </thead>
        <tbody>
            {foreach $invoices as $invoice}
            <tr>
                <td>{$invoice.fullnumber}</td>
                <td>{$invoice.customername}</td>
                <td>{$invoice.cdate|date_format:"%Y-%m-%d"}</td>
                <td>{$invoice.ksefnumber|default:"-"}</td>
                <td>
                    {if $invoice.status == 0}
                        <span class="badge badge-warning">{trans("Pending")}</span>
                    {elseif $invoice.status == 1}
                        <span class="badge badge-info">{trans("Sent")}</span>
                    {elseif $invoice.status == 2}
                        <span class="badge badge-success">{trans("Accepted")}</span>
                    {else}
                        <span class="badge badge-danger">{trans("Error")}</span>
                    {/if}
                </td>
                <td>
                    {if $invoice.ksefnumber}
                    <a href="?m=ksefupo&id={$invoice.id}" title="{trans("Download UPO")}">
                        {icon name="download"}
                    </a>
                    {/if}
                </td>
            </tr>
            {/foreach}
        </tbody>
    </table>
</div>
{/block}
```

---

## Konwencje Nazewnictwa

### Zgodne z LMS:

| Element | Konwencja | Przykład |
|---------|-----------|----------|
| Klasa Manager | `LMS` + PascalCase + `Manager` | `LMSKSeFManager` |
| Interfejs | `LMS` + PascalCase + `ManagerInterface` | `LMSKSeFManagerInterface` |
| Metoda Get | `get` + PascalCase lub `Get` + PascalCase | `getKSeFToken()`, `GetInvoiceStatus()` |
| Metoda akcji | camelCase | `sendInvoice()`, `syncInvoiceStatuses()` |
| Zmienna | camelCase | `$ksefToken`, `$invoiceData` |
| Stała | UPPER_SNAKE_CASE | `KSEF_STATUS_PENDING` |
| Moduł PHP | lowercase | `ksefsend.php`, `ksefstatus.php` |
| Szablon | lowercase | `ksef/ksefstatus.html` |

---

## Stałe Statusów

```php
// W odpowiednim pliku konfiguracyjnym lub klasie
define('KSEF_STATUS_PENDING', 0);      // Oczekuje na wysłanie
define('KSEF_STATUS_SENT', 1);         // Wysłane, oczekuje na UPO
define('KSEF_STATUS_ACCEPTED', 2);     // Zaakceptowane przez KSeF
define('KSEF_STATUS_ERROR', 3);        // Błąd
define('KSEF_STATUS_CANCELLED', 4);    // Anulowane
```

---

## Obsługa Błędów

```php
// ✅ DOBRE - zgodne z LMS
try {
    $result = $ksefManager->sendInvoice($docid);
} catch (Exception $e) {
    // Loguj błąd
    error_log('KSeF Error: ' . $e->getMessage());
    
    // Zapisz status błędu w DB
    $DB->Execute(
        'UPDATE ksefdocuments SET status = ?, statusdescription = ? WHERE docid = ?',
        array(KSEF_STATUS_ERROR, $e->getMessage(), $docid)
    );
    
    // Wyświetl użytkownikowi
    $error['ksef'] = trans('Failed to send invoice to KSeF: $a', $e->getMessage());
}
```

---

## Formatowanie

- **Indentacja:** 4 spacje (NIE tabs)
- **Nawiasy:** PSR-12 style (otwierający w tej samej linii dla funkcji)
- **Długość linii:** Max 120 znaków
- **Encoding:** UTF-8 bez BOM

---

## Checklist przed Commitem

- [ ] Klasy dziedziczą z `LMSManager`
- [ ] Używam `$this->db` zamiast `$DB` w klasach
- [ ] DocBlocks dla wszystkich public metod
- [ ] Obsługa błędów przez try-catch
- [ ] Logowanie przez `$this->syslog`
- [ ] Tłumaczenia przez `trans()`
- [ ] Sprawdzenie uprawnień w modułach
- [ ] 4 spacje wcięcia, nie tabs
