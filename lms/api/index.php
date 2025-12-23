<?php

//
// LMS Mobile API Endpoint
//

// Wyłącz output buffering na samym początku
if (ob_get_level() > 0) {
    ob_end_clean();
}

// CORS headers - MUSZĄ być na samym początku, przed wszystkimi require_once
// Pozwól na requesty z mobilelms.kobas.pl
header('Access-Control-Allow-Origin: https://mobilelms.kobas.pl');
header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests (OPTIONS) - PRZED wszystkimi require_once
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Error handling
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

// Funkcja pomocnicza do logowania - zapisuje zarówno przez error_log jak i bezpośrednio do pliku
function api_log($message, $context = []) {
    $log_file = '/var/log/apache2/php_errors.log';
    $timestamp = date('Y-m-d H:i:s');
    $log_message = "[$timestamp] $message";
    
    if (!empty($context)) {
        $log_message .= ' | Context: ' . json_encode($context, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    $log_message .= PHP_EOL;
    
    // Próbuj przez error_log (standardowy sposób)
    @error_log($message);
    
    // Backup - zapisz bezpośrednio do pliku (zawsze działa)
    $written = @file_put_contents($log_file, $log_message, FILE_APPEND | LOCK_EX);
    
    // Jeśli główny plik nie działa, spróbuj /tmp (zawsze zapisywalny)
    if ($written === false) {
        $tmp_log = '/tmp/lms_api_errors.log';
        @file_put_contents($tmp_log, $log_message, FILE_APPEND | LOCK_EX);
    }
    
    // Dodatkowo zapisz do syslog jako backup
    @error_log($message, 0);
}

// Ustaw error_log
ini_set('error_log', '/var/log/apache2/php_errors.log');

// Loguj każdy request na początku
api_log('=== API REQUEST START ===');
api_log('Request URI', ['uri' => $_SERVER['REQUEST_URI'] ?? 'UNKNOWN']);
api_log('Request Method', ['method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN']);

// Define CONFIG_FILE PRZED require_once language.php (który go wymaga)
define('CONFIG_FILE', DIRECTORY_SEPARATOR . 'etc' . DIRECTORY_SEPARATOR . 'lms' . DIRECTORY_SEPARATOR . 'lms.ini');

// Load configuration early for API context
$CONFIG = [];
if (file_exists(CONFIG_FILE) && is_readable(CONFIG_FILE)) {
    $CONFIG = (array) parse_ini_file(CONFIG_FILE, true);
} else {
    api_log('WARNING: Cannot read config file', ['file' => CONFIG_FILE]);
}

// Fallback uptime formatter for API context (language.php is not loaded here)
if (!function_exists('uptimef')) {
    function uptimef($seconds)
    {
        $seconds = max(0, (int)$seconds);
        $days = intdiv($seconds, 86400);
        $hours = intdiv($seconds % 86400, 3600);
        $minutes = intdiv($seconds % 3600, 60);
        $parts = [];
        if ($days > 0) {
            $parts[] = $days . 'd';
        }
        if ($hours > 0 || $days > 0) {
            $parts[] = $hours . 'h';
        }
        $parts[] = $minutes . 'm';
        return implode(' ', $parts);
    }
}

require_once __DIR__ . '/../vendor/autoload.php';

if (!defined('LIB_DIR')) {
    $defaultLibDir = dirname(__DIR__) . '/lib';
    $configuredLibDir = $CONFIG['directories']['lib_dir'] ?? $defaultLibDir;
    define('LIB_DIR', $configuredLibDir);
}

require_once __DIR__ . '/../lib/common.php';


// NIE ładuj language.php tutaj - wymaga pełnej inicjalizacji LMS z bazą danych
// Funkcje walidacji (check_ten, check_regon, etc.) będą dostępne tylko w handlerach
// które mają już zainicjalizowaną bazę danych
// require_once __DIR__ . '/../lib/language.php'; // ODKOMENTUJ TYLKO GDY BĘDZIE POTRZEBNE

require_once __DIR__ . '/../lib/Utils.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// Set response header to JSON
header('Content-Type: application/json');

// Catch fatal errors
register_shutdown_function(function() {
    $error = error_get_last();
    if ($error && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        // Wyczyść output buffer jeśli jest
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        http_response_code(500);
        header('Content-Type: application/json');
        header('Access-Control-Allow-Origin: https://mobilelms.kobas.pl');
        echo json_encode([
            'error' => 'Server error: ' . $error['message'],
            'file' => $error['file'] ?? 'unknown',
            'line' => $error['line'] ?? 0
        ]);
        api_log('Fatal error in API', [
            'message' => $error['message'],
            'file' => $error['file'] ?? 'unknown',
            'line' => $error['line'] ?? 0
        ]);
    }
});

// Konfiguracja już załadowana wyżej (przed language.php)

// Global configuration
// JWT secret key - z konfiguracji lub domyślny (do zmiany!)
$jwt_secret_key = $CONFIG['api']['jwt_secret_key'] ?? $CONFIG['phpui']['jwt_secret_key'] ?? 'TWOJ_BARDZO_SEKRETNY_KLUCZ_JWT';
if ($jwt_secret_key === 'TWOJ_BARDZO_SEKRETNY_KLUCZ_JWT') {
    // Loguj ostrzeżenie jeśli używa domyślnego klucza
    api_log('WARNING: Using default JWT secret key! Set api.jwt_secret_key in lms.ini');
}
$jwt_expire_time = isset($CONFIG['api']['jwt_expire_time']) ? (int)$CONFIG['api']['jwt_expire_time'] : 3600; // 1 godzina
$jwt_algorithm = $CONFIG['api']['jwt_algorithm'] ?? 'HS256';

// --- Helper Functions ---

/**
 * Standardowa funkcja do zwracania błędów
 */
function send_error($code, $message, $details = null) {
    // Upewnij się, że CORS headers są ustawione
    header('Access-Control-Allow-Origin: https://mobilelms.kobas.pl');
    header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Allow-Credentials: true');
    header('Content-Type: application/json');
    
    http_response_code($code);
    $response = ['error' => $message];
    if ($details !== null) {
        $response['details'] = $details;
    }
    // W trybie debug dodaj więcej informacji
    if (isset($_GET['debug']) || isset($_SERVER['HTTP_X_DEBUG'])) {
        $response['debug'] = [
            'route' => $GLOBALS['route'] ?? 'unknown',
            'method' => $_SERVER['REQUEST_METHOD'] ?? 'unknown',
            'timestamp' => time()
        ];
    }
    echo json_encode($response);
    exit();
}

/**
 * Inicjalizacja komponentów LMS potrzebnych dla API
 * Używa globalnych zmiennych, więc można wywołać wielokrotnie
 * @param int|null $user_id - ID użytkownika do ustawienia w sesji (dla API JWT)
 * @param string|null $username - Login użytkownika (opcjonalny)
 */
function init_lms_components($user_id = null, $username = null) {
    global $DB, $auth, $SYSLOG, $LMS, $LMSCache, $session;
    global $EVENTTYPES; // Ensure EVENTTYPES from definitions.php is global
    
    // Załaduj definitions.php - zawiera stałe jak LOCATION_ADDRESS, BILLING_ADDRESS, etc.
    if (!defined('LOCATION_ADDRESS')) {
        require_once __DIR__ . '/../lib/definitions.php';
    }
    
    if (!isset($DB)) {
        $DB = LMSDB::getInstance();
    }
    
    if (!isset($session)) {
        $session = new Session($DB);
    }
    
    // IMPORTANT: For API JWT auth, we need to set session_id BEFORE creating Auth
    // because Auth constructor reads session_id from Session::get()
    if ($user_id !== null) {
        $session->save('session_id', $user_id);
        $session->save('session_login', $username);
    }
    
    if (!isset($auth)) {
        $auth = new Auth($DB, $session);
    }
    
    if (!isset($SYSLOG)) {
        $SYSLOG = new SYSLOG($DB);
    }
    
    if (!isset($LMS)) {
        $LMS = new LMS($DB, $auth, $SYSLOG);
    }
    
    if (!isset($LMSCache)) {
        $LMSCache = new LMSCache();
    }
    
    return ['DB' => $DB, 'auth' => $auth, 'SYSLOG' => $SYSLOG, 'LMS' => $LMS, 'LMSCache' => $LMSCache];
}

/**
 * Sprawdza czy zalogowany użytkownik ma dane uprawnienie
 * Wykorzystuje globalną stałą AUTH_USER_ID i prosty cache statyczny
 */
function api_has_permission($permission) {
    global $DB;
    if (!defined('AUTH_USER_ID')) return false;
    
    // Simple static cache to avoid Repeated DB calls in one request
    static $user_rights = null;
    
    if ($user_rights === null) {
        $rights = $DB->GetOne('SELECT rights FROM users WHERE id = ?', [AUTH_USER_ID]);
        if ($rights === false) return false;
        $user_rights = array_map('trim', explode(',', $rights));
    }
    
    if (in_array('full_access', $user_rights)) return true;
    return in_array($permission, $user_rights);
}

/**
 * Wymusza posiadanie uprawnienia, w przeciwnym razie kończy request błędem 403
 */
function api_check_permission($permission) {
    if (!api_has_permission($permission)) {
        send_error(403, 'Forbidden: Missing permission ' . $permission);
    }
}

/**
 * Walidacja pól klienta zgodna z LMS
 * Uwaga: Funkcje check_ten, check_regon, etc. wymagają załadowania language.php
 * które wymaga pełnej inicjalizacji LMS. Te funkcje będą dostępne tylko w handlerach
 * które mają już zainicjalizowaną bazę danych.
 */
function validate_customer_data($input, $customerType) {
    $errors = [];
    $warnings = [];
    
    // Walidacja podstawowych pól
    if (empty($input['lastname'])) {
        $errors['lastname'] = 'Lastname/Company name is required';
    }
    
    if ($customerType == 0 && empty($input['name'])) {
        $errors['name'] = 'First name is required for private person';
    }
    
    // Walidacja NIP (TEN) - tylko jeśli funkcja jest dostępna
    if (!empty($input['taxid']) || !empty($input['ten'])) {
        $ten = $input['taxid'] ?? $input['ten'] ?? '';
        if (!empty($ten) && function_exists('check_ten')) {
            $ten_valid = check_ten($ten);
            if ($ten_valid === false) {
                $warnings['ten'] = 'Incorrect Tax Exempt Number (NIP)';
            }
        }
    }
    
    // Walidacja REGON - tylko jeśli funkcja jest dostępna
    if (!empty($input['regon']) && function_exists('check_regon')) {
        $regon_valid = check_regon($input['regon']);
        if ($regon_valid === false) {
            $errors['regon'] = 'Incorrect Business Registration Number (REGON)';
        }
    }
    
    // Walidacja PESEL (SSN) - tylko jeśli funkcja jest dostępna
    if (!empty($input['ssn']) && function_exists('check_ssn')) {
        $ssn_valid = check_ssn($input['ssn']);
        if ($ssn_valid === false) {
            $warnings['ssn'] = 'Incorrect Social Security Number (PESEL)';
        }
    }
    
    // Walidacja kodu pocztowego - tylko jeśli funkcja jest dostępna
    if (!empty($input['address']['zip']) && function_exists('check_zip')) {
        $zip_valid = check_zip($input['address']['zip']);
        if ($zip_valid === false) {
            $errors['address.zip'] = 'Incorrect ZIP code';
        }
    }
    
    // Walidacja email (zawsze dostępna w common.php)
    if (!empty($input['email']) && function_exists('check_email')) {
        $email_valid = check_email($input['email']);
        if ($email_valid === false) {
            $errors['email'] = 'Incorrect email address';
        }
    }
    
    // Walidacja telefonu (podstawowa)
    if (!empty($input['phone']) && !preg_match('/^\+?[0-9\s\-]+$/', $input['phone'])) {
        $errors['phone'] = 'Incorrect phone number format';
    }
    
    return ['errors' => $errors, 'warnings' => $warnings];
}

// --- Simple Routing ---
$request_uri = $_SERVER['REQUEST_URI'] ?? '/';
$base_path = '/api'; // Upewnij się, że ta ścieżka jest zgodna z konfiguracją Apache

// Usuń ewentualne parametry GET
if (false !== $pos = strpos($request_uri, '?')) {
    $request_uri = substr($request_uri, 0, $pos);
}

// Wyciągnij route
if (strpos($request_uri, $base_path) === 0) {
    $route = rtrim(rawurldecode(substr($request_uri, strlen($base_path))), '/');
} else {
    // Jeśli request_uri nie zaczyna się od /api, spróbuj wyciągnąć bezpośrednio
    $route = rtrim(rawurldecode(parse_url($request_uri, PHP_URL_PATH)), '/');
    if (strpos($route, '/api') === 0) {
        $route = substr($route, 4);
    }
}

// Jeśli route jest pusty, ustaw na '/'
if (empty($route)) {
    $route = '/';
}

// Debug routing (tylko jeśli ?debug w URL)
if (isset($_GET['debug'])) {
    api_log("API Debug - Route and URI", [
        'route' => $route,
        'method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN',
        'uri' => $_SERVER['REQUEST_URI'] ?? 'UNKNOWN'
    ]);
}

// --- Middleware: JWT Authentication ---
if ($route !== '/login') {
    // Loguj że middleware jest wywoływany
    api_log('JWT Middleware - START', ['route' => $route, 'method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN']);
    
    $token = null;
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $token = $_GET['token'] ?? null;
    } else {
        $input = json_decode(file_get_contents('php://input'), true);
        $token = $input['token'] ?? null;
    }

    // Try multiple ways to get Authorization header (Apache doesn't always pass HTTP_AUTHORIZATION)
    api_log('JWT Middleware - Route and Method', ['route' => $route, 'method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN']);
    api_log('JWT Middleware - HTTP_AUTHORIZATION', ['value' => isset($_SERVER['HTTP_AUTHORIZATION']) ? substr($_SERVER['HTTP_AUTHORIZATION'], 0, 50) . '...' : 'NOT SET']);
    api_log('JWT Middleware - REDIRECT_HTTP_AUTHORIZATION', ['value' => isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION']) ? substr($_SERVER['REDIRECT_HTTP_AUTHORIZATION'], 0, 50) . '...' : 'NOT SET']);
    
    // Debug: sprawdź wszystkie nagłówki
    if (function_exists('apache_request_headers')) {
        $all_headers = apache_request_headers();
        api_log('JWT Middleware - All headers', ['headers' => $all_headers]);
    }
    
    $auth_header = null;
    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $auth_header = $_SERVER['HTTP_AUTHORIZATION'];
        api_log('JWT Middleware - Found in HTTP_AUTHORIZATION', ['preview' => substr($auth_header, 0, 50)]);
    } elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $auth_header = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
        api_log('JWT Middleware - Found in REDIRECT_HTTP_AUTHORIZATION', ['preview' => substr($auth_header, 0, 50)]);
    } elseif (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (isset($headers['Authorization'])) {
            $auth_header = $headers['Authorization'];
            api_log('JWT Middleware - Found in apache_request_headers[Authorization]', ['preview' => substr($auth_header, 0, 50)]);
        } elseif (isset($headers['authorization'])) {
            $auth_header = $headers['authorization'];
            api_log('JWT Middleware - Found in apache_request_headers[authorization]', ['preview' => substr($auth_header, 0, 50)]);
        }
    }

    if (!$token && $auth_header) {
        if (preg_match('/Bearer\s+(\S+)/', $auth_header, $matches)) {
            $token = $matches[1];
        }
    }
    
    if ($token) {
        api_log('JWT Middleware - Token found', ['preview' => substr($token, 0, 20) . '...']);
    } else {
        api_log('JWT Middleware - No token found in request!');
    }

    if ($token) {
        try {
            // Initialize database BEFORE decoding JWT (some LMS code may need DB connection)
            if (!isset($DB)) {
                $DB = LMSDB::getInstance();
            }
            
            error_log('JWT Middleware - Attempting decode with secret key length: ' . strlen($jwt_secret_key));
            $decoded = JWT::decode($token, new Key($jwt_secret_key, $jwt_algorithm));
            error_log('JWT Middleware - Decode successful, user ID: ' . $decoded->sub);
            
            // IMPORTANT: Set session BEFORE initializing LMS components
            // Auth constructor reads 'session_id' from session to set user ID
            define('AUTH_USER_ID', $decoded->sub);
            $_SESSION['id'] = $decoded->sub;
            $_SESSION['user'] = $decoded->data->username;
            
            // Initialize LMS components WITH user_id to set session properly
            // This ensures Auth::GetCurrentUser() returns the correct user ID
            init_lms_components($decoded->sub, $decoded->data->username);
            
            error_log('JWT Middleware - Authentication successful for user: ' . $decoded->data->username);
        } catch (Exception $e) {
            $error_msg = $e->getMessage();
            api_log('JWT decode error', [
                'error' => $error_msg,
                'token_preview' => substr($token ?? 'NULL', 0, 20),
                'secret_key_preview' => substr($jwt_secret_key, 0, 10) . '...',
                'secret_key_length' => strlen($jwt_secret_key),
                'stack_trace' => $e->getTraceAsString()
            ]);
            
            // Dodaj więcej szczegółów do odpowiedzi
            $details = ['message' => $error_msg];
            if (isset($_GET['debug']) || isset($_SERVER['HTTP_X_DEBUG'])) {
                $details['token_preview'] = substr($token ?? 'NULL', 0, 20) . '...';
                $details['secret_key_length'] = strlen($jwt_secret_key);
            }
            send_error(401, 'Unauthorized: ' . $error_msg, $details);
        }
    } else {
        api_log('JWT Middleware - No token provided', ['route' => $route]);
        send_error(401, 'Unauthorized: Token not provided', ['route' => $route]);
    }
}

// --- Main Logic ---

// Test endpoint - sprawdź czy routing działa
if ($route === '/test' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    http_response_code(200);
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: https://mobilelms.kobas.pl');
    echo json_encode([
        'status' => 'ok', 
        'route' => $route, 
        'method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN', 
        'uri' => $_SERVER['REQUEST_URI'] ?? 'UNKNOWN',
        'headers' => [
            'HTTP_AUTHORIZATION' => $_SERVER['HTTP_AUTHORIZATION'] ?? 'NOT SET',
            'REDIRECT_HTTP_AUTHORIZATION' => $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? 'NOT SET'
        ],
        'apache_headers' => function_exists('apache_request_headers') ? apache_request_headers() : 'NOT AVAILABLE'
    ]);
    exit();
}

// Debug endpoint - sprawdź JWT bez autoryzacji
if ($route === '/debug/auth' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    header('Access-Control-Allow-Origin: https://mobilelms.kobas.pl');
    header('Content-Type: application/json');
    
    $token = null;
    $auth_header = null;
    
    // Sprawdź wszystkie możliwe źródła tokena
    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $auth_header = $_SERVER['HTTP_AUTHORIZATION'];
        if (preg_match('/Bearer\s+(\S+)/', $auth_header, $matches)) {
            $token = $matches[1];
        }
    } elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $auth_header = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
        if (preg_match('/Bearer\s+(\S+)/', $auth_header, $matches)) {
            $token = $matches[1];
        }
    } elseif (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (isset($headers['Authorization'])) {
            $auth_header = $headers['Authorization'];
            if (preg_match('/Bearer\s+(\S+)/', $auth_header, $matches)) {
                $token = $matches[1];
            }
        }
    }
    
    $result = [
        'route' => $route,
        'method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN',
        'token_found' => $token !== null,
        'token_preview' => $token ? substr($token, 0, 20) . '...' : null,
        'auth_header_found' => $auth_header !== null,
        'auth_header_preview' => $auth_header ? substr($auth_header, 0, 50) . '...' : null,
        'server_vars' => [
            'HTTP_AUTHORIZATION' => isset($_SERVER['HTTP_AUTHORIZATION']) ? substr($_SERVER['HTTP_AUTHORIZATION'], 0, 50) . '...' : 'NOT SET',
            'REDIRECT_HTTP_AUTHORIZATION' => isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION']) ? substr($_SERVER['REDIRECT_HTTP_AUTHORIZATION'], 0, 50) . '...' : 'NOT SET',
        ],
        'apache_headers' => function_exists('apache_request_headers') ? apache_request_headers() : 'NOT AVAILABLE',
        'jwt_secret_key_length' => strlen($jwt_secret_key),
        'jwt_secret_key_preview' => substr($jwt_secret_key, 0, 10) . '...'
    ];
    
    // Spróbuj zdekodować token jeśli istnieje
    if ($token) {
        try {
            $decoded = JWT::decode($token, new Key($jwt_secret_key, $jwt_algorithm));
            $result['decode_success'] = true;
            $result['decoded'] = [
                'user_id' => $decoded->sub,
                'username' => $decoded->data->username ?? 'unknown',
                'exp' => $decoded->exp ?? null,
                'expired' => isset($decoded->exp) && $decoded->exp < time()
            ];
        } catch (Exception $e) {
            $result['decode_success'] = false;
            $result['decode_error'] = $e->getMessage();
        }
    }
    
    http_response_code(200);
    echo json_encode($result);
    exit();
}

