<?php
// Test walidacji bez kontekstu HTTP

require_once __DIR__ . '/lms/lib/common.php';
require_once __DIR__ . '/lms/lib/language.php';

echo "=== Test funkcji walidacji ===\n";
echo "check_ten: " . (function_exists('check_ten') ? 'OK' : 'BRAK') . "\n";
echo "check_regon: " . (function_exists('check_regon') ? 'OK' : 'BRAK') . "\n";
echo "check_ssn: " . (function_exists('check_ssn') ? 'OK' : 'BRAK') . "\n";
echo "check_zip: " . (function_exists('check_zip') ? 'OK' : 'BRAK') . "\n";
echo "check_email: " . (function_exists('check_email') ? 'OK' : 'BRAK') . "\n";

echo "\n=== Test walidacji ===\n";

// Test NIP (poprawny: 5261040828)
if (function_exists('check_ten')) {
    echo "NIP 5261040828: " . (check_ten('5261040828') ? 'VALID' : 'INVALID') . "\n";
    echo "NIP 1234567890: " . (check_ten('1234567890') ? 'VALID' : 'INVALID') . "\n";
}

// Test REGON (9 cyfr)
if (function_exists('check_regon')) {
    echo "REGON 123456785: " . (check_regon('123456785') ? 'VALID' : 'INVALID') . "\n";
}

// Test PESEL
if (function_exists('check_ssn')) {
    echo "PESEL 12345678901: " . (check_ssn('12345678901') ? 'VALID' : 'INVALID') . "\n";
}

// Test ZIP
if (function_exists('check_zip')) {
    echo "ZIP 00-000: " . (check_zip('00-000') ? 'VALID' : 'INVALID') . "\n";
    echo "ZIP 12345: " . (check_zip('12345') ? 'VALID' : 'INVALID') . "\n";
}

// Test email
if (function_exists('check_email')) {
    echo "Email test@example.com: " . (check_email('test@example.com') ? 'VALID' : 'INVALID') . "\n";
    echo "Email invalid: " . (check_email('invalid') ? 'VALID' : 'INVALID') . "\n";
}

echo "\n=== Test konfiguracji JWT ===\n";
if (file_exists('/etc/lms/lms.ini')) {
    $config = parse_ini_file('/etc/lms/lms.ini', true);
    if (isset($config['api']['jwt_secret_key'])) {
        echo "JWT secret key: ZDEFINIOWANY w [api] (długość: " . strlen($config['api']['jwt_secret_key']) . ")\n";
    } elseif (isset($config['phpui']['jwt_secret_key'])) {
        echo "JWT secret key: ZDEFINIOWANY w [phpui] (długość: " . strlen($config['phpui']['jwt_secret_key']) . ")\n";
    } else {
        echo "JWT secret key: BRAK - użyty będzie domyślny (ostrzeżenie w logach)\n";
    }
} else {
    echo "Plik /etc/lms/lms.ini nie istnieje\n";
}

echo "\n=== Test zakończony ===\n";




