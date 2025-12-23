<?php

if (!ConfigHelper::checkPrivilege('financial_operations')) {
    $SMARTY->display('noaccess.html');
    die();
}

require_once(LIB_DIR . '/LMSManagers/LMSKSeFManager.php');
$ksefManager = new LMSKSeFManager($DB, $AUTH, $SYSLOG);

$id = intval($_GET['id']);

if ($id > 0) {
    try {
        $result = $ksefManager->sendInvoice($id);
        $SESSION->save('ksef_message', trans('Invoice sent to KSeF successfully. Reference number: $a', $result['refnumber']));
        $SESSION->save('ksef_message_type', 'success');
    } catch (Exception $e) {
        $SESSION->save('ksef_message', trans('Failed to send invoice to KSeF: $a', $e->getMessage()));
        $SESSION->save('ksef_message_type', 'error');
    }
}

$backurl = $_SERVER['HTTP_REFERER'] ? $_SERVER['HTTP_REFERER'] : '?m=invoicelist';
header("Location: " . $backurl);
exit;
