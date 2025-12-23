<?php

$layout['pagetitle'] = trans('KSeF Integration');

if (!ConfigHelper::checkPrivilege('financial_operations')) {
    $SMARTY->display('noaccess.html');
    die();
}

require_once(LIB_DIR . '/LMSManagers/LMSKSeFManager.php');
$ksefManager = new LMSKSeFManager($DB, $AUTH, $SYSLOG);

if (isset($_GET['action'])) {
    switch ($_GET['action']) {
        case 'download_upo':
            $docid = intval($_GET['id']);
            // TODO: Implementacja pobierania UPO w managerze i tutaj obsługa nagłówków HTTP
            die('UPO download not implemented yet');
            break;
    }
}

// Pobierz faktury wysłane do KSeF
$invoices = $DB->GetAll(
    'SELECT d.id, d.cdate, d.fullnumber, c.name as customername, 
            k.ksefnumber, k.status, k.statusdescription, k.refnumber
     FROM documents d
     JOIN ksefdocuments k ON k.docid = d.id
     JOIN customers c ON c.id = d.customerid
     ORDER BY d.cdate DESC'
);

$SMARTY->assign('invoices', $invoices);
$SMARTY->display('ksef/ksefstatus.html');
