<?php
/**
 * Script do sprawdzania statusu użytkownika w bazie danych
 * Usage: php check_user.php kwaq
 */

// Define CONFIG_FILE PRZED require_once common.php
define('CONFIG_FILE', DIRECTORY_SEPARATOR . 'etc' . DIRECTORY_SEPARATOR . 'lms' . DIRECTORY_SEPARATOR . 'lms.ini');

require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../lib/common.php';

if ($argc < 2) {
    echo "Usage: php check_user.php <username>\n";
    exit(1);
}

$username = $argv[1];

echo "=== Sprawdzanie użytkownika: $username ===\n\n";

// Initialize database
$DB = LMSDB::getInstance();

// Pobierz wszystkie informacje o użytkowniku
$user = $DB->GetRow('SELECT * FROM users WHERE login = ?', array($username));

if (!$user) {
    echo "✗ Użytkownik NIE ZNALEZIONY w bazie danych!\n";
    exit(1);
}

echo "✓ Użytkownik znaleziony:\n";
echo "  ID: {$user['id']}\n";
echo "  Login: {$user['login']}\n";
echo "  Name: " . ($user['name'] ?? 'brak') . "\n";
echo "  Email: " . ($user['email'] ?? 'brak') . "\n";
echo "  Access: {$user['access']} " . ($user['access'] == 1 ? "✓ (WŁĄCZONY)" : "✗ (WYŁĄCZONY)") . "\n";
echo "  Deleted: {$user['deleted']} " . ($user['deleted'] == 0 ? "✓ (AKTYWNY)" : "✗ (USUNIĘTY)") . "\n";
if (isset($user['trustedhosts'])) {
    echo "  Trusted Hosts: " . ($user['trustedhosts'] ?? 'brak') . "\n";
    if (empty($user['trustedhosts'])) {
        echo "    ⚠ Trusted hosts jest PUSTE - może to blokować logowanie!\n";
    }
}
echo "  Passwd hash: " . substr($user['passwd'] ?? '', 0, 30) . "...\n";

// Sprawdź czy użytkownik może się zalogować
echo "\n=== Analiza możliwości logowania ===\n";

$can_login = true;
$errors = [];

if ($user['deleted'] == 1) {
    $can_login = false;
    $errors[] = "Użytkownik jest OZNACZONY JAKO USUNIĘTY (deleted = 1)";
}

if ($user['access'] == 0) {
    $can_login = false;
    $errors[] = "Dostęp użytkownika jest WYŁĄCZONY (access = 0)";
}

if (empty($user['passwd'])) {
    $can_login = false;
    $errors[] = "Użytkownik NIE MA HASŁA w bazie danych";
}

if ($can_login) {
    echo "✓ Użytkownik MOŻE się zalogować (brak blokad)\n";
} else {
    echo "✗ Użytkownik NIE MOŻE się zalogować:\n";
    foreach ($errors as $error) {
        echo "  - $error\n";
    }
    echo "\n=== Jak naprawić ===\n";
    
    if ($user['deleted'] == 1) {
        echo "Aby przywrócić użytkownika:\n";
        echo "  UPDATE users SET deleted = 0 WHERE login = '$username';\n";
    }
    
    if ($user['access'] == 0) {
        echo "Aby włączyć dostęp:\n";
        echo "  UPDATE users SET access = 1 WHERE login = '$username';\n";
    }
    
    if (empty($user['passwd'])) {
        echo "Aby ustawić hasło (MD5):\n";
        echo "  UPDATE users SET passwd = MD5('nowe_haslo') WHERE login = '$username';\n";
        echo "Lub hashowanie bcrypt:\n";
        echo "  UPDATE users SET passwd = '" . password_hash('nowe_haslo', PASSWORD_DEFAULT) . "' WHERE login = '$username';\n";
    }
}

echo "\n=== Sprawdzenie uprawnień (rights) ===\n";
try {
    $table_exists = $DB->GetOne("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'userrights'");
    if ($table_exists > 0) {
        $rights = $DB->GetAll('SELECT * FROM userrights WHERE userid = ?', array($user['id']));
        if ($rights && count($rights) > 0) {
            echo "Użytkownik ma " . count($rights) . " przypisanych uprawnień\n";
        } else {
            echo "⚠ Użytkownik NIE MA przypisanych uprawnień (może to być problem)\n";
        }
    } else {
        echo "⚠ Tabela userrights nie istnieje w tej bazie danych\n";
    }
} catch (Exception $e) {
    echo "⚠ Błąd sprawdzania uprawnień: " . $e->getMessage() . "\n";
}

echo "\n=== Sprawdzenie hostów (hostid) - TO JEST KLUCZOWE! ===\n";
try {
    $table_exists = $DB->GetOne("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'userhosts'");
    if ($table_exists > 0) {
        $hosts = $DB->GetAll('SELECT * FROM userhosts WHERE userid = ?', array($user['id']));
        if ($hosts && count($hosts) > 0) {
            echo "✓ Użytkownik ma " . count($hosts) . " przypisanych hostów\n";
            foreach ($hosts as $host) {
                echo "  - Host ID: {$host['hostid']}\n";
            }
        } else {
            echo "✗ Użytkownik NIE MA przypisanych hostów - TO BLOKUJE LOGOWANIE!\n";
            echo "  W LMS użytkownik MUSI mieć przypisany host, żeby mógł się zalogować.\n";
            echo "\n  Aby naprawić, wykonaj w bazie danych:\n";
            echo "  INSERT INTO userhosts (userid, hostid) VALUES ({$user['id']}, 0);\n";
            echo "  (hostid = 0 oznacza 'wszystkie hosty')\n";
        }
    } else {
        echo "⚠ Tabela userhosts nie istnieje w tej bazie danych\n";
        echo "  To może oznaczać, że LMS nie wymaga hostów, lub tabela ma inną nazwę.\n";
    }
} catch (Exception $e) {
    echo "⚠ Błąd sprawdzania hostów: " . $e->getMessage() . "\n";
}

echo "\n";

