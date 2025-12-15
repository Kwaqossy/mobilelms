<?php
/**
 * Debug script for testing login functionality
 * Usage: php test_login.php username password
 */

require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../lib/common.php';

if ($argc < 3) {
    echo "Usage: php test_login.php username password\n";
    exit(1);
}

$username = $argv[1];
$password = $argv[2];

echo "=== LMS API Login Test ===\n";
echo "Username: $username\n";
echo "Password: " . str_repeat('*', strlen($password)) . "\n\n";

// Initialize database
$DB = LMSDB::getInstance();

echo "1. Checking if user exists in database...\n";
$user_check = $DB->GetRow('SELECT id, login, name, access, deleted FROM users WHERE login = ?', array($username));

if ($user_check) {
    echo "   ✓ User found:\n";
    echo "     - ID: {$user_check['id']}\n";
    echo "     - Login: {$user_check['login']}\n";
    echo "     - Name: {$user_check['name']}\n";
    echo "     - Access: {$user_check['access']}\n";
    echo "     - Deleted: {$user_check['deleted']}\n\n";
} else {
    echo "   ✗ User NOT found in database!\n";
    exit(1);
}

if ($user_check['deleted'] == 1) {
    echo "   ✗ User is DELETED!\n";
    exit(1);
}

if ($user_check['access'] == 0) {
    echo "   ⚠ User access is DISABLED!\n";
}

echo "2. Checking password...\n";
$db_password = $DB->GetOne('SELECT passwd FROM users WHERE login = ?', array($username));

if (password_verify($password, $db_password)) {
    echo "   ✓ Password is correct (password_verify)\n\n";
} elseif (md5($password) == $db_password) {
    echo "   ✓ Password is correct (MD5 legacy)\n\n";
} else {
    echo "   ✗ Password is INCORRECT!\n";
    echo "   DB hash: " . substr($db_password, 0, 30) . "...\n";
    echo "   Your MD5: " . md5($password) . "\n\n";
}

echo "3. Testing Auth class...\n";
$_POST['loginform'] = ['login' => $username, 'pwd' => $password];
$_SERVER['REMOTE_ADDR'] = '127.0.0.1';

$session = new Session($DB);
$auth = new Auth($DB, $session);

echo "   Auth->islogged: " . ($auth->islogged ? "YES ✓" : "NO ✗") . "\n";
echo "   Auth->id: " . ($auth->id ?: 'null') . "\n";
echo "   Auth->logname: " . ($auth->logname ?: 'null') . "\n";
echo "   Auth->error: " . ($auth->error ?: 'none') . "\n";
echo "   Auth->passverified: " . ($auth->passverified ? "YES" : "NO") . "\n";
echo "   Auth->hostverified: " . ($auth->hostverified ? "YES" : "NO") . "\n";
echo "   Auth->access: " . ($auth->access ? "YES" : "NO") . "\n\n";

if ($auth->islogged) {
    echo "✓ LOGIN SUCCESSFUL!\n";
    echo "User ID: {$auth->id}\n";
    echo "User Name: {$auth->logname}\n";
} else {
    echo "✗ LOGIN FAILED!\n";
    if ($auth->error) {
        echo "Error: {$auth->error}\n";
    }
}

$session->close();

