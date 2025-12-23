<?php

/**
 * LMS KSeF Status Sync
 *
 * Synchronizuje statusy faktur wysłanych do KSeF (pobiera UPO, sprawdza błędy).
 */

require_once __DIR__ . '/../bin/lms-core.php';
require_once LIB_DIR . '/LMSManagers/LMSKSeFManager.php';

$ksefManager = new LMSKSeFManager($DB, $AUTH, $SYSLOG);

echo "Starting KSeF synchronization...\n";

try {
    $stats = $ksefManager->syncInvoiceStatuses();
    echo "Checked: {$stats['checked']}, Updated: {$stats['updated']}, Errors: {$stats['errors']}\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}

echo "Done.\n";