if ($route === '/login' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    handle_login();
    exit(); // Upewnij się, że nic więcej nie jest wykonywane
} elseif ($route === '/clients' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_clients();
} elseif ($route === '/clients' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_create_client();
} elseif (preg_match('/^\/clients\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_client_details($matches[1]);
} elseif (preg_match('/^\/clients\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'PUT') {
    handle_update_client($matches[1]);
} elseif (preg_match('/^\/clients\/(\d+)\/contacts$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_add_client_contact($matches[1]);
} elseif (preg_match('/^\/clients\/(\d+)\/nodes$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_create_node($matches[1]);
} elseif ($route === '/networks' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_networks();
} elseif (preg_match('/^\/networks\/(\d+)\/first-free-ip$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_first_free_ip($matches[1]);
} elseif (preg_match('/^\/networks\/(\d+)\/suggest-ips$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_suggested_ips($matches[1]);
} elseif ($route === '/tickets' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_tickets();
} elseif (preg_match('/^\/tickets\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_ticket_details($matches[1]);
} elseif (preg_match('/^\/tickets\/(\d+)\/status$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'PATCH') {
    handle_update_ticket_status($matches[1]);
} elseif ($route === '/tickets' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_create_ticket();
} elseif (preg_match('/^\/tickets\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'PATCH') {
    handle_update_ticket($matches[1]);
} elseif (preg_match('/^\/tickets\/(\d+)\/messages$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_add_ticket_message($matches[1]);
} elseif (preg_match('/^\/tickets\/(\d+)\/assign$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_assign_ticket($matches[1]);
} elseif ($route === '/events' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_events();
} elseif ($route === '/events' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_create_event();
} elseif (preg_match('/^\/events\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_event_details($matches[1]);
} elseif (preg_match('/^\/events\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'PUT') {
    handle_update_event($matches[1]);
} elseif (preg_match('/^\/events\/(\d+)\/close$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_close_event($matches[1]);
} elseif (preg_match('/^\/events\/(\d+)\/open$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_open_event($matches[1]);
} elseif (preg_match('/^\/events\/(\d+)\/assign$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_assign_event($matches[1]);
} elseif (preg_match('/^\/events\/(\d+)\/unassign$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_unassign_event($matches[1]);
} elseif (preg_match('/^\/events\/(\d+)\/note$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_add_event_note($matches[1]);
} elseif (preg_match('/^\/events\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'DELETE') {
    handle_delete_event($matches[1]);
} elseif ($route === '/event-types' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_event_types();
} elseif ($route === '/users' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_users();
} elseif ($route === '/usergroups' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_usergroups();
} elseif ($route === '/divisions' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_divisions();
} elseif ($route === '/queues' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_queues();
} elseif ($route === '/nodes' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_nodes();
} elseif (preg_match('/^\/nodes\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_node_details($matches[1]);
} elseif (preg_match('/^\/nodes\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'PATCH') {
    handle_update_node($matches[1]);
} elseif (preg_match('/^\/nodes\/(\d+)$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'DELETE') {
    handle_delete_node($matches[1]);
} elseif (preg_match('/^\/nodes\/(\d+)\/access$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_toggle_node_access($matches[1]);
} elseif (preg_match('/^\/nodes\/(\d+)\/warning$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_toggle_node_warning($matches[1]);
} elseif ($route === '/search' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_global_search();
} elseif ($route === '/dashboard/stats' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_dashboard_stats();
} elseif ($route === '/gus/search' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_gus_search();
} elseif ($route === '/map' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_map_data();
} elseif ($route === '/map/status' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_map_status();
} elseif ($route === '/ping' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_ping();
} elseif ($route === '/netdevices' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_netdevices();
} elseif ($route === '/v1/tariffs' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_tariffs();
} elseif (preg_match('/^\/v1\/customers\/(\d+)\/assignments$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    handle_get_customer_assignments($matches[1]);
} elseif (preg_match('/^\/v1\/customers\/(\d+)\/assignments$/', $route, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    handle_create_customer_assignment($matches[1]);
} else {
    http_response_code(404);
    echo json_encode(['error' => 'Endpoint not found']);
}

// --- Handlers ---

function getCompanyDataByNIP(string $nip): ?array {
    // Usuń wszystkie znaki poza cyframi
    $nip = preg_replace('/[^0-9]/', '', $nip);
    
    // Walidacja NIP (musi mieć 10 cyfr)
    if (strlen($nip) !== 10) {
        throw new Exception("NIP must have 10 digits");
    }
    
    try {
        // Użyj API Ministerstwa Finansów - publiczne API, nie wymaga klucza
        $url = "https://wl-api.mf.gov.pl/api/search/nip/{$nip}?date=" . date('Y-m-d');
        
        $options = [
            'http' => [
                'method' => 'GET',
                'header' => 'Accept: application/json',
                'timeout' => 10,
                'ignore_errors' => true // Allow reading error response body
            ],
            'ssl' => [
                'verify_peer' => false, // Fix usage in production if needed
                'verify_peer_name' => false
            ]
        ];
        
        $context = stream_context_create($options);
        $response = @file_get_contents($url, false, $context);
        
        if ($response === false) {
            error_log("GUS Search - Failed to fetch from MF API for NIP: $nip");
            throw new Exception("Failed to connect to GUS API");
        }
        
        // Check HTTP status code
        if (isset($http_response_header)) {
            $status_line = $http_response_header[0];
            preg_match('{HTTP\/\S*\s(\d{3})}', $status_line, $match);
            $status = $match[1] ?? 500;
            
            if ($status >= 400) {
                $data = json_decode($response, true);
                if (isset($data['message'])) {
                     error_log("GUS Search - API Error: " . $data['message']);
                     throw new Exception($data['message']); // e.g. "Nieprawidłowy NIP"
                }
                throw new Exception("GUS API returned status $status");
            }
        }
        
        $data = json_decode($response, true);
        
        if (!isset($data['result']['subject'])) {
            error_log("GUS Search - No subject in response for NIP: $nip");
            return null;
        }
        
        $subject = $data['result']['subject'];
        
        // Parsuj adres
        $address = '';
        $city = '';
        $postalCode = '';
        
        if (isset($subject['workingAddress']) && !empty($subject['workingAddress'])) {
            $fullAddress = $subject['workingAddress'];
            
            // Format: "ZAGAJNIKOWA 57, 51-523 WROCŁAW"
            $parts = explode(',', $fullAddress);
            
            if (count($parts) >= 2) {
                $address = trim($parts[0]);
                $cityPart = trim($parts[1]);
                if (preg_match('/(\d{2}-\d{3})\s+(.+)/', $cityPart, $matches)) {
                    $postalCode = $matches[1];
                    $city = trim($matches[2]);
                } else {
                    $city = $cityPart;
                }
            } else {
                $address = $fullAddress;
            }
        } elseif (isset($subject['residenceAddress']) && !empty($subject['residenceAddress'])) {
             // Fallback to residenceAddress if workingAddress is empty
            $fullAddress = $subject['residenceAddress'];
            $parts = explode(',', $fullAddress);
            if (count($parts) >= 2) {
                $address = trim($parts[0]);
                $cityPart = trim($parts[1]);
                if (preg_match('/(\d{2}-\d{3})\s+(.+)/', $cityPart, $matches)) {
                    $postalCode = $matches[1];
                    $city = trim($matches[2]);
                } else {
                    $city = $cityPart;
                }
            } else {
                $address = $fullAddress;
            }
        }
        
        return [
            'name' => $subject['name'] ?? '',
            'lastname' => $subject['name'] ?? '',
            'nip' => $nip,
            'ten' => $nip,
            'regon' => $subject['regon'] ?? '',
            'address' => $address,
            'city' => $city,
            'postal_code' => $postalCode,
            'location_street_name' => $address,
            'location_city_name' => $city,
            'location_zip' => $postalCode,
            'status' => $subject['statusVat'] ?? 'Nieznany',
        ];
        
    } catch (Exception $e) {
        throw $e; // Re-throw to be caught by handler
    }
}

function handle_gus_search() {
    global $DB, $auth, $SYSLOG, $LMS;
    api_check_permission('customer_management');
    
    try {
        $searchType = $_GET['type'] ?? '';
        $query = $_GET['query'] ?? '';
        
        // Logowanie dla debugowania
        error_log("GUS Search - Type: $searchType, Query: $query");
        
        if (empty($searchType) || empty($query)) {
            error_log("GUS Search - Missing parameters: type=$searchType, query=$query");
            http_response_code(400);
            echo json_encode(['error' => 'Type and query parameters are required']);
            return;
        }
        
        // Obecnie obsługujemy tylko NIP (ten)
        if ($searchType !== 'ten') {
            error_log("GUS Search - Unsupported search type: $searchType (only 'ten' is supported)");
            http_response_code(400);
            echo json_encode(['error' => 'Only NIP (ten) search is currently supported']);
            return;
        }
        
        // Usuń wszystkie znaki poza cyframi
        $nip = preg_replace('/[^0-9]/', '', $query);
        
        // Walidacja NIP
        if (strlen($nip) !== 10) {
            error_log("GUS Search - Invalid NIP length: " . strlen($nip));
            http_response_code(400);
            echo json_encode(['error' => 'NIP must have 10 digits']);
            return;
        }
        
        // Pobierz dane z API Ministerstwa Finansów
        error_log("GUS Search - Fetching data for NIP: $nip");
        $companyData = getCompanyDataByNIP($nip);
        
        if ($companyData === null) {
            error_log("GUS Search - No data found for NIP: $nip");
            http_response_code(404);
            echo json_encode(['warning' => 'No data found for the given NIP']);
            return;
        }
        
        // Zwróć dane w formacie zgodnym z oczekiwanym przez frontend
        error_log("GUS Search - SUCCESS: Found company: " . ($companyData['name'] ?? 'Unknown'));
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => [$companyData], // Zwracamy jako tablicę dla kompatybilności
            'count' => 1
        ]);
        
    } catch (Exception $e) {
        error_log("GUS Search - EXCEPTION: " . $e->getMessage());
        $code = 500;
        if ($e->getMessage() === 'Nieprawidłowy NIP.' || strpos($e->getMessage(), 'NIP') !== false) {
             $code = 400; // Client error like Invalid NIP
        }
        http_response_code($code);
        echo json_encode(['error' => $e->getMessage()]);
    }
}

function handle_login() {
    global $jwt_secret_key, $jwt_expire_time, $jwt_algorithm;
    
    // Upewnij się, że nagłówki są ustawione
    header('Content-Type: application/json');
    
    // Wyłącz output buffering jeśli jest włączony
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    
    // Loguj że funkcja została wywołana
    api_log('handle_login() called');

    try {
        $input_raw = file_get_contents('php://input');
        api_log('handle_login() - Raw input received', ['length' => strlen($input_raw)]);
        $input = json_decode($input_raw, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            api_log('handle_login() - JSON decode error', ['error' => json_last_error_msg()]);
            send_error(400, 'Invalid JSON: ' . json_last_error_msg());
        }
        $username = $input['username'] ?? '';
        $password = $input['password'] ?? '';

        if (empty($username) || empty($password)) {
            send_error(400, 'Username and password are required');
        }

        // Initialize database
        $DB = LMSDB::getInstance();

        // Set login form data BEFORE creating Auth/Session objects
        $_POST['loginform'] = ['login' => $username, 'pwd' => $password];
        
        // Use the client's real IP if available
        if (!isset($_SERVER['REMOTE_ADDR'])) {
            $_SERVER['REMOTE_ADDR'] = '127.0.0.1';
        }

        // Create new session and auth objects for this login attempt
        $session_login = new Session($DB);
        $auth_login = new Auth($DB, $session_login);
        
        // Check if login was successful
        if ($auth_login->islogged && !$auth_login->nousers) {
            // Get user ID and name using static methods (private properties)
            $user_id = Auth::GetCurrentUser();
            $user_name = Auth::GetCurrentUserName();
        
        if ($user_id) {
            $issued_at = time();
            $expiration_time = $issued_at + $jwt_expire_time;
            $payload = [
                'iat' => $issued_at,
                'exp' => $expiration_time,
                'sub' => $user_id,
                'data' => [
                    'username' => $user_name,
                    'login' => $username
                ]
            ];
            $jwt = JWT::encode($payload, $jwt_secret_key, $jwt_algorithm);
            api_log('Login successful', [
                'user_id' => $user_id,
                'username' => $username,
                'token_preview' => substr($jwt, 0, 20) . '...'
            ]);
            
            http_response_code(200);
            echo json_encode([
                'token' => $jwt, 
                'expires_in' => $jwt_expire_time,
                'user' => [
                    'id' => $user_id,
                    'name' => $user_name,
                    'login' => $username
                ]
            ]);
        } else {
            http_response_code(401);
            echo json_encode(['error' => 'Authentication failed: user ID not found']);
        }
        $session_login->close();
    } else {
        $error_msg = 'Invalid credentials';
        
        // Get specific error message if available
        if ($auth_login->error) {
            $error_msg = $auth_login->error;
        } elseif ($auth_login->nousers) {
            $error_msg = 'No users in database';
        }
        
        http_response_code(401);
        header('Content-Type: application/json');
        echo json_encode(['error' => $error_msg]);
        api_log('Login failed', ['error' => $error_msg, 'username' => $username ?? 'UNKNOWN']);
        $session_login->close();
    }
    } catch (Throwable $e) {
        api_log('Login error details', [
            'username' => $username ?? 'UNKNOWN',
            'error' => $e->getMessage(),
            'file' => $e->getFile(),
            'line' => $e->getLine(),
            'trace' => $e->getTraceAsString()
        ]);
        http_response_code(500);
        header('Content-Type: application/json');
        $errorResponse = ['error' => 'Login error: ' . $e->getMessage()];
        if (isset($_GET['debug'])) {
            $errorResponse['file'] = $e->getFile();
            $errorResponse['line'] = $e->getLine();
            $errorResponse['trace'] = $e->getTraceAsString();
        }
        echo json_encode($errorResponse);
        api_log('Login error (catch block)', [
            'error' => $e->getMessage(),
            'file' => $e->getFile(),
            'line' => $e->getLine()
        ]);
        exit();
    }
}

function handle_get_clients() {
    global $DB;
    api_check_permission('customer_view');
    $search_query = $_GET['search'] ?? '';
    $page = (int)($_GET['page'] ?? 1);
    $limit = 50; 
    $offset = ($page - 1) * $limit;

    try {
        $sql = "SELECT 
            c.id, 
            c.name, 
            c.lastname,
            " . $DB->Concat('c.lastname', "' '", 'c.name') . " AS customername,
            c.status,
            c.ssn,
            c.ten AS taxid,
            c.regon,
            c.deleted
        FROM customers c
        WHERE c.deleted = 0";

        $params = [];
        
        if (!empty($search_query)) {
            $sql .= " AND (c.name LIKE ? OR " . $DB->Concat('UPPER(c.lastname)', "' '", 'c.name') . " LIKE ? 
                      OR c.ssn LIKE ? OR c.ten LIKE ? OR c.regon LIKE ?)";
            $search_param = '%' . $search_query . '%';
            $params = array_fill(0, 5, $search_param);
        }

        $sql .= " ORDER BY c.lastname, c.name LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;

        $clients = $DB->GetAll($sql, $params);
        
        http_response_code(200);
        echo json_encode($clients ?: []);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function handle_create_client() {
    global $DB, $auth, $SYSLOG, $CUSTOMERFLAGS, $LMS;
    api_check_permission('customer_management');
    
    // Define constants if not already defined
    if (!defined('CONTACT_EMAIL')) {
        define('CONTACT_EMAIL', 8);
        define('CONTACT_LANDLINE', 4);
        define('CONTACT_MOBILE', 1);
        define('BILLING_ADDRESS', 1);
        define('POSTAL_ADDRESS', 0);
    }
    
    $input = json_decode(file_get_contents('php://input'), true);

    $name = $input['name'] ?? '';
    $lastname = $input['lastname'] ?? '';
    $status = $input['status'] ?? 3;
    $customerType = $input['type'] ?? 0;

    // Walidacja podstawowych pól
    if (empty($lastname)) {
        send_error(400, 'Lastname/Company name is required');
    }
    
    if (empty($name) && $customerType == 0) {
        send_error(400, 'First name is required for private person');
    }
    
    // Walidacja zgodna z LMS
    $validation = validate_customer_data($input, $customerType);
    if (!empty($validation['errors'])) {
        send_error(400, 'Validation failed', $validation['errors']);
    }
    
    // Jeśli są warnings, zwróć je w odpowiedzi (ale kontynuuj)
    $hasWarnings = !empty($validation['warnings']);

    $customerManager = new LMSCustomerManager($DB, $auth, null, $SYSLOG);

    // Generuj PIN jeśli nie podano
    $pin = $input['pin'] ?? null;
    if (empty($pin)) {
        // Generuj losowy PIN (4-6 cyfr)
        $pin = str_pad(rand(1000, 999999), 6, '0', STR_PAD_LEFT);
    }

    // Przygotuj dane zgodnie z formatem customerAdd()
    $data = [
        'name' => $name,
        'lastname' => $lastname,
        'altname' => $input['altname'] ?? '',
        'status' => $status,
        'type' => $input['type'] ?? 0, // 0 = osoba, 1 = firma
        'ten' => $input['taxid'] ?? $input['ten'] ?? '',
        'ssn' => $input['ssn'] ?? '',
        'regon' => $input['regon'] ?? '',
        'rbe' => $input['rbe'] ?? '',
        'rbename' => $input['rbename'] ?? '',
        'ict' => $input['ict'] ?? 0, // Typ dokumentu tożsamości
        'icn' => $input['icn'] ?? '', // Numer dokumentu
        'icexpires' => $input['icexpires'] ?? null, // Data ważności dokumentu
        'info' => $input['info'] ?? '',
        'notes' => $input['notes'] ?? '',
        'message' => $input['message'] ?? '',
        'documentmemo' => $input['documentmemo'] ?? '',
        'pin' => $pin,
        'cutoffstop' => $input['cutoffstop'] ?? 0,
        'cutoffstopindefinitely' => $input['cutoffstopindefinitely'] ?? 0,
        'paytime' => $input['paytime'] ?? -1, // -1 = domyślny
        'paytype' => $input['paytype'] ?? null,
        'divisionid' => $input['divisionid'] ?? null,
        'origin' => $input['origin'] ?? null,
        'flags' => $input['flags'] ?? [],
        'group' => $input['group'] ?? [],
        'extids' => $input['extids'] ?? [],
        'consents' => $input['consents'] ?? [],
        'addresses' => []
    ];

    // Obsługa adresów
    if (!empty($input['address'])) {
        // Pojedynczy adres (backward compatibility)
        $addr = $input['address'];
        $data['addresses'][] = [
            'location_address_type' => BILLING_ADDRESS,
            'location_zip' => $addr['zip'] ?? $addr['location_zip'] ?? '',
            'location_city_name' => $addr['city'] ?? $addr['location_city_name'] ?? '',
            'location_street_name' => $addr['street'] ?? $addr['location_street_name'] ?? '',
            'location_house' => $addr['house'] ?? $addr['location_house'] ?? '',
            'location_flat' => $addr['flat'] ?? $addr['location_flat'] ?? '',
            'location_state_name' => $addr['state'] ?? $addr['location_state_name'] ?? '',
            'location_country_id' => $addr['location_country_id'] ?? 1,
            'location_postoffice' => $addr['location_postoffice'] ?? '',
            'location_longitude' => $addr['longitude'] ?? $addr['location_longitude'] ?? null,
            'location_latitude' => $addr['latitude'] ?? $addr['location_latitude'] ?? null,
        ];
    } elseif (!empty($input['addresses']) && is_array($input['addresses'])) {
        // Wiele adresów (nowy format)
        foreach ($input['addresses'] as $addr) {
            $data['addresses'][] = [
                'location_address_type' => $addr['location_address_type'] ?? BILLING_ADDRESS,
                'location_zip' => $addr['location_zip'] ?? '',
                'location_city_name' => $addr['location_city_name'] ?? '',
                'location_street_name' => $addr['location_street_name'] ?? '',
                'location_house' => $addr['location_house'] ?? '',
                'location_flat' => $addr['location_flat'] ?? '',
                'location_state_name' => $addr['location_state_name'] ?? '',
                'location_country_id' => $addr['location_country_id'] ?? 1,
                'location_postoffice' => $addr['location_postoffice'] ?? '',
                'location_longitude' => $addr['location_longitude'] ?? null,
                'location_latitude' => $addr['location_latitude'] ?? null,
                'teryt' => $addr['teryt'] ?? null,
            ];
        }
    }

    // Obsługa kontaktów
    $contacts = [];
    if (!empty($input['contacts']) && is_array($input['contacts'])) {
        // Nowy format - tablica kontaktów
        $contacts = $input['contacts'];
    } else {
        // Backward compatibility - pojedyncze pola
        if (!empty($input['email'])) {
            $contacts[] = ['type' => CONTACT_EMAIL, 'contact' => $input['email'], 'name' => $input['email_name'] ?? ''];
        }
        if (!empty($input['phone'])) {
            $contacts[] = ['type' => CONTACT_LANDLINE, 'contact' => $input['phone'], 'name' => $input['phone_name'] ?? ''];
        }
    }

    try {
        $client_id = $customerManager->customerAdd($data);
        
        if ($client_id > 0) {
            // Dodaj kontakty
            foreach ($contacts as $contact) {
                $contactType = $contact['type'] ?? CONTACT_EMAIL;
                $contactValue = $contact['contact'] ?? '';
                $contactName = $contact['name'] ?? '';
                
                if (!empty($contactValue)) {
                    $DB->Execute(
                        'INSERT INTO customercontacts (customerid, type, contact, name) VALUES (?, ?, ?, ?)',
                        [$client_id, $contactType, $contactValue, $contactName]
                    );
                }
            }
            
            http_response_code(201);
            $response = ['id' => $client_id, 'message' => 'Client created successfully'];
            if ($hasWarnings) {
                $response['warnings'] = $validation['warnings'];
            }
            echo json_encode($response);
        } else {
            send_error(500, 'Failed to create client');
        }
    } catch (Exception $e) {
        send_error(500, 'Database error: ' . $e->getMessage());
    }
}

function handle_add_client_contact($client_id) {
    global $DB;
    api_check_permission('customer_management');
    $input = json_decode(file_get_contents('php://input'), true);
    
    $contact = $input['contact'] ?? '';
    $type = $input['type'] ?? 1;
    $name = $input['name'] ?? '';

    if (empty($contact)) {
        http_response_code(400);
        echo json_encode(['error' => 'Contact value is required']);
        return;
    }

    try {
        $DB->Execute('INSERT INTO customercontacts (customerid, type, contact, name) VALUES (?, ?, ?, ?)', [$client_id, $type, $contact, $name]);
        http_response_code(201);
        echo json_encode(['message' => 'Contact added']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function handle_get_client_details($client_id) {
    global $DB;
    api_check_permission('customer_view');
    
    try {
        // Pobierz podstawowe dane klienta - użyj właściwych kolumn z tabeli customers
        $client = $DB->GetRow("SELECT 
            id, 
            name, 
            lastname, 
            status, 
            ssn,
            ten AS taxid,
            regon,
            type
        FROM customers 
        WHERE id = ? AND deleted = 0", [$client_id]);

        if (!$client) {
            http_response_code(404);
            echo json_encode(['error' => 'Client not found']);
            return;
        }
        
        $client['fullname'] = trim($client['lastname'] . ' ' . $client['name']);
        
        // Pobierz adresy - próbuj różne możliwe nazwy tabel
        // Pobierz adresy - poprawna tabela to addresses połączona przez customer_addresses
        try {
            $addresses = $DB->GetAll("SELECT 
                a.id,
                ca.type AS location_address_type,
                a.street AS location_street_name,
                a.house AS location_house,
                a.flat AS location_flat,
                a.zip AS location_zip,
                a.city AS location_city_name,
                a.state AS location_state_name,
                a.country_id AS location_country_id,
                a.postoffice AS location_postoffice,
                NULL AS location_longitude,
                NULL AS location_latitude
            FROM addresses a
            JOIN customer_addresses ca ON ca.address_id = a.id
            WHERE ca.customer_id = ?", [$client_id]);
        } catch (Exception $e) {
            $addresses = [];
            error_log("Error fetching addresses: " . $e->getMessage());
        }
        $client['addresses'] = $addresses ?: [];
        
        // Pobierz węzły
        $nodes = $DB->GetAll("SELECT 
            n.id, 
            n.name, 
            INET_NTOA(n.ipaddr) AS ip_address, 
            vnm.mac,
            n.access,
            n.warning,
            n.lastonline,
            n.info
        FROM nodes n 
        LEFT JOIN vnodes_mac vnm ON n.id = vnm.nodeid 
        WHERE n.ownerid = ?", [$client_id]);
        
        if ($nodes) {
            $now = time();
            foreach ($nodes as &$node) {
                // Konwersja typów numerycznych
                $node['access'] = (int)$node['access'];
                $node['warning'] = (int)$node['warning'];
                $node['lastonline'] = (int)$node['lastonline'];
                
                // Status online (15 minut)
                $node['online'] = $node['lastonline'] && ($now - $node['lastonline']) < 900;
            }
        }
        $client['nodes'] = $nodes ?: [];
        
        // Flatten addresses for frontend convenience
        $client['address'] = '';
        if (!empty($client['addresses'])) {
            // Prefer billing address (type 1)
            $addr = null;
            foreach ($client['addresses'] as $a) {
                if (($a['location_address_type'] ?? 1) == 1) {
                    $addr = $a;
                    break;
                }
            }
            if (!$addr) $addr = $client['addresses'][0];
            
            $parts = [];
            if (!empty($addr['location_street_name'])) {
                $street = $addr['location_street_name'];
                if (!empty($addr['location_house'])) $street .= ' ' . $addr['location_house'];
                if (!empty($addr['location_flat'])) $street .= '/' . $addr['location_flat'];
                $parts[] = $street;
            }
            if (!empty($addr['location_city_name'])) {
                $city = $addr['location_city_name'];
                if (!empty($addr['location_zip'])) $city = $addr['location_zip'] . ' ' . $city;
                $parts[] = $city;
            }
            $client['address'] = implode(', ', $parts);
        }

        // Pobierz kontakty
        $contacts = $DB->GetAll("SELECT 
            id, 
            type, 
            contact, 
            name 
        FROM customercontacts 
        WHERE customerid = ?", [$client_id]);
        $client['contacts'] = $contacts ?: [];
        
        // Flatten contacts for frontend convenience
        $client['email'] = '';
        $client['phone'] = '';
        
        if (!empty($client['contacts'])) {
            foreach ($client['contacts'] as $contact) {
                if ($contact['type'] == 8 && empty($client['email'])) { // CONTACT_EMAIL
                    $client['email'] = $contact['contact'];
                }
                if (($contact['type'] == 1 || $contact['type'] == 4) && empty($client['phone'])) { // MOBILE or LANDLINE
                    $client['phone'] = $contact['contact'];
                }
            }
        }

        http_response_code(200);
        echo json_encode($client);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function handle_get_networks() {
    global $DB;
    api_check_permission('network_management');
    $sql = "SELECT id, name, INET_NTOA(address) AS address, INET_NTOA(mask) AS mask, INET_NTOA(gateway) AS gateway, disabled FROM networks";
    try {
        $networks = $DB->GetAll($sql);
        http_response_code(200);
        echo json_encode($networks);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function handle_create_node($client_id) {
    global $DB;
    api_check_permission('node_management');
    $input = json_decode(file_get_contents('php://input'), true);

    $name = $input['name'] ?? null;
    $network_id = $input['network_id'] ?? null;
    $ip_address = $input['ip_address'] ?? null;
    $mac_address = $input['mac_address'] ?? null;
    $login = $input['login'] ?? null;
    $passwd = $input['passwd'] ?? '';
    $access = isset($input['access']) ? (int) $input['access'] : 1;
    $warning = isset($input['warning']) ? (int) $input['warning'] : 0;
    $info = $input['info'] ?? '';
    $latitude = $input['latitude'] ?? null;
    $longitude = $input['longitude'] ?? null;

    $macs = $input['macs'] ?? [];
    if (!is_array($macs)) {
        $macs = [];
    }
    $macs = array_values(array_unique(array_filter(array_map('trim', $macs))));
    if (!empty($mac_address) && !in_array($mac_address, $macs, true)) {
        array_unshift($macs, $mac_address);
    }

    if (empty($name) || empty($network_id) || empty($ip_address) || empty($mac_address)) {
        http_response_code(400);
        echo json_encode(['error' => 'Name, network_id, ip_address, and mac_address are required']);
        return;
    }

    $client_exists = $DB->GetOne("SELECT 1 FROM customers WHERE id = ?", [$client_id]);
    if (!$client_exists) {
        http_response_code(404);
        echo json_encode(['error' => 'Client not found']);
        return;
    }

    $sql_node = "INSERT INTO nodes (name, ownerid, ipaddr, netid, creatorid, creationdate, moddate, login, passwd, access, warning, info, latitude, longitude)
        VALUES (?, ?, INET_ATON(?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    try {
        $DB->Execute($sql_node, [
            $name,
            $client_id,
            $ip_address,
            $network_id,
            AUTH_USER_ID, 
            time(),
            time(),
            $login,
            $passwd,
            $access,
            $warning,
            $info,
            $latitude,
            $longitude
        ]);
        $node_id = $DB->GetLastInsertID();

        $sql_mac = "INSERT INTO macs (nodeid, mac) VALUES (?, ?)";
        foreach ($macs as $mac) {
            $DB->Execute($sql_mac, [
                $node_id,
                $mac,
            ]);
        }

        http_response_code(201);
        echo json_encode(['id' => $node_id, 'message' => 'Node created successfully']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function handle_get_first_free_ip($netid) {
    init_lms_components();
    api_check_permission('network_management');
    global $DB, $auth, $SYSLOG, $LMSCache;

    $netid = (int) $netid;
    if ($netid <= 0) {
        send_error(400, 'Invalid network id');
    }

    try {
        $networkManager = new LMSNetworkManager($DB, $auth, $LMSCache, $SYSLOG);
        $network = $networkManager->GetNetworkRecord($netid, 1, 256, true);
        $ip = null;

        if (!empty($network['nodes']['address'])) {
            $count = count($network['nodes']['address']);
            for ($i = 0; $i < $count; $i++) {
                $nodeId = $network['nodes']['id'][$i] ?? 0;
                $nodeName = $network['nodes']['name'][$i] ?? '';
                if (empty($nodeId) && empty($nodeName)) {
                    $ip = $network['nodes']['address'][$i];
                    break;
                }
            }
        }

        if (empty($ip)) {
            send_error(404, 'No free IP address found for this network');
        }

        http_response_code(200);
        echo json_encode(['ip' => $ip]);
    } catch (Exception $e) {
        send_error(500, 'Error fetching first free IP: ' . $e->getMessage());
    }
}

function handle_get_suggested_ips($netid) {
    init_lms_components();
    api_check_permission('network_management');
    global $DB, $auth, $SYSLOG, $LMSCache;

    $netid = (int) $netid;
    if ($netid <= 0) {
        send_error(400, 'Invalid network id');
    }

    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
    if ($limit <= 0) $limit = 10;
    if ($limit > 256) $limit = 256; // Cap at 256 for safety

    try {
        $networkManager = new LMSNetworkManager($DB, $auth, $LMSCache, $SYSLOG);
        $network = $networkManager->GetNetworkRecord($netid, 1, 256, true);
        $ips = [];

        if (!empty($network['nodes']['address'])) {
            $count = count($network['nodes']['address']);
            for ($i = 0; $i < $count; $i++) {
                $nodeId = $network['nodes']['id'][$i] ?? 0;
                $nodeName = $network['nodes']['name'][$i] ?? '';
                if (empty($nodeId) && empty($nodeName)) {
                    $ips[] = $network['nodes']['address'][$i];
                    if (count($ips) >= $limit) {
                        break;
                    }
                }
            }
        }

        http_response_code(200);
        echo json_encode(['ips' => $ips]);
    } catch (Exception $e) {
        send_error(500, 'Error fetching suggested IPs: ' . $e->getMessage());
    }
}

function handle_get_tickets() {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
    $params = [];

    // Status filter: -1=nierozwiązane, -2=wszystkie, 0-7=konkretny
    if (isset($_GET['status'])) {
        $params['state'] = (int)$_GET['status'];
    } else {
        $params['state'] = -1;
    }

    // Owner filter: "me", "unassigned", lub user_id
    if (isset($_GET['owner'])) {
        if ($_GET['owner'] === 'me') {
            $params['owner'] = AUTH_USER_ID;
        } elseif ($_GET['owner'] === 'unassigned') {
            $params['owner'] = -1; // brak właściciela
        } else {
            $params['owner'] = (int)$_GET['owner'];
        }
    }

    // Queue filter
    if (isset($_GET['queue_id'])) {
        $params['queue'] = (int)$_GET['queue_id'];
    }

    // Priority filter
    if (isset($_GET['priority'])) {
        $params['priority'] = (int)$_GET['priority'];
    }

    // Deadline filter
    if (isset($_GET['deadline'])) {
        $now = time();
        switch ($_GET['deadline']) {
            case 'overdue':
                $params['deadline'] = -2; // przeterminowane
                break;
            case 'today':
                $params['todate'] = strtotime('today 23:59:59');
                $params['fromdate'] = strtotime('today 00:00:00');
                break;
            case 'week':
                $params['deadline'] = -3; // w ciągu 7 dni
                break;
        }
    }

    // Pagination
    if (isset($_GET['limit'])) {
        $params['limit'] = (int)$_GET['limit'];
    }
    if (isset($_GET['offset'])) {
        $params['offset'] = (int)$_GET['offset'];
    }

    // Sort
    if (isset($_GET['sort'])) {
        $sortMap = [
            'deadline' => 'deadline',
            'priority' => 'priority',
            'createtime' => 'createtime',
            'modtime' => 'modtime'
        ];
        if (isset($sortMap[$_GET['sort']])) {
            $params['order'] = $sortMap[$_GET['sort']];
            $params['direction'] = ($_GET['order'] ?? 'asc') === 'desc' ? 'desc' : 'asc';
        }
    }

    try {
        $tickets = $helpdesk->GetQueueContents($params);
        
        // GetQueueContents() returns an associative array with metadata (total, state, order, etc.)
        // Frontend expects a clean array of ticket objects
        // Filter out metadata keys and return only ticket objects
        if (is_array($tickets)) {
            $metadata_keys = ['total', 'state', 'order', 'direction', 'owner', 'removed', 
                              'priority', 'source', 'deadline', 'service', 'type', 
                              'unread', 'rights', 'fromdate', 'todate', 'watching'];
            $clean_tickets = [];
            foreach ($tickets as $key => $ticket) {
                // Only include numeric keys (actual tickets, not metadata)
                if (is_numeric($key) && is_array($ticket)) {
                    $clean_tickets[] = $ticket;
                }
            }
            $tickets = $clean_tickets;
        }
        
        http_response_code(200);
        echo json_encode($tickets ?: []);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching tickets: ' . $e->getMessage()]);
    }
}

function handle_get_ticket_details($id) {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
    try {
        $ticket = $helpdesk->GetTicketContents($id);
        if (!$ticket) {
            http_response_code(404);
            echo json_encode(['error' => 'Ticket not found']);
            return;
        }
        http_response_code(200);
        echo json_encode($ticket);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching ticket details: ' . $e->getMessage()]);
    }
}

function handle_update_ticket_status($id) {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
    $input = json_decode(file_get_contents('php://input'), true);
    $status = $input['status'] ?? null;
    if ($status === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Status is required']);
        return;
    }
    try {
        $helpdesk->TicketChange($id, ['state' => (int)$status]);
        http_response_code(200);
        echo json_encode(['message' => 'Ticket status updated']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error updating ticket: ' . $e->getMessage()]);
    }
}

function handle_create_ticket() {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
    $input = json_decode(file_get_contents('php://input'), true);

    // Walidacja wymaganych pól
    if (empty($input['queue_id'])) {
        send_error(400, 'Queue ID is required');
        return;
    }
    if (empty($input['subject'])) {
        send_error(400, 'Subject is required');
        return;
    }

    try {
        $ticket = [
            'queue' => (int)$input['queue_id'],
            'subject' => trim($input['subject']),
            'body' => trim($input['body'] ?? ''),
            'customerid' => !empty($input['customer_id']) ? (int)$input['customer_id'] : null,
            'priority' => isset($input['priority']) ? (int)$input['priority'] : 0,
            'requestor' => trim($input['requestor_name'] ?? ''),
            'requestor_phone' => trim($input['requestor_phone'] ?? ''),
            'requestor_mail' => trim($input['requestor_email'] ?? ''),
            'source' => 4, // RT_SOURCE_PERSONAL (zgłoszenie osobiste/mobilne)
            'owner' => AUTH_USER_ID, // przypisz do twórcy
        ];

        if (!empty($input['deadline'])) {
            $ticket['deadline'] = (int)$input['deadline'];
        }
        if (!empty($input['node_id'])) {
            $ticket['nodeid'] = (int)$input['node_id'];
        }

        $ticketId = $helpdesk->TicketAdd($ticket);

        if ($ticketId) {
            $newTicket = $helpdesk->GetTicketContents($ticketId);
            http_response_code(201);
            echo json_encode([
                'id' => $ticketId,
                'subject' => $newTicket['subject'] ?? $ticket['subject'],
                'state' => $newTicket['state'] ?? 0,
                'createtime' => $newTicket['createtime'] ?? time()
            ]);
        } else {
            send_error(500, 'Failed to create ticket');
        }
    } catch (Exception $e) {
        send_error(500, 'Error creating ticket: ' . $e->getMessage());
    }
}

function handle_update_ticket($id) {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
    $input = json_decode(file_get_contents('php://input'), true);

    // Sprawdź czy zgłoszenie istnieje
    $ticket = $helpdesk->GetTicketContents($id);
    if (!$ticket) {
        send_error(404, 'Ticket not found');
        return;
    }

    $changes = [];

    if (isset($input['owner'])) {
        $changes['owner'] = (int)$input['owner'];
    }
    if (isset($input['priority'])) {
        $changes['priority'] = (int)$input['priority'];
    }
    if (isset($input['deadline'])) {
        $changes['deadline'] = (int)$input['deadline'];
    }
    if (isset($input['state'])) {
        $changes['state'] = (int)$input['state'];
    }
    if (isset($input['subject'])) {
        $changes['subject'] = trim($input['subject']);
    }

    if (empty($changes)) {
        send_error(400, 'No changes provided');
        return;
    }

    try {
        $helpdesk->TicketChange($id, $changes);
        $updatedTicket = $helpdesk->GetTicketContents($id);
        http_response_code(200);
        echo json_encode($updatedTicket);
    } catch (Exception $e) {
        send_error(500, 'Error updating ticket: ' . $e->getMessage());
    }
}

function handle_add_ticket_message($id) {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
    $input = json_decode(file_get_contents('php://input'), true);

    // Sprawdź czy zgłoszenie istnieje
    $ticket = $helpdesk->GetTicketContents($id);
    if (!$ticket) {
        send_error(404, 'Ticket not found');
        return;
    }

    if (empty($input['body'])) {
        send_error(400, 'Message body is required');
        return;
    }

    try {
        $message = [
            'ticketid' => (int)$id,
            'body' => trim($input['body']),
            'type' => ($input['type'] ?? 'note') === 'note' ? 1 : 0, // 1=notatka, 0=wiadomość
            'userid' => AUTH_USER_ID,
        ];

        $messageId = $helpdesk->TicketMessageAdd($message);

        if ($messageId) {
            http_response_code(201);
            echo json_encode([
                'id' => $messageId,
                'ticketid' => (int)$id,
                'body' => $message['body'],
                'createtime' => time(),
                'type' => $message['type']
            ]);
        } else {
            send_error(500, 'Failed to add message');
        }
    } catch (Exception $e) {
        send_error(500, 'Error adding message: ' . $e->getMessage());
    }
}

function handle_assign_ticket($id) {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);

    // Sprawdź czy zgłoszenie istnieje
    $ticket = $helpdesk->GetTicketContents($id);
    if (!$ticket) {
        send_error(404, 'Ticket not found');
        return;
    }

    try {
        $changes = ['owner' => AUTH_USER_ID];

        // Jeśli zgłoszenie jest nowe, zmień na otwarte
        if ((int)$ticket['state'] === 0) { // RT_NEW
            $changes['state'] = 1; // RT_OPEN
        }

        $helpdesk->TicketChange($id, $changes);

        $updatedTicket = $helpdesk->GetTicketContents($id);
        http_response_code(200);
        echo json_encode([
            'id' => (int)$id,
            'owner' => AUTH_USER_ID,
            'ownername' => $updatedTicket['ownername'] ?? null,
            'state' => (int)$updatedTicket['state']
        ]);
    } catch (Exception $e) {
        send_error(500, 'Error assigning ticket: ' . $e->getMessage());
    }
}

function handle_get_queues() {
    global $DB, $auth, $SYSLOG;
    api_check_permission('helpdesk_operation');
    $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
    try {
        $queues = $helpdesk->GetQueueList([]);
        http_response_code(200);
        echo json_encode($queues);
    } catch (Exception $e) {
         http_response_code(500);
         echo json_encode(['error' => 'Error fetching queues: ' . $e->getMessage()]);
    }
}

function handle_get_nodes() {
    global $DB, $auth, $SYSLOG, $LMSCache;
    api_check_permission('node_management');
    $nodeManager = new LMSNodeManager($DB, $auth, $LMSCache, $SYSLOG);
    $params = [];
    if (isset($_GET['search'])) {
        $params['name'] = $_GET['search'];
    }
    $limit = (int)($_GET['limit'] ?? 20);
    $params['limit'] = $limit;
    
    try {
        $nodes = $nodeManager->GetNodeList($params);
        http_response_code(200);
        echo json_encode($nodes);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching nodes: ' . $e->getMessage()]);
    }
}

function handle_get_node_details($id) {
    global $DB, $auth, $SYSLOG, $LMSCache;
    api_check_permission('node_management');
    $nodeManager = new LMSNodeManager($DB, $auth, $LMSCache, $SYSLOG);
    try {
        $node = $nodeManager->GetNode($id);
        if (!$node) {
            http_response_code(404);
            echo json_encode(['error' => 'Node not found']);
            return;
        }

        // Get all MAC addresses for this node
        $macs = $DB->GetCol('SELECT mac FROM macs WHERE nodeid = ? ORDER BY id', [$id]);
        $node['macs'] = $macs ?: [];
        $node['mac'] = !empty($macs) ? $macs[0] : null; // First MAC for backward compatibility

        // Format IP address
        if (isset($node['ipaddr']) && is_numeric($node['ipaddr'])) {
            $node['ipaddr'] = long2ip($node['ipaddr']);
        }

        // Get owner info
        if (!empty($node['ownerid'])) {
            $owner = $DB->GetRow('SELECT id, name, lastname FROM customers WHERE id = ?', [$node['ownerid']]);
            if ($owner) {
                $node['owner'] = trim($owner['lastname'] . ' ' . $owner['name']);
            }
        }

        // Ensure all required fields are present
        $node['access'] = (int)($node['access'] ?? 0);
        $node['warning'] = (int)($node['warning'] ?? 0);
        $node['lastonline'] = (int)($node['lastonline'] ?? 0);
        $node['info'] = $node['info'] ?? '';

        // Calculate online status
        $now = time();
        $node['online'] = $node['lastonline'] && ($now - $node['lastonline']) < 900;

        http_response_code(200);
        echo json_encode($node);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching node: ' . $e->getMessage()]);
    }
}

function handle_update_node($id) {
    global $DB, $auth, $SYSLOG, $LMSCache;
    api_check_permission('node_management');
    $nodeManager = new LMSNodeManager($DB, $auth, $LMSCache, $SYSLOG);
    $input = json_decode(file_get_contents('php://input'), true);

    try {
        $node = $nodeManager->GetNode($id);
        if (!$node) {
            http_response_code(404);
            echo json_encode(['error' => 'Node not found']);
            return;
        }

        $data = $node;
        $data['id'] = $id;

        // Basic fields
        if (isset($input['name'])) $data['name'] = $input['name'];
        if (isset($input['ip_address'])) $data['ipaddr'] = $input['ip_address'];
        if (isset($input['latitude'])) $data['latitude'] = $input['latitude'];
        if (isset($input['longitude'])) $data['longitude'] = $input['longitude'];

        // Extended fields
        if (isset($input['access'])) $data['access'] = (int)$input['access'];
        if (isset($input['warning'])) $data['warning'] = (int)$input['warning'];
        if (isset($input['info'])) $data['info'] = Utils::removeInsecureHtml($input['info']);

        // Update node using NodeUpdate
        $nodeManager->NodeUpdate($data);

        // Handle MAC addresses
        if (isset($input['macs']) && is_array($input['macs'])) {
            // Delete existing MACs
            $DB->Execute('DELETE FROM macs WHERE nodeid = ?', [$id]);

            // Insert new MACs
            foreach ($input['macs'] as $mac) {
                $mac = trim($mac);
                if (!empty($mac)) {
                    // Normalize MAC address format
                    $mac = strtoupper(preg_replace('/[^A-F0-9]/', '', $mac));
                    if (strlen($mac) === 12) {
                        $mac = implode(':', str_split($mac, 2));
                    }
                    $DB->Execute('INSERT INTO macs (nodeid, mac) VALUES (?, ?)', [$id, $mac]);
                }
            }
        } elseif (isset($input['mac_address'])) {
            // Backward compatibility - single MAC
            $mac = trim($input['mac_address']);
            if (!empty($mac)) {
                $mac = strtoupper(preg_replace('/[^A-F0-9]/', '', $mac));
                if (strlen($mac) === 12) {
                    $mac = implode(':', str_split($mac, 2));
                }
                $DB->Execute('UPDATE macs SET mac = ? WHERE nodeid = ? LIMIT 1', [$mac, $id]);
            }
        }

        http_response_code(200);
        echo json_encode(['success' => true, 'id' => (int)$id, 'message' => 'Node updated']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error updating node: ' . $e->getMessage()]);
    }
}

function handle_dashboard_stats() {
    global $DB, $auth, $SYSLOG, $LMS, $LMSCache, $CSTATUSES;
    
    // Initialize components if needed
    init_lms_components();
    
    // Define RT constants if not already defined (needed for RTStats)
    if (!defined('RT_NEW')) {
        define('RT_NEW', 0);
        define('RT_OPEN', 1);
        define('RT_RESOLVED', 2);
        define('RT_DEAD', 3);
    }
    
    // Define customer status constants if not already defined (needed for CustomerStats)
    if (!defined('CSTATUS_INTERESTED')) {
        define('CSTATUS_INTERESTED', 1);
        define('CSTATUS_WAITING', 2);
        define('CSTATUS_CONNECTED', 3);
        define('CSTATUS_DISCONNECTED', 4);
        define('CSTATUS_DEBT_COLLECTION', 5);
        define('CSTATUS_LAST', 5);
    }
    
    // Define $CSTATUSES global if not already defined (needed for CustomerStats)
    if (!isset($CSTATUSES) || empty($CSTATUSES)) {
        $CSTATUSES = array(
            CSTATUS_CONNECTED => array('alias' => 'connected'),
            CSTATUS_WAITING => array('alias' => 'awaiting'),
            CSTATUS_INTERESTED => array('alias' => 'interested'),
            CSTATUS_DISCONNECTED => array('alias' => 'disconnected'),
            CSTATUS_DEBT_COLLECTION => array('alias' => 'debtcollection')
        );
    }
    
    try {
        $helpdesk = new LMSHelpdeskManager($DB, $auth, null, $SYSLOG);
        $nodeManager = new LMSNodeManager($DB, $auth, $LMSCache, $SYSLOG);
        
        $userid = Auth::GetCurrentUser();
        
        // Statystyki zgłoszeń (globalne)
        $rtStats = $LMS->RTStats();
        $ticketStats = [
            'new' => 0,
            'open' => 0,
            'resolved' => 0
        ];
        
        if ($rtStats && is_array($rtStats)) {
            foreach ($rtStats as $stat) {
                $ticketStats['new'] += (int)($stat['new'] ?? 0);
                $ticketStats['open'] += (int)($stat['opened'] ?? 0);
                $ticketStats['resolved'] += (int)($stat['resolved'] ?? 0);
            }
        }
        
        // Moje zgłoszenia (filtrowane per user)
        $myTickets = [
            'new' => 0,
            'open' => 0
        ];
        
        $categories = $helpdesk->GetUserCategories($userid);
        if (!empty($categories)) {
            $catids = [];
            foreach ($categories as $category) {
                $catids[] = $category['id'];
            }
            
            $myNew = $DB->GetOne(
                'SELECT COUNT(DISTINCT t.id)
                FROM rttickets t
                LEFT JOIN rtticketcategories tc ON t.id = tc.ticketid
                LEFT JOIN rtrights r ON r.queueid = t.queueid AND r.userid = ?
                WHERE tc.categoryid IN (' . implode(',', $catids) . ')
                AND (r.rights > 0 OR t.owner = ? OR t.verifierid = ?)
                AND t.state = ' . RT_NEW,
                [$userid, $userid, $userid]
            );
            
            $myOpen = $DB->GetOne(
                'SELECT COUNT(DISTINCT t.id)
                FROM rttickets t
                LEFT JOIN rtticketcategories tc ON t.id = tc.ticketid
                LEFT JOIN rtrights r ON r.queueid = t.queueid AND r.userid = ?
                WHERE tc.categoryid IN (' . implode(',', $catids) . ')
                AND (r.rights > 0 OR t.owner = ? OR t.verifierid = ?)
                AND t.state = ' . RT_OPEN,
                [$userid, $userid, $userid]
            );
            
            $myTickets['new'] = (int)$myNew;
            $myTickets['open'] = (int)$myOpen;
        }
        
        // Statystyki węzłów (bez with_warning)
        $nodeStats = $LMS->NodeStats();
        $nodes = [
            'online' => (int)($nodeStats['online'] ?? 0),
            'total' => (int)($nodeStats['connected'] ?? 0) + (int)($nodeStats['disconnected'] ?? 0)
        ];
        
        // Statystyki klientów
        $customerStats = $LMS->CustomerStats();
        $customers = [
            'total' => (int)($customerStats['total'] ?? 0),
            'active' => 0
        ];
        
        // Sumuj aktywnych klientów (status 3 = aktywny w LMS)
        if (isset($customerStats['indebted'])) {
            $customers['active'] = $customers['total'] - (int)($customerStats['indebted'] ?? 0);
        } else {
            $customers['active'] = $customers['total'];
        }
        
        // Pilne zadania - zgłoszenia z deadline w ciągu 24h
        $urgentTickets = [];
        
        if (!empty($categories)) {
            $catids = [];
            foreach ($categories as $category) {
                $catids[] = $category['id'];
            }
            
            $now = time();
            $deadlineThreshold = $now + (24 * 60 * 60); // 24 godziny
            
            $urgent = $DB->GetAll(
                'SELECT t.id, t.subject, t.deadline, t.state, c.name AS customername
                FROM rttickets t
                LEFT JOIN rtticketcategories tc ON t.id = tc.ticketid
                LEFT JOIN rtrights r ON r.queueid = t.queueid AND r.userid = ?
                LEFT JOIN customers c ON t.customerid = c.id
                WHERE tc.categoryid IN (' . implode(',', $catids) . ')
                AND (r.rights > 0 OR t.owner = ? OR t.verifierid = ?)
                AND t.deadline > 0 AND t.deadline <= ?
                AND t.state NOT IN (' . RT_RESOLVED . ', ' . RT_DEAD . ')
                ORDER BY t.deadline ASC
                LIMIT 5',
                [$userid, $userid, $userid, $deadlineThreshold]
            );
            
            if ($urgent) {
                foreach ($urgent as $ticket) {
                    $urgentTickets[] = [
                        'type' => 'ticket',
                        'id' => (int)$ticket['id'],
                        'subject' => $ticket['subject'],
                        'deadline' => (int)$ticket['deadline'],
                        'state' => (int)$ticket['state'],
                        'customername' => $ticket['customername'] ?? ''
                    ];
                }
            }
        }
        
        // Wydarzenia dzisiejsze (events_today)
        $eventsToday = [];
        $todayStart = mktime(0, 0, 0);
        $todayEnd = mktime(23, 59, 59);
        
        $todayEvents = $DB->GetAll(
            'SELECT e.id, e.title, e.begintime, e.type, c.name AS customername
            FROM events e
            LEFT JOIN eventassignments ea ON e.id = ea.eventid
            LEFT JOIN customers c ON e.customerid = c.id
            WHERE (ea.userid = ? OR e.userid = ?)
            AND e.begintime >= ? AND e.begintime <= ?
            AND e.closed = 0
            ORDER BY e.begintime ASC
            LIMIT 5',
            [$userid, $userid, $todayStart, $todayEnd]
        );
        
        if ($todayEvents) {
            foreach ($todayEvents as $event) {
                $eventsToday[] = [
                    'type' => 'event',
                    'id' => (int)$event['id'],
                    'title' => $event['title'],
                    'begintime' => (int)$event['begintime'],
                    'eventtype' => (int)($event['type'] ?? 0),
                    'customername' => $event['customername'] ?? ''
                ];
            }
        }
        
        $result = [
            'tickets' => $ticketStats,
            'my_tickets' => $myTickets,
            'nodes' => $nodes,
            'customers' => $customers,
            'urgent' => $urgentTickets,
            'events_today' => $eventsToday
        ];
        
        http_response_code(200);
        echo json_encode($result);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching dashboard stats: ' . $e->getMessage()]);
    }
}

/**
function handle_update_client($id) {
    global $DB, $auth, $SYSLOG, $CUSTOMERFLAGS;
    api_check_permission('customer_management');
    
    // Inicjalizacja komponentów LMS
    init_lms_components();

    // Stałe kontaktów
    if (!defined('CONTACT_EMAIL')) define('CONTACT_EMAIL', 8);
    if (!defined('CONTACT_LANDLINE')) define('CONTACT_LANDLINE', 4);
    if (!defined('CONTACT_MOBILE')) define('CONTACT_MOBILE', 1);

    $input = json_decode(file_get_contents('php://input'), true);

    // Sprawdź czy klient istnieje
    $exists = $DB->GetOne('SELECT id FROM customers WHERE id = ?', [$id]);
    if (!$exists) {
        send_error(404, 'Client not found');
    }

    // Pobierz aktualne dane klienta, aby uzupełnić brakujące pola
    $customerManager = new LMSCustomerManager($DB, $auth, null, $SYSLOG);
    $currentData = $customerManager->GetCustomer($id);

    // Przygotuj dane do aktualizacji
    // Mapuj pola wejściowe na format LMS, jeśli nie podano, użyj aktualnych lub pustych
    $data = [
        'id' => $id,
        'name' => $input['name'] ?? $currentData['name'],
        'lastname' => $input['lastname'] ?? $currentData['lastname'],
        'status' => $input['status'] ?? $currentData['status'],
        'type' => $input['type'] ?? $currentData['type'],
        'ten' => $input['taxid'] ?? $input['ten'] ?? $currentData['ten'], // NIP
        'ssn' => $input['ssn'] ?? $currentData['ssn'], // PESEL
        'regon' => $input['regon'] ?? $currentData['regon'],
        'notes' => $input['notes'] ?? $currentData['notes'],
        'info' => $input['info'] ?? $currentData['info'],
        'message' => $input['message'] ?? $currentData['message'],
        'pin' => $input['pin'] ?? $currentData['pin'],
        
        // Pola wymagane przez customerUpdate, nawet jeśli puste/domyślne
        'altname' => $input['altname'] ?? $currentData['altname'],
        'ict' => $input['ict'] ?? $currentData['ict'] ?? 0,
        'icn' => $input['icn'] ?? $currentData['icn'],
        'icexpires' => $input['icexpires'] ?? $currentData['icexpires'],
        'rbename' => $input['rbename'] ?? $currentData['rbename'],
        'rbe' => $input['rbe'] ?? $currentData['rbe'],
        'cutoffstop' => $input['cutoffstop'] ?? $currentData['cutoffstop'],
        'divisionid' => $input['divisionid'] ?? $currentData['divisionid'],
        'paytime' => $input['paytime'] ?? $currentData['paytime'],
        'paytype' => $input['paytype'] ?? $currentData['paytype'],
        'flags' => $input['flags'] ?? [], // TODO: Obsługa flag
        'origin' => $input['origin'] ?? $currentData['origin'],
        'documentmemo' => $input['documentmemo'] ?? $currentData['documentmemo'],
        'consents' => $input['consents'] ?? [], // TODO: Obsługa zgód
        'addresses' => []
    ];

    // Walidacja
    if (empty($data['lastname'])) {
        send_error(400, 'Lastname/Name is required');
    }

    // Obsługa adresów
    // W tej prostej wersji obsługujemy edycję głównego adresu (Billing)
    // Jeśli w input jest 'address', aktualizujemy adres billingowy
    
    // Pobierz aktualne adresy
    $currentAddresses = $customerManager->getCustomerAddresses($id);
    
    // Znajdź ID adresu billingowego lub stwórz nowy
    $billingAddressId = null;
    foreach ($currentAddresses as $addr) {
        if ($addr['location_address_type'] == 1) { // 1 = BILLING_ADDRESS
            $billingAddressId = $addr['address_id'];
            break;
        }
    }

    $addressInput = $input['address'] ?? null;
    if ($addressInput) {
        $addressData = [
            'location_address_type' => 1, // BILLING
            'location_zip' => $addressInput['zip'] ?? '',
            'location_city_name' => $addressInput['city'] ?? '',
            'location_street_name' => $addressInput['street'] ?? '',
            'location_house' => $addressInput['house'] ?? '',
            'location_flat' => $addressInput['flat'] ?? '',
            'location_country_id' => 1, // Default Poland
        ];

        if ($billingAddressId) {
            $addressData['address_id'] = $billingAddressId;
        }

        $data['addresses'][] = $addressData;
    } else {
        // Jeśli nie przesłano adresu, zachowaj istniejące (technicznie customerUpdate wymaga przesłania adresów,
        // inaczej te nieprzesłane mogą zostać usunięte w zależności od implementacji, tutaj customerUpdate
        // usuwa stare adresy których nie ma w nowych. Więc musimy przepisać stare jeśli ich nie zmieniamy)
        // DLA UPROSZCZENIA MVP: Zakładamy, że frontend zawsze wysyła adres przy edycji.
        // Jeśli jednak nie wysłał, wstawiamy obecne.
         foreach ($currentAddresses as $addr) {
             // Mapowanie formatu z DB na format do zapisu
             $data['addresses'][] = [
                 'address_id' => $addr['address_id'],
                 'location_address_type' => $addr['location_address_type'],
                 'location_zip' => $addr['location_zip'],
                 'location_city_name' => $addr['location_city_name'],
                 'location_street_name' => $addr['location_street_name'],
                 'location_house' => $addr['location_house'],
                 'location_flat' => $addr['location_flat'],
                 // ... inne pola jeśli potrzebne
             ];
         }
    }

    try {
        $DB->BeginTrans();
        
        // 1. Aktualizacja danych klienta i adresów
        $customerManager->customerUpdate($data);

        // 2. Synchronizacja kontaktów
        if (isset($input['contacts']) && is_array($input['contacts'])) {
            // Pobierz aktualne kontakty z bazy
            $existingContacts = $DB->GetAll('SELECT id FROM customercontacts WHERE customerid = ?', [$id]);
            $existingIds = array_column($existingContacts, 'id');
            
            $incomingIds = [];

            foreach ($input['contacts'] as $contact) {
                $contactId = $contact['id'] ?? null;
                $val = $contact['contact'] ?? '';
                $type = $contact['type'] ?? 8; // Default email
                $name = $contact['name'] ?? '';

                if (empty($val)) continue;

                if ($contactId && in_array($contactId, $existingIds)) {
                    // Update
                    $DB->Execute('UPDATE customercontacts SET contact = ?, type = ?, name = ? WHERE id = ?',
                        [$val, $type, $name, $contactId]
                    );
                    $incomingIds[] = $contactId;
                } else {
                    // Insert
                    $DB->Execute('INSERT INTO customercontacts (customerid, type, contact, name) VALUES (?, ?, ?, ?)',
                        [$id, $type, $val, $name]
                    );
                    // Nowe ID nie musi być śledzone do usuwania, bo i tak nie ma go w existingIds
                }
            }

            // Delete missing contacts
            $toDelete = array_diff($existingIds, $incomingIds);
            if (!empty($toDelete)) {
                $DB->Execute('DELETE FROM customercontacts WHERE id IN (' . implode(',', $toDelete) . ')');
            }
        }

        $DB->CommitTrans();
        
        http_response_code(200);
        echo json_encode(['message' => 'Client updated successfully']);

    } catch (Exception $e) {
        $DB->RollbackTrans();
        send_error(500, 'Update failed: ' . $e->getMessage());
    }
}



/**
 * Toggle node access (connected/disconnected)
 */
function handle_toggle_node_access($id) {
    global $DB, $auth, $SYSLOG, $LMSCache;
    api_check_permission('node_connections');

    try {
        $nodeManager = new LMSNodeManager($DB, $auth, $LMSCache, $SYSLOG);

        // Check if node exists
        $node = $nodeManager->GetNode($id);
        if (!$node) {
            http_response_code(404);
            echo json_encode(['error' => 'Node not found']);
            return;
        }

        // Get input (optional - if not provided, toggle current state)
        $input = json_decode(file_get_contents('php://input'), true);

        if (isset($input['access'])) {
            // Explicit set
            $access = (int)$input['access'];
        } else {
            // Toggle
            $access = $node['access'] ? 0 : 1;
        }

        // Use NodeSet to change access
        $result = $nodeManager->NodeSet($id, $access);

        // Get updated node
        $updatedNode = $nodeManager->GetNode($id);

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'id' => (int)$id,
            'access' => (int)$updatedNode['access'],
            'message' => $updatedNode['access'] ? 'Node enabled' : 'Node disabled'
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error toggling node access: ' . $e->getMessage()]);
    }
}

/**
 * Toggle node warning (notice on/off)
 */
function handle_toggle_node_warning($id) {
    global $DB, $auth, $SYSLOG, $LMSCache;
    api_check_permission('node_management');

    try {
        $nodeManager = new LMSNodeManager($DB, $auth, $LMSCache, $SYSLOG);

        // Check if node exists
        $node = $nodeManager->GetNode($id);
        if (!$node) {
            http_response_code(404);
            echo json_encode(['error' => 'Node not found']);
            return;
        }

        // Get input (optional)
        $input = json_decode(file_get_contents('php://input'), true);

        if (isset($input['warning'])) {
            // Explicit set
            $nodeManager->NodeSetWarn($id, (int)$input['warning']);
        } else {
            // Toggle
            $nodeManager->NodeSwitchWarn($id);
        }

        // Get updated node
        $updatedNode = $nodeManager->GetNode($id);

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'id' => (int)$id,
            'warning' => (int)$updatedNode['warning'],
            'message' => $updatedNode['warning'] ? 'Warning enabled' : 'Warning disabled'
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error toggling node warning: ' . $e->getMessage()]);
    }
}

/**
 * Delete node
 */
function handle_delete_node($id) {
    global $DB, $auth, $SYSLOG, $LMSCache;
    api_check_permission('node_management');

    try {
        $nodeManager = new LMSNodeManager($DB, $auth, $LMSCache, $SYSLOG);

        // Check if node exists and get owner
        $node = $nodeManager->GetNode($id);
        if (!$node) {
            http_response_code(404);
            echo json_encode(['error' => 'Node not found']);
            return;
        }

        $ownerid = $node['ownerid'];

        // Delete the node
        $nodeManager->DeleteNode($id);

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Node deleted',
            'customer_id' => (int)$ownerid
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error deleting node: ' . $e->getMessage()]);
    }
}

/**
 * Global search across customers, nodes, and tickets
 */
function handle_global_search() {
    global $DB, $auth, $SYSLOG, $LMSCache;

    try {
        $query = trim($_GET['q'] ?? '');
        $types = isset($_GET['types']) ? explode(',', $_GET['types']) : ['customer', 'node', 'ticket'];
        $limit = min((int)($_GET['limit'] ?? 10), 30);

        if (strlen($query) < 2) {
            http_response_code(400);
            echo json_encode(['error' => 'Query must be at least 2 characters']);
            return;
        }

        $results = [
            'customers' => [],
            'nodes' => [],
            'tickets' => []
        ];

        $searchPattern = '%' . $query . '%';

        // Check if query is an ID (starts with #)
        $isIdSearch = preg_match('/^#(\d+)$/', $query, $idMatch);
        $searchId = $isIdSearch ? (int)$idMatch[1] : null;

        // Search customers
        if (in_array('customer', $types) && api_has_permission('customer_view')) {
            $sql = "SELECT DISTINCT
                c.id,
                c.name,
                c.lastname,
                " . $DB->Concat('c.lastname', "' '", 'c.name') . " AS fullname,
                c.status,
                c.ten AS taxid,
                a.city,
                a.street,
                a.house,
                a.flat
            FROM customers c
            LEFT JOIN customer_addresses ca ON ca.customer_id = c.id
            LEFT JOIN addresses a ON a.id = ca.address_id
            LEFT JOIN customercontacts cc ON cc.customerid = c.id
            WHERE c.deleted = 0 AND (";

            $params = [];
            $conditions = [];

            if ($searchId) {
                $conditions[] = "c.id = ?";
                $params[] = $searchId;
            } else {
                $conditions[] = "c.name LIKE ?";
                $conditions[] = "c.lastname LIKE ?";
                $conditions[] = $DB->Concat('c.lastname', "' '", 'c.name') . " LIKE ?";
                $conditions[] = "c.ten LIKE ?";
                $conditions[] = "c.ssn LIKE ?";
                
                // Address search
                $conditions[] = "a.street LIKE ?";
                $conditions[] = "a.city LIKE ?";
                $conditions[] = "a.zip LIKE ?";
                
                // Contact search
                $conditions[] = "cc.contact LIKE ?";
                $conditions[] = "cc.name LIKE ?";

                // Params for basic fields (5) + Address (3) + Contact (2) = 10 params
                $params = array_fill(0, 10, $searchPattern);
            }

            $sql .= implode(' OR ', $conditions) . ") ORDER BY c.lastname, c.name LIMIT ?";
            $params[] = $limit;

            $customers = $DB->GetAll($sql, $params);

            if ($customers) {
                foreach ($customers as $c) {
                    $addrParts = [];
                    if (!empty($c['street'])) {
                        $addrParts[] = $c['street'] . ' ' . $c['house'] . ($c['flat'] ? '/' . $c['flat'] : '');
                    }
                    if (!empty($c['city'])) {
                        $addrParts[] = $c['city'];
                    }

                    $results['customers'][] = [
                        'type' => 'customer',
                        'id' => (int)$c['id'],
                        'name' => trim($c['lastname'] . ' ' . $c['name']),
                        'lastname' => $c['lastname'], // Needed for frontend
                        'address' => implode(', ', $addrParts), // Needed for frontend
                        'description' => $c['taxid'] ? 'NIP: ' . $c['taxid'] : '',
                        'icon' => 'customer-' . ($c['status'] == 3 ? 'connected' : 'disconnected'),
                        'action' => '/clients/' . $c['id']
                    ];
                }
            }
        }

        // Search nodes
        if (in_array('node', $types) && api_has_permission('node_management')) {
            $sql = "SELECT
                n.id,
                n.name,
                INET_NTOA(n.ipaddr) AS ip,
                n.access,
                n.lastonline,
                " . $DB->Concat('c.lastname', "' '", 'c.name') . " AS owner
            FROM vnodes n
            LEFT JOIN customers c ON n.ownerid = c.id
            WHERE n.ownerid > 0 AND (";

            $params = [];
            $conditions = [];

            if ($searchId) {
                $conditions[] = "n.id = ?";
                $params[] = $searchId;
            } else {
                $conditions[] = "n.name LIKE ?";
                $conditions[] = "n.mac LIKE ?";
                $conditions[] = "INET_NTOA(n.ipaddr) LIKE ?";
                $params = array_fill(0, 3, $searchPattern);
            }

            $sql .= implode(' OR ', $conditions) . ") ORDER BY n.name LIMIT ?";
            $params[] = $limit;

            $nodes = $DB->GetAll($sql, $params);

            if ($nodes) {
                $now = time();
                foreach ($nodes as $n) {
                    $isOnline = $n['lastonline'] && ($now - $n['lastonline']) < 900; // 15 min
                    $results['nodes'][] = [
                        'type' => 'node',
                        'id' => (int)$n['id'],
                        'name' => $n['name'],
                        'description' => 'IP: ' . $n['ip'] . ' | ' . $n['owner'],
                        'icon' => 'node-' . ($isOnline ? 'online' : 'offline'),
                        'action' => '/nodes/' . $n['id'],
                        'access' => (int)$n['access'],
                        'online' => $isOnline
                    ];
                }
            }
        }

        // Search tickets
        if (in_array('ticket', $types) && api_has_permission('helpdesk_operation')) {
            // Define RT constants if not already defined
            if (!defined('RT_RESOLVED')) {
                define('RT_NEW', 0);
                define('RT_OPEN', 1);
                define('RT_RESOLVED', 2);
                define('RT_DEAD', 3);
            }

            $sql = "SELECT
                t.id,
                t.subject,
                t.state,
                " . $DB->Concat('c.lastname', "' '", 'c.name') . " AS customername
            FROM rttickets t
            LEFT JOIN customers c ON t.customerid = c.id
            WHERE t.deleted = 0 AND (";

            $params = [];
            $conditions = [];

            if ($searchId) {
                $conditions[] = "t.id = ?";
                $params[] = $searchId;
            } else {
                $conditions[] = "t.subject LIKE ?";
                $conditions[] = "t.requestor LIKE ?";
                $params = array_fill(0, 2, $searchPattern);
            }

            $sql .= implode(' OR ', $conditions) . ") ORDER BY t.createtime DESC LIMIT ?";
            $params[] = $limit;

            $tickets = $DB->GetAll($sql, $params);

            if ($tickets) {
                $stateNames = ['Nowy', 'Otwarty', 'Rozwiązany', 'Zamknięty'];
                foreach ($tickets as $t) {
                    $results['tickets'][] = [
                        'type' => 'ticket',
                        'id' => (int)$t['id'],
                        'name' => '#' . $t['id'] . ' ' . $t['subject'],
                        'description' => ($t['customername'] ?? 'Brak klienta') . ' | ' . ($stateNames[$t['state']] ?? 'Nieznany'),
                        'icon' => 'ticket-' . ($t['state'] == 0 ? 'new' : ($t['state'] == 1 ? 'open' : 'resolved')),
                        'action' => '/tickets/' . $t['id'],
                        'state' => (int)$t['state']
                    ];
                }
            }
        }

        http_response_code(200);
        echo json_encode([
            'results' => $results,
            'query' => $query,
            'counts' => [
                'customers' => count($results['customers']),
                'nodes' => count($results['nodes']),
                'tickets' => count($results['tickets'])
            ]
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error in global search: ' . $e->getMessage()]);
    }
}

/**
 * Get full map data (devices, nodes, links, radiosectors)
 * Based on original LMS map.inc.php
 */
function handle_get_map_data() {
    global $DB;
    api_check_permission('network_management');

    // Load definitions for link types
    if (!defined('LINKTYPE_WIRE')) {
        require_once __DIR__ . '/../lib/definitions.php';
    }

    try {
        $time_now = time();
        $lastonline_limit = 600; // 10 minutes default

        // Get devices with GPS coordinates
        $devices = $DB->GetAllByKey(
            'SELECT
                n.id,
                n.name,
                va.location,
                ' . $DB->GroupConcat('INET_NTOA(CASE WHEN vnodes.ownerid IS NULL THEN vnodes.ipaddr ELSE NULL END)', ',', true) . ' AS ipaddr,
                ' . $DB->GroupConcat('CASE WHEN vnodes.ownerid IS NULL THEN vnodes.id ELSE NULL END', ',', true) . ' AS nodeid,
                MAX(vnodes.lastonline) AS lastonline,
                (CASE WHEN nn.latitude IS NOT NULL AND n.netnodeid > 0 THEN nn.latitude ELSE n.latitude END) AS lat,
                (CASE WHEN nn.longitude IS NOT NULL AND n.netnodeid > 0 THEN nn.longitude ELSE n.longitude END) AS lon,
                ' . $DB->GroupConcat('rs.id') . ' AS radiosector_ids,
                n.ownerid
            FROM netdevices n
            LEFT JOIN vaddresses va ON va.id = n.address_id
            LEFT JOIN netnodes nn ON nn.id = n.netnodeid
            LEFT JOIN vnodes ON n.id = vnodes.netdev
            LEFT JOIN netradiosectors rs ON rs.netdev = n.id
            WHERE ((nn.latitude IS NULL AND n.latitude IS NOT NULL) OR nn.latitude IS NOT NULL)
                AND ((nn.longitude IS NULL AND n.longitude IS NOT NULL) OR nn.longitude IS NOT NULL)
            GROUP BY n.id, n.name, va.location, n.latitude, n.longitude, nn.latitude, nn.longitude, n.ownerid, n.netnodeid',
            'id'
        );

        $devlinks = null;

        if ($devices) {
            foreach ($devices as $devidx => $device) {
                // Calculate state (0=unknown, 1=online, 2=offline)
                if ($device['lastonline']) {
                    if ($time_now - $device['lastonline'] > $lastonline_limit) {
                        $devices[$devidx]['state'] = 2; // offline
                    } else {
                        $devices[$devidx]['state'] = 1; // online
                    }
                } else {
                    $devices[$devidx]['state'] = 0; // unknown
                }

                // Get management URLs
                $urls = $DB->GetRow(
                    'SELECT ' . $DB->GroupConcat('url') . ' AS url,
                    ' . $DB->GroupConcat('comment') . ' AS comment FROM managementurls WHERE netdevid = ?',
                    [$device['id']]
                );
                if ($urls) {
                    $devices[$devidx]['url'] = $urls['url'];
                    $devices[$devidx]['comment'] = $urls['comment'];
                }

                // Get radio sectors
                if ($device['radiosector_ids']) {
                    $devices[$devidx]['radiosectors'] = $DB->GetAll(
                        'SELECT id, name, azimuth, width, rsrange, frequency, frequency2, bandwidth, technology
                        FROM netradiosectors WHERE id IN (' . $device['radiosector_ids'] . ')'
                    );
                }
                unset($devices[$devidx]['radiosector_ids']);

                // Convert numeric fields
                $devices[$devidx]['lat'] = (float)$device['lat'];
                $devices[$devidx]['lon'] = (float)$device['lon'];
            }

            // Get device links
            $device_ids = array_keys($devices);

            $devlinks = $DB->GetAllByKey(
                'SELECT
                    id,
                    src,
                    dst,
                    type,
                    technology,
                    speed
                FROM netlinks
                WHERE src IN ?
                    AND dst IN ?',
                'id',
                [
                    $device_ids,
                    $device_ids,
                ]
            );

            if ($devlinks) {
                // Link type names
                $linktypes = [0 => 'Wire', 1 => 'Wireless', 2 => 'Fiber'];
                $linkspeeds = [
                    10000 => '10 Mbps',
                    100000 => '100 Mbps',
                    1000000 => '1 Gbps',
                    10000000 => '10 Gbps'
                ];

                foreach ($devlinks as &$devlink) {
                    $devlink['netlinkid'] = $devlink['id'];
                    $devlink['srclat'] = $devices[$devlink['src']]['lat'];
                    $devlink['srclon'] = $devices[$devlink['src']]['lon'];
                    $devlink['dstlat'] = $devices[$devlink['dst']]['lat'];
                    $devlink['dstlon'] = $devices[$devlink['dst']]['lon'];
                    $devlink['typename'] = $linktypes[$devlink['type']] ?? 'Unknown';
                    $devlink['speedname'] = $linkspeeds[$devlink['speed']] ?? ($devlink['speed'] . ' kbps');

                    // Initialize points array with source
                    $devlink['points'] = [
                        0 => [
                            'lon' => $devices[$devlink['src']]['lon'],
                            'lat' => $devices[$devlink['src']]['lat'],
                        ]
                    ];
                }
                unset($devlink);

                // Get waypoints
                $netlinkpoints = $DB->GetAll('SELECT * FROM netlinkpoints ORDER BY id');
                if ($netlinkpoints) {
                    foreach ($netlinkpoints as $netlinkpoint) {
                        $netlinkid = $netlinkpoint['netlinkid'];
                        if (!isset($devlinks[$netlinkid])) {
                            continue;
                        }
                        $devlinks[$netlinkid]['points'][$netlinkpoint['id']] = [
                            'lon' => (float)$netlinkpoint['longitude'],
                            'lat' => (float)$netlinkpoint['latitude'],
                        ];
                    }
                }

                // Add destination point
                foreach ($devlinks as &$devlink) {
                    $devlink['points'][PHP_INT_MAX] = [
                        'lon' => $devlink['dstlon'],
                        'lat' => $devlink['dstlat'],
                    ];
                }
                unset($devlink);
            }
        }

        // Get customer nodes with GPS
        $nodes = $DB->GetAllByKey(
            'SELECT
                n.id,
                n.name,
                INET_NTOA(n.ipaddr) AS ipaddr,
                n.location,
                n.lastonline,
                n.latitude AS lat,
                n.longitude AS lon,
                n.linktype,
                n.linktechnology,
                n.netdev,
                n.ownerid
            FROM vnodes n
            WHERE n.latitude IS NOT NULL
                AND n.longitude IS NOT NULL
                AND n.ownerid IS NOT NULL',
            'id'
        );

        $nodelinks = null;

        if ($nodes) {
            $linktypes = [0 => 'Wire', 1 => 'Wireless', 2 => 'Fiber'];
            $linktypeicons = [0 => 'wired', 1 => 'wireless', 2 => 'fiber'];

            foreach ($nodes as &$node) {
                // Calculate state
                if ($node['lastonline']) {
                    if ($time_now - $node['lastonline'] > $lastonline_limit) {
                        $node['state'] = 2;
                    } else {
                        $node['state'] = 1;
                    }
                } else {
                    $node['state'] = 0;
                }

                $node['lat'] = (float)$node['lat'];
                $node['lon'] = (float)$node['lon'];
                $node['linktypeicon'] = $linktypeicons[$node['linktype']] ?? '';
                $node['linktypename'] = $linktypes[$node['linktype']] ?? '';
            }
            unset($node);

            // Get node-to-device links
            if ($devices) {
                $nodelinks = $DB->GetAll(
                    'SELECT n.id AS nodeid, netdev, linktype AS type, linktechnology AS technology,
                        linkspeed AS speed
                    FROM vnodes n
                    WHERE netdev IS NOT NULL
                        AND ownerid IS NOT NULL
                        AND n.id IN ?
                        AND netdev IN ?',
                    [
                        array_keys($nodes),
                        array_keys($devices),
                    ]
                );

                if ($nodelinks) {
                    $linkspeeds = [
                        10000 => '10 Mbps',
                        100000 => '100 Mbps',
                        1000000 => '1 Gbps',
                        10000000 => '10 Gbps'
                    ];

                    foreach ($nodelinks as $idx => $nodelink) {
                        $nodelinks[$idx]['nodelat'] = $nodes[$nodelink['nodeid']]['lat'];
                        $nodelinks[$idx]['nodelon'] = $nodes[$nodelink['nodeid']]['lon'];
                        $nodelinks[$idx]['netdevlat'] = $devices[$nodelink['netdev']]['lat'];
                        $nodelinks[$idx]['netdevlon'] = $devices[$nodelink['netdev']]['lon'];
                        $nodelinks[$idx]['typename'] = $linktypes[$nodelink['type']] ?? 'Unknown';
                        $nodelinks[$idx]['speedname'] = $linkspeeds[$nodelink['speed']] ?? '';
                    }
                }
            }
        }

        http_response_code(200);
        echo json_encode([
            'devices' => $devices ?: [],
            'devlinks' => $devlinks ? array_values($devlinks) : [],
            'nodes' => $nodes ?: [],
            'nodelinks' => $nodelinks ?: [],
            'timestamp' => $time_now
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching map data: ' . $e->getMessage()]);
    }
}

/**
 * Get lightweight status update for map (just device/node states)
 */
function handle_get_map_status() {
    global $DB;

    try {
        $time_now = time();
        $lastonline_limit = 600;

        // Get device statuses
        $devices = $DB->GetAllByKey(
            'SELECT n.id, MAX(vnodes.lastonline) AS lastonline
            FROM netdevices n
            LEFT JOIN vnodes ON n.id = vnodes.netdev
            WHERE n.latitude IS NOT NULL OR EXISTS (
                SELECT 1 FROM netnodes nn WHERE nn.id = n.netnodeid AND nn.latitude IS NOT NULL
            )
            GROUP BY n.id',
            'id'
        );

        $deviceStates = [];
        if ($devices) {
            foreach ($devices as $id => $device) {
                if ($device['lastonline']) {
                    $state = ($time_now - $device['lastonline'] > $lastonline_limit) ? 2 : 1;
                } else {
                    $state = 0;
                }
                $deviceStates[$id] = [
                    'state' => $state,
                    'lastonline' => (int)$device['lastonline']
                ];
            }
        }

        // Get node statuses
        $nodes = $DB->GetAllByKey(
            'SELECT id, lastonline
            FROM vnodes
            WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND ownerid IS NOT NULL',
            'id'
        );

        $nodeStates = [];
        if ($nodes) {
            foreach ($nodes as $id => $node) {
                if ($node['lastonline']) {
                    $state = ($time_now - $node['lastonline'] > $lastonline_limit) ? 2 : 1;
                } else {
                    $state = 0;
                }
                $nodeStates[$id] = [
                    'state' => $state,
                    'lastonline' => (int)$node['lastonline']
                ];
            }
        }

        http_response_code(200);
        echo json_encode([
            'devices' => $deviceStates,
            'nodes' => $nodeStates,
            'timestamp' => $time_now
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching map status: ' . $e->getMessage()]);
    }
}

function parse_date_string($date) {
    if ($date === null || $date === '') {
        return null;
    }
    $timestamp = strtotime($date . ' 00:00:00');
    if ($timestamp === false) {
        return null;
    }
    return strtotime(date('Y-m-d 00:00:00', $timestamp));
}

function parse_time_string($time) {
    if ($time === null || $time === '') {
        return null;
    }
    if (!preg_match('/^(\d{1,2}):(\d{2})$/', $time, $matches)) {
        return null;
    }
    $hour = (int)$matches[1];
    $minute = (int)$matches[2];
    if ($hour < 0 || $hour > 23 || $minute < 0 || $minute > 59) {
        return null;
    }
    return ($hour * 3600) + ($minute * 60);
}

function parse_int_list($value) {
    if (is_array($value)) {
        return Utils::filterIntegers($value);
    }
    if ($value === null || $value === '') {
        return [];
    }
    $parts = array_map('trim', explode(',', (string)$value));
    return Utils::filterIntegers($parts);
}

function event_is_assigned_to_user($event, $user_id) {
    if (empty($event['userlist']) || !is_array($event['userlist'])) {
        return false;
    }
    foreach ($event['userlist'] as $user) {
        if ((int)($user['id'] ?? 0) === (int)$user_id) {
            return true;
        }
    }
    return false;
}

function event_can_modify($event) {
    $allow_modify = ConfigHelper::getConfig(
        'timetable.allow_modify_closed_events_newer_than',
        ConfigHelper::getConfig('phpui.allow_modify_closed_events_newer_than', 604800)
    );
    $superuser = ConfigHelper::checkPrivilege('superuser');
    if ($superuser) {
        return true;
    }
    if (empty($event['closed'])) {
        return true;
    }
    if (!$allow_modify) {
        return true;
    }
    $closeddate = (int)($event['closeddate'] ?? 0);
    return $closeddate > 0 && (time() - $closeddate) < $allow_modify;
}

function cast_event_fields(array $event): array {
    $int_fields = [
        'id',
        'date',
        'begintime',
        'enddate',
        'endtime',
        'userid',
        'customerid',
        'private',
        'closed',
        'closeddate',
        'closeduserid',
        'creationdate',
        'moddate',
        'moduserid',
        'type',
        'nodeid',
        'netnodeid',
        'netdevid',
        'ticketid',
        'address_id',
        'divisionid',
    ];

    foreach ($int_fields as $field) {
        if (array_key_exists($field, $event) && $event[$field] !== null && $event[$field] !== '') {
            $event[$field] = (int) $event[$field];
        }
    }

    return $event;
}

function handle_get_events() {
    global $LMS;
    api_check_permission('timetable_management');

    $params = [];
    $overdue = !empty($_GET['overdue']);
    $mine = !empty($_GET['mine']);
    $search = trim($_GET['search'] ?? '');

    if ($overdue) {
        $params['forward'] = -1;
        $params['closed'] = 0;
    } else {
        $date = parse_date_string($_GET['date'] ?? null);
        if ($date) {
            $params['year'] = (int)date('Y', $date);
            $params['month'] = (int)date('n', $date);
            $params['day'] = (int)date('j', $date);
        }
        $params['forward'] = isset($_GET['forward'])
            ? (int)$_GET['forward']
            : ConfigHelper::getConfig(
                'timetable.default_forward_day_limit',
                ConfigHelper::getConfig('phpui.timetable_days_forward', 7)
            );
    }

    if (isset($_GET['closed'])) {
        $closed = $_GET['closed'];
        $params['closed'] = ($closed === '' || $closed === 'all') ? '' : (int)$closed;
    }
    if (isset($_GET['privacy'])) {
        $params['privacy'] = (int)$_GET['privacy'];
    }
    if (!empty($_GET['customerid'])) {
        $params['customerid'] = (int)$_GET['customerid'];
    }
    if (!empty($_GET['netnodeid'])) {
        $params['netnodeid'] = (int)$_GET['netnodeid'];
    }
    if (!empty($_GET['netdevid'])) {
        $params['netdevid'] = (int)$_GET['netdevid'];
    }
    if (!empty($_GET['divisionid'])) {
        $divisionids = parse_int_list($_GET['divisionid']);
        $params['divisionid'] = $divisionids;
    }
    if (!empty($_GET['userid'])) {
        $userids = parse_int_list($_GET['userid']);
        $params['userid'] = $userids;
    }
    if (!empty($_GET['type'])) {
        $types = parse_int_list($_GET['type']);
        $params['type'] = $types;
    }
    if (!empty($_GET['userand'])) {
        $params['userand'] = (int)$_GET['userand'];
    }

    try {
        $events = $LMS->GetEventList($params);
        $current_user_id = defined('AUTH_USER_ID') ? AUTH_USER_ID : null;

        foreach ($events as &$event) {
            $event = cast_event_fields($event);
            $event['assigned_to_me'] = $current_user_id
                ? event_is_assigned_to_user($event, $current_user_id)
                : false;
            $event['can_modify'] = event_can_modify($event);
        }
        unset($event);

        if ($mine && $current_user_id) {
            $events = array_filter($events, function ($event) use ($current_user_id) {
                return ((int)($event['userid'] ?? 0) === (int)$current_user_id)
                    || event_is_assigned_to_user($event, $current_user_id);
            });
        }

        if ($search !== '') {
            $search_lower = mb_strtolower($search);
            $events = array_filter($events, function ($event) use ($search_lower) {
                $haystack = implode(' ', array_filter([
                    $event['title'] ?? '',
                    $event['description'] ?? '',
                    $event['note'] ?? '',
                    $event['customername'] ?? '',
                    $event['customerphone'] ?? '',
                ]));
                return mb_stripos($haystack, $search_lower) !== false;
            });
        }

        http_response_code(200);
        echo json_encode(array_values($events));
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching events: ' . $e->getMessage()]);
    }
}

function handle_get_event_details($id) {
    global $LMS;
    api_check_permission('timetable_management');

    try {
        $event = $LMS->GetEvent((int)$id);
        if (empty($event)) {
            http_response_code(404);
            echo json_encode(['error' => 'Event not found']);
            return;
        }

        $event = cast_event_fields($event);
        $current_user_id = defined('AUTH_USER_ID') ? AUTH_USER_ID : null;
        $assigned = false;
        if ($current_user_id && !empty($event['userlist'])) {
            foreach ($event['userlist'] as $user_id => $user) {
                if ((int)$user_id === (int)$current_user_id) {
                    $assigned = true;
                    break;
                }
            }
        }

        $event['assigned_to_me'] = $assigned;
        $event['can_modify'] = event_can_modify($event);

        http_response_code(200);
        echo json_encode($event);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching event: ' . $e->getMessage()]);
    }
}

function build_event_payload(array $input, array $existing = []) {
    $title = trim($input['title'] ?? ($existing['title'] ?? ''));
    if ($title === '') {
        send_error(400, 'Event title is required');
    }

    $date_string = $input['date'] ?? ($existing['date'] ?? null);
    if (is_numeric($date_string)) {
        $date = (int)$date_string;
    } else {
        $date = parse_date_string($date_string);
    }
    if (!$date) {
        send_error(400, 'Event date is required');
    }

    $wholeday = !empty($input['wholeday']) || !empty($input['whole_day']);

    $raw_begin = $input['start_time'] ?? $input['begintime'] ?? null;
    if ($raw_begin === null && isset($existing['begintime'])) {
        $begintime = (int)$existing['begintime'];
    } elseif ($raw_begin !== null && is_numeric($raw_begin)) {
        $begintime = (int)$raw_begin;
    } else {
        $begintime = parse_time_string($raw_begin);
    }

    $raw_end = $input['end_time'] ?? $input['endtime'] ?? null;
    if ($raw_end === null && isset($existing['endtime'])) {
        $endtime = (int)$existing['endtime'];
    } elseif ($raw_end !== null && is_numeric($raw_end)) {
        $endtime = (int)$raw_end;
    } else {
        $endtime = parse_time_string($raw_end);
    }

    if ($wholeday) {
        $begintime = 0;
        $endtime = 86400;
    } else {
        if ($begintime === null) {
            send_error(400, 'Start time is required');
        }
        if ($endtime === null) {
            $endtime = $begintime;
        }
    }

    $enddate_string = $input['end_date'] ?? $input['enddate'] ?? null;
    if ($enddate_string === null && isset($existing['enddate'])) {
        $enddate = (int)$existing['enddate'];
    } else {
        $enddate = $enddate_string ? parse_date_string($enddate_string) : $date;
    }
    if (!$enddate) {
        $enddate = $date;
    }
    if ($enddate < $date) {
        send_error(400, 'End date must not precede start date');
    }

    $private = array_key_exists('private', $input)
        ? (!empty($input['private']) ? 1 : 0)
        : (int)($existing['private'] ?? 0);

    $payload = [
        'title' => $title,
        'description' => $input['description'] ?? ($existing['description'] ?? ''),
        'note' => $input['note'] ?? ($existing['note'] ?? ''),
        'date' => $date,
        'begintime' => $begintime,
        'enddate' => $enddate,
        'endtime' => $endtime,
        'private' => $private,
        'type' => (int)($input['type'] ?? ($existing['type'] ?? EVENT_OTHER)),
        'custid' => (int)($input['customerid'] ?? $input['custid'] ?? ($existing['customerid'] ?? 0)),
        'address_id' => (int)($input['address_id'] ?? ($existing['address_id'] ?? 0)),
        'nodeid' => (int)($input['nodeid'] ?? ($existing['nodeid'] ?? 0)),
        'netnodeid' => (int)($input['netnodeid'] ?? ($existing['netnodeid'] ?? 0)),
        'netdevid' => (int)($input['netdevid'] ?? ($existing['netdevid'] ?? 0)),
        'ticketid' => (int)($input['ticketid'] ?? ($existing['ticketid'] ?? 0)),
        'divisionid' => (int)($input['divisionid'] ?? ($existing['divisionid'] ?? 0)),
    ];

    if (!empty($input['close'])) {
        $payload['close'] = 1;
    }

    $userlist = $input['userlist'] ?? null;
    if (is_array($userlist)) {
        $payload['userlist'] = Utils::filterIntegers($userlist);
    } elseif (!empty($input['assign_to_me']) && defined('AUTH_USER_ID')) {
        $payload['userlist'] = [AUTH_USER_ID];
    } elseif (!empty($existing['userlist']) && is_array($existing['userlist'])) {
        $payload['userlist'] = array_keys($existing['userlist']);
    }

    return $payload;
}

function handle_create_event() {
    global $LMS;
    api_check_permission('timetable_management');

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        send_error(400, 'Invalid JSON payload');
    }

    $payload = build_event_payload($input);

    $user_required = ConfigHelper::checkConfig(
        'timetable.event_user_required',
        ConfigHelper::checkConfig('phpui.event_user_required')
    );
    if ($user_required && empty($payload['userlist'])) {
        send_error(400, 'At least one assigned user is required');
    }

    try {
        $id = $LMS->EventAdd($payload);

        // [FIX] LMS Core's EventAdd does NOT save the 'note' field.
        // We must manually update it after creation if it's present.
        if (!empty($payload['note'])) {
            $LMS->DB->Execute('UPDATE events SET note = ? WHERE id = ?', array($payload['note'], $id));
        }

        http_response_code(201);
        echo json_encode(['id' => $id]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error creating event: ' . $e->getMessage()]);
    }
}

function handle_update_event($id) {
    global $LMS;
    api_check_permission('timetable_management');

    $existing = $LMS->GetEvent((int)$id);
    if (empty($existing)) {
        http_response_code(404);
        echo json_encode(['error' => 'Event not found']);
        return;
    }

    if (!event_can_modify($existing)) {
        send_error(403, 'Event cannot be modified');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        send_error(400, 'Invalid JSON payload');
    }

    $payload = build_event_payload($input, $existing);
    $payload['id'] = (int)$id;
    $payload['helpdesk'] = $payload['ticketid'] ?? null;

    $user_required = ConfigHelper::checkConfig(
        'timetable.event_user_required',
        ConfigHelper::checkConfig('phpui.event_user_required')
    );
    if ($user_required && empty($payload['userlist'])) {
        send_error(400, 'At least one assigned user is required');
    }

    try {
        $LMS->EventUpdate($payload);
        http_response_code(200);
        echo json_encode(['message' => 'Event updated']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error updating event: ' . $e->getMessage()]);
    }
}

function handle_delete_event($id) {
    global $LMS;
    api_check_permission('timetable_management');

    $existing = $LMS->GetEvent((int)$id);
    if (empty($existing)) {
        http_response_code(404);
        echo json_encode(['error' => 'Event not found']);
        return;
    }

    if (!event_can_modify($existing)) {
        send_error(403, 'Event cannot be deleted');
    }

    try {
        $LMS->EventDelete((int)$id);
        http_response_code(200);
        echo json_encode(['message' => 'Event deleted']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error deleting event: ' . $e->getMessage()]);
    }
}

function handle_close_event($id) {
    global $DB, $LMS;
    api_check_permission('timetable_management');

    $event = $LMS->GetEvent((int)$id);
    if (empty($event)) {
        http_response_code(404);
        echo json_encode(['error' => 'Event not found']);
        return;
    }

    if (!event_can_modify($event)) {
        send_error(403, 'Event cannot be closed');
    }

    $DB->Execute(
        'UPDATE events SET closed = 1, closeduserid = ?, closeddate = ?NOW? WHERE id = ?',
        array(Auth::GetCurrentUser(), (int)$id)
    );

    http_response_code(200);
    echo json_encode(['message' => 'Event closed']);
}

function handle_open_event($id) {
    global $DB, $LMS;
    api_check_permission('timetable_management');

    $event = $LMS->GetEvent((int)$id);
    if (empty($event)) {
        http_response_code(404);
        echo json_encode(['error' => 'Event not found']);
        return;
    }

    if (!event_can_modify($event)) {
        send_error(403, 'Event cannot be opened');
    }

    $DB->Execute(
        'UPDATE events SET closed = 0, closeduserid = NULL, closeddate = 0 WHERE id = ?',
        array((int)$id)
    );

    http_response_code(200);
    echo json_encode(['message' => 'Event opened']);
}

function handle_assign_event($id) {
    global $LMS;
    api_check_permission('timetable_management');

    $event = $LMS->GetEvent((int)$id);
    if (empty($event)) {
        http_response_code(404);
        echo json_encode(['error' => 'Event not found']);
        return;
    }

    if (!event_can_modify($event)) {
        send_error(403, 'Event cannot be assigned');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        $input = [];
    }
    $userid = (int)($input['userid'] ?? (defined('AUTH_USER_ID') ? AUTH_USER_ID : 0));
    if ($userid <= 0) {
        send_error(400, 'User ID is required');
    }

    try {
        $LMS->AssignUserToEvent((int)$id, $userid);
        http_response_code(200);
        echo json_encode(['message' => 'User assigned']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error assigning user: ' . $e->getMessage()]);
    }
}

function handle_unassign_event($id) {
    global $LMS;
    api_check_permission('timetable_management');

    $event = $LMS->GetEvent((int)$id);
    if (empty($event)) {
        http_response_code(404);
        echo json_encode(['error' => 'Event not found']);
        return;
    }

    if (!event_can_modify($event)) {
        send_error(403, 'Event cannot be unassigned');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        $input = [];
    }
    $userid = (int)($input['userid'] ?? (defined('AUTH_USER_ID') ? AUTH_USER_ID : 0));
    if ($userid <= 0) {
        send_error(400, 'User ID is required');
    }

    try {
        $LMS->UnassignUserFromEvent((int)$id, $userid);
        http_response_code(200);
        echo json_encode(['message' => 'User unassigned']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error unassigning user: ' . $e->getMessage()]);
    }
}

function handle_add_event_note($id) {
    global $DB, $LMS;
    api_check_permission('timetable_management');

    $event = $LMS->GetEvent((int)$id);
    if (empty($event)) {
        http_response_code(404);
        echo json_encode(['error' => 'Event not found']);
        return;
    }

    if (!event_can_modify($event)) {
        send_error(403, 'Event cannot be updated');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        $input = [];
    }
    $note = $input['note'] ?? '';

    $DB->Execute('UPDATE events SET note = ? WHERE id = ?', array($note, (int)$id));

    http_response_code(200);
    echo json_encode(['message' => 'Note saved']);
}

function handle_get_event_types() {
    global $EVENTTYPES;
    api_check_permission('timetable_management');

    $types = [];
    foreach ($EVENTTYPES as $id => $type) {
        $types[] = [
            'id' => (int)$id,
            'label' => $type['label'],
            'alias' => $type['alias'] ?? null,
        ];
    }

    http_response_code(200);
    echo json_encode($types);
}

function handle_get_users() {
    global $LMS;
    api_check_permission('timetable_management');

    $params = [];
    if (!empty($_GET['withDeleted'])) {
        $params['withDeleted'] = 1;
    }

    try {
        $users = $LMS->GetUserNames($params);
        http_response_code(200);
        echo json_encode($users ?: []);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching users: ' . $e->getMessage()]);
    }
}

function handle_get_usergroups() {
    global $LMS;
    api_check_permission('timetable_management');

    try {
        $groups = $LMS->UsergroupGetList();
        if (empty($groups)) {
            http_response_code(200);
            echo json_encode([]);
            return;
        }

        $clean = [];
        foreach ($groups as $group) {
            if (!is_array($group) || !isset($group['id'])) {
                continue;
            }
            $users = [];
            if (!empty($group['users'])) {
                $users = Utils::filterIntegers(explode(',', $group['users']));
            }
            $clean[] = [
                'id' => (int)$group['id'],
                'name' => $group['name'],
                'description' => $group['description'] ?? '',
                'users' => $users,
                'userscount' => (int)($group['userscount'] ?? 0),
            ];
        }

        http_response_code(200);
        echo json_encode($clean);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching user groups: ' . $e->getMessage()]);
    }
}

function handle_get_divisions() {
    global $LMS;
    api_check_permission('timetable_management');

    try {
        $divisions = $LMS->GetDivisions();
        $result = [];
        foreach ($divisions as $division) {
            $result[] = [
                'id' => (int)$division['id'],
                'name' => $division['name'] ?? '',
                'label' => $division['label'] ?? '',
                'shortname' => $division['shortname'] ?? '',
                'status' => (int)($division['status'] ?? 0),
            ];
        }
        http_response_code(200);
        echo json_encode($result);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching divisions: ' . $e->getMessage()]);
    }
}

/**
 * Ping a host and return result
 */
function handle_ping() {
    try {
        $input = json_decode(file_get_contents('php://input'), true);

        if (empty($input['host'])) {
            send_error(400, 'Host is required');
        }

        $host = $input['host'];
        $count = min((int)($input['count'] ?? 3), 10);

        // Validate host (IP or hostname)
        if (!filter_var($host, FILTER_VALIDATE_IP) && !preg_match('/^[a-zA-Z0-9\.\-]+$/', $host)) {
            send_error(400, 'Invalid host format');
        }

        // Execute ping
        $output = [];
        $returnCode = 0;

        // Use system ping with timeout
        $cmd = sprintf('ping -c %d -W 2 %s 2>&1', $count, escapeshellarg($host));
        exec($cmd, $output, $returnCode);

        $outputText = implode("\n", $output);

        // Parse results
        $success = ($returnCode === 0);
        $time = null;
        $packetLoss = null;

        // Extract average time
        if (preg_match('/min\/avg\/max.*=\s*[\d.]+\/([\d.]+)\//', $outputText, $matches)) {
            $time = (float)$matches[1];
        }

        // Extract packet loss
        if (preg_match('/(\d+)%\s*packet\s*loss/', $outputText, $matches)) {
            $packetLoss = (int)$matches[1];
        }

        http_response_code(200);
        echo json_encode([
            'host' => $host,
            'success' => $success,
            'time' => $time,
            'packetLoss' => $packetLoss,
            'output' => $outputText
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error executing ping: ' . $e->getMessage()]);
    }
}

/**
 * GET /v1/tariffs - Lista dostępnych taryf
 */
function handle_get_tariffs() {
    global $LMS;
    
    try {
        // Opcjonalny filtr po typie usługi
        $service_type = isset($_GET['type']) ? (int)$_GET['type'] : null;
        
        // Pobierz taryfy przez LMSFinanceManager
        $tariffs = $LMS->GetTariffs();
        
        if (empty($tariffs)) {
            http_response_code(200);
            echo json_encode(['tariffs' => []]);
            return;
        }
        
        $result = [];
        foreach ($tariffs as $tariff) {
            // Filtruj po typie jeśli podano
            if ($service_type !== null && (int)$tariff['tarifftype'] !== $service_type) {
                continue;
            }
            
            // Oblicz wartość brutto
            $gross_value = $tariff['value'];
            if (isset($tariff['netflag']) && $tariff['netflag'] && isset($tariff['taxvalue'])) {
                $gross_value = round($tariff['netvalue'] * (1 + $tariff['taxvalue'] / 100), 2);
            }
            
            $result[] = [
                'id' => (int)$tariff['id'],
                'name' => $tariff['name'],
                'description' => $tariff['description'] ?? '',
                'value' => (float)$tariff['value'],
                'gross_value' => (float)$gross_value,
                'netvalue' => isset($tariff['netvalue']) ? (float)$tariff['netvalue'] : null,
                'netflag' => isset($tariff['netflag']) ? (int)$tariff['netflag'] : 0,
                'currency' => $tariff['currency'] ?? 'PLN',
                'downrate' => (int)($tariff['downrate'] ?? 0),
                'uprate' => (int)($tariff['uprate'] ?? 0),
                'downceil' => (int)($tariff['downceil'] ?? 0),
                'upceil' => (int)($tariff['upceil'] ?? 0),
                'period' => isset($tariff['period']) ? (int)$tariff['period'] : null,
                'type' => (int)$tariff['tarifftype'],
                'datefrom' => (int)($tariff['datefrom'] ?? 0),
                'dateto' => (int)($tariff['dateto'] ?? 0),
                'valid' => !empty($tariff['valid']),
                'taxid' => (int)$tariff['taxid'],
                'taxvalue' => (float)($tariff['taxvalue'] ?? 0)
            ];
        }
        
        http_response_code(200);
        echo json_encode(['tariffs' => $result]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching tariffs: ' . $e->getMessage()]);
    }
}

/**
 * GET /v1/customers/{id}/assignments - Lista zobowiązań klienta
 */
function handle_get_customer_assignments($customer_id) {
    global $LMS, $DB;
    
    try {
        $customer_id = (int)$customer_id;
        
        // Sprawdź czy klient istnieje (używamy customers, nie customerview bo customerview ma ACL)
        $customer = $DB->GetRow('SELECT id FROM customers WHERE id = ? AND deleted = 0', [$customer_id]);
        if (!$customer) {
            http_response_code(404);
            echo json_encode(['error' => 'Customer not found']);
            return;
        }
        
        // Pobierz zobowiązania klienta
        $assignments = $LMS->GetCustomerAssignments($customer_id, true);
        
        if (empty($assignments)) {
            http_response_code(200);
            echo json_encode(['assignments' => []]);
            return;
        }
        
        $result = [];
        foreach ($assignments as $assignment) {
            // Określ nazwę okresu rozliczeniowego
            $period_names = [
                1 => 'quarterly',
                2 => 'yearly',
                3 => 'monthly',
                4 => 'disposable',
                5 => 'continuous'
            ];
            $period_name = $period_names[$assignment['period']] ?? 'unknown';
            
            // Pobierz powiązane węzły jeśli istnieją
            $nodes = [];
            if (!empty($assignment['nodes'])) {
                $nodes = array_map('intval', explode(',', $assignment['nodes']));
            }
            
            $result[] = [
                'id' => (int)$assignment['id'],
                'tariffid' => isset($assignment['tariffid']) ? (int)$assignment['tariffid'] : null,
                'tariff_name' => $assignment['tariffname'] ?? $assignment['name'] ?? '',
                'tariff_type' => isset($assignment['tarifftype']) ? (int)$assignment['tarifftype'] : null,
                'downrate' => (int)($assignment['downrate'] ?? 0),
                'uprate' => (int)($assignment['uprate'] ?? 0),
                'value' => (float)($assignment['value'] ?? 0),
                'gross_value' => (float)($assignment['grossvalue'] ?? $assignment['value'] ?? 0),
                'currency' => $assignment['currency'] ?? 'PLN',
                'period' => (int)$assignment['period'],
                'period_name' => $period_name,
                'at' => (int)($assignment['at'] ?? 0),
                'datefrom' => (int)($assignment['datefrom'] ?? 0),
                'dateto' => (int)($assignment['dateto'] ?? 0),
                'suspended' => !empty($assignment['suspended']),
                'invoice' => (int)($assignment['invoice'] ?? 0),
                'settlement' => (int)($assignment['settlement'] ?? 0),
                'note' => $assignment['note'] ?? '',
                'nodes' => $nodes
            ];
        }
        
        http_response_code(200);
        echo json_encode(['assignments' => $result]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching assignments: ' . $e->getMessage()]);
    }
}

/**
 * POST /v1/customers/{id}/assignments - Dodanie zobowiązania do klienta
 */
function handle_create_customer_assignment($customer_id) {
    global $LMS, $DB;
    
    try {
        $customer_id = (int)$customer_id;
        
        // Sprawdź czy klient istnieje (używamy customers, nie customerview bo customerview ma ACL)
        $customer = $DB->GetRow('SELECT id, divisionid FROM customers WHERE id = ? AND deleted = 0', [$customer_id]);
        if (!$customer) {
            http_response_code(404);
            echo json_encode(['error' => 'Customer not found']);
            return;
        }
        
        // Pobierz dane wejściowe
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            send_error(400, 'Invalid JSON payload');
        }
        
        // Walidacja podstawowa
        $tariffid = isset($input['tariffid']) ? (int)$input['tariffid'] : null;
        $taxid = isset($input['taxid']) ? (int)$input['taxid'] : null;
        
        // Jeśli wybrano taryfę (nie tariffless)
        if ($tariffid !== null && $tariffid > 0) {
            // Sprawdź czy taryfa istnieje
            $tariff = $DB->GetRow('SELECT id, value, taxid, netvalue, flags FROM tariffs WHERE id = ?', [$tariffid]);
            if (!$tariff) {
                send_error(400, 'Tariff not found');
            }
            
            // Jeśli nie podano taxid, użyj z taryfy
            if ($taxid === null) {
                $taxid = (int)$tariff['taxid'];
            }
        }
        
        // Walidacja taxid
        if ($taxid === null || $taxid <= 0) {
            send_error(400, 'Tax ID is required');
        }
        
        // Pobierz wartość podatku
        $taxvalue = $DB->GetOne('SELECT value FROM taxes WHERE id = ?', [$taxid]);
        if ($taxvalue === null) {
            send_error(400, 'Invalid tax ID');
        }
        
        // Przygotuj dane dla AddAssignment
        $assignment_data = [
            'customerid' => $customer_id,
            'tariffid' => $tariffid,
            'period' => isset($input['period']) ? (int)$input['period'] : 3, // default: monthly
            'at' => isset($input['at']) ? (int)$input['at'] : 0,
            'datefrom' => isset($input['datefrom']) ? (int)$input['datefrom'] : 0,
            'dateto' => isset($input['dateto']) ? (int)$input['dateto'] : 0,
            'invoice' => isset($input['invoice']) ? (int)$input['invoice'] : 0,
            'settlement' => isset($input['settlement']) ? (int)$input['settlement'] : 0,
            'suspended' => isset($input['suspended']) ? (int)$input['suspended'] : 0,
            'taxid' => $taxid,
            'taxvalue' => (float)$taxvalue,
            'note' => isset($input['note']) ? trim($input['note']) : '',
            'pdiscount' => 0,
            'vdiscount' => 0,
            'paytime' => isset($input['paytime']) ? (int)$input['paytime'] : null,
            'paytype' => isset($input['paytype']) ? (int)$input['paytype'] : null,
            'count' => isset($input['count']) ? (float)$input['count'] : 1,
        ];
        
        // Obsługa nadpisanej ceny
        if (isset($input['value']) && $input['value'] !== null) {
            $assignment_data['value'] = (float)$input['value'];
            $assignment_data['netflag'] = isset($input['netflag']) ? (int)$input['netflag'] : 0;
            
            // Oblicz netvalue lub grossvalue w zależności od netflag
            if ($assignment_data['netflag']) {
                $assignment_data['netvalue'] = (float)$input['value'];
            } else {
                $assignment_data['netvalue'] = round($input['value'] / (1 + $taxvalue / 100), 3);
            }
        }
        
        // Obsługa powiązanych węzłów
        if (isset($input['nodes']) && is_array($input['nodes'])) {
            $assignment_data['nodes'] = [];
            foreach ($input['nodes'] as $node_id) {
                $node_id = (int)$node_id;
                if ($node_id > 0) {
                    $assignment_data['nodes'][$node_id] = $node_id;
                }
            }
        }
        
        // Dodaj zobowiązanie przez LMS Manager
        $DB->BeginTrans();
        
        try {
            $assignment_id = $LMS->AddAssignment($assignment_data);
            
            if (!$assignment_id) {
                throw new Exception('Failed to create assignment');
            }
            
            $DB->CommitTrans();
            
            http_response_code(201);
            echo json_encode([
                'success' => true,
                'assignment_id' => (int)$assignment_id,
                'message' => 'Zobowiązanie dodane pomyślnie'
            ]);
            
        } catch (Exception $e) {
            $DB->RollbackTrans();
            throw $e;
        }
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error creating assignment: ' . $e->getMessage()]);
    }
}

/**
 * GET /netdevices - List of network devices
 */
function handle_get_netdevices() {
    global $LMS;
    api_check_permission('netdev_view');

    try {
        $params = [];
        // Support general search 'query' or specific 'name'
        $search = $_GET['name'] ?? $_GET['query'] ?? '';
        
        if (!empty($search)) {
            // LMS GetNetDevList supports 'name' which is actually a search string
            // It searches in name, producer, model, location etc if configured in LMS
            // But standard GetNetDevList might only search name. 
            // Let's rely on what LMS provides, usually 'name' param acts as a search query.
            $params['name'] = $search;
        }

        // Use GetNetDevList to fetch full details
        $devices = $LMS->GetNetDevList('name,asc', $params);

        $result = [];
        if (!empty($devices)) {
            foreach ($devices as $dev) {
                // GetNetDevList returns metadata keys like 'total', 'order', 'direction'
                // We must skip them.
                if (!is_array($dev)) {
                    continue;
                }

                // Filter manually if LMS search is too strict, but typically it is wild
                // If search is provided, we might want to do client-side filtering if API returns too much
                // or if API doesn't filter enough.
                // For now pass through what LMS returns.

                $result[] = [
                    'id' => (int)$dev['id'],
                    'name' => $dev['name'],
                    'producer' => $dev['producer'] ?? '',
                    'model' => $dev['model'] ?? '',
                    'location' => $dev['location'] ?? '',
                    'longitude' => isset($dev['longitude']) ? (float)$dev['longitude'] : null,
                    'latitude' => isset($dev['latitude']) ? (float)$dev['latitude'] : null,
                    'ports' => (int)($dev['ports'] ?? 0),
                    'takenports' => (int)($dev['takenports'] ?? 0),
                ];
            }
        }

        header('Content-Type: application/json');
        echo json_encode(['devices' => $result]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error fetching netdevices: ' . $e->getMessage()]);
    }
}
