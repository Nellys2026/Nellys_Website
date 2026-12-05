<?php
/**
 * api/index.php
 * Zero-config PHP 7.4+/8.x + SQLite backend for Hostinger shared hosting.
 * Implements the exact same /api/v1/* contract as server/server.js so
 * /admin/, contact/, and careers/ work out of the box on Hostinger.
 */
declare(strict_types=1);

const COOKIE_NAME = 'nellys_sid';
const SESSION_DAYS = 7;

$ROOT_DIR = dirname(__DIR__);
$API_DATA_DIR = __DIR__ . '/data';
$DATA_JSON_DIR = $ROOT_DIR . '/data';

if (!is_dir($API_DATA_DIR)) {
    @mkdir($API_DATA_DIR, 0750, true);
}

// ── Security Headers ────────────────────────────────────────
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');

function ok($data, int $status = 200): void {
    http_response_code($status);
    $json = json_encode(['ok' => true, 'data' => $data], JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    echo $json !== false ? $json : '{"ok":true,"data":null}';
    exit;
}

function fail(int $status, string $code, string $message): void {
    http_response_code($status);
    $json = json_encode(['ok' => false, 'error' => ['code' => $code, 'message' => $message]], JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    echo $json !== false ? $json : '{"ok":false,"error":{"code":"INTERNAL_ERROR","message":"Error"}}';
    exit;
}

function safeTrunc(string $val, int $max): string {
    return function_exists('mb_substr') ? mb_substr($val, 0, $max, 'UTF-8') : substr($val, 0, $max);
}

function getSessionSecret(string $dir): string {
    $env = getenv('SESSION_SECRET');
    if (is_string($env) && strlen($env) >= 32) {
        return $env;
    }
    $path = $dir . '/.session_secret';
    if (is_file($path)) {
        $existing = trim((string)@file_get_contents($path));
        if (strlen($existing) >= 32) {
            return $existing;
        }
    }
    $secret = bin2hex(random_bytes(32));
    if (@file_put_contents($path, $secret, LOCK_EX) === false) {
        fail(500, 'INTERNAL_ERROR', 'Server storage is not writable.');
    }
    @chmod($path, 0600);
    return $secret;
}

function newId(string $prefix): string {
    return $prefix . '-' . strtoupper(bin2hex(random_bytes(6)));
}

function clientIp(): string {
    return (string)($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1');
}

function isHttps(): bool {
    return !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
}

function verifySameOrigin(): void {
    $secFetch = strtolower((string)($_SERVER['HTTP_SEC_FETCH_SITE'] ?? ''));
    if ($secFetch !== '' && !in_array($secFetch, ['same-origin', 'none'], true)) {
        fail(403, 'FORBIDDEN', 'Cross-origin request blocked.');
    }
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '') {
        $host = (string)($_SERVER['HTTP_HOST'] ?? '');
        $origHost = (string)parse_url($origin, PHP_URL_HOST);
        $origPort = parse_url($origin, PHP_URL_PORT);
        $origHostPort = $origPort ? ($origHost . ':' . $origPort) : $origHost;
        if ($host !== '' && strcasecmp($origHostPort, $host) !== 0 && strcasecmp($origHost, $host) !== 0) {
            fail(403, 'FORBIDDEN', 'Cross-origin request blocked.');
        }
    }
}

function isRateLimited(PDO $pdo, string $ip, string $bucket, int $maxHits = 20, int $windowSec = 60): bool {
    $now = time();
    $pdo->prepare('DELETE FROM rate_limits WHERE reset_at <= ?')->execute([$now]);
    $key = $bucket . ':' . $ip;
    $stmt = $pdo->prepare('
        INSERT INTO rate_limits (k, hits, reset_at) VALUES (?, 1, ?)
        ON CONFLICT(k) DO UPDATE SET
            hits = CASE WHEN rate_limits.reset_at <= excluded.reset_at - ? THEN 1 ELSE rate_limits.hits + 1 END,
            reset_at = CASE WHEN rate_limits.reset_at <= excluded.reset_at - ? THEN excluded.reset_at ELSE rate_limits.reset_at END
        RETURNING hits
    ');
    $stmt->execute([$key, $now + $windowSec, $windowSec, $windowSec]);
    $hits = (int)$stmt->fetchColumn();
    return $hits > $maxHits;
}

function readJsonBody(int $maxBytes = 524288): array {
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($raw === false) return [];
    if (strlen($raw) > $maxBytes) {
        fail(413, 'PAYLOAD_TOO_LARGE', 'Payload too large.');
    }
    $raw = trim($raw);
    if ($raw === '') return [];
    $obj = json_decode($raw, false);
    if (json_last_error() !== JSON_ERROR_NONE) {
        fail(400, 'BAD_REQUEST', 'Invalid JSON body.');
    }
    if (!is_object($obj)) {
        fail(400, 'BAD_REQUEST', 'JSON body must be an object.');
    }
    return json_decode($raw, true);
}

function signSid(string $sid, string $secret): string {
    return $sid . '.' . hash_hmac('sha256', $sid, $secret);
}

function verifySid(string $cookieVal, string $secret): ?string {
    $pos = strrpos($cookieVal, '.');
    if ($pos === false) return null;
    $sid = substr($cookieVal, 0, $pos);
    $sig = substr($cookieVal, $pos + 1);
    $expected = hash_hmac('sha256', $sid, $secret);
    if (!hash_equals($expected, $sig)) return null;
    return $sid;
}

function setSessionCookie(PDO $pdo, string $userId, string $secret): void {
    $pdo->exec("DELETE FROM sessions WHERE expires_at <= datetime('now')");
    $sid = bin2hex(random_bytes(24));
    $expires = gmdate('Y-m-d H:i:s', time() + SESSION_DAYS * 86400);
    $pdo->prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)')->execute([$sid, $userId, $expires]);
    setcookie(COOKIE_NAME, signSid($sid, $secret), [
        'expires' => time() + SESSION_DAYS * 86400,
        'path' => '/',
        'secure' => isHttps(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clearSessionCookie(): void {
    setcookie(COOKIE_NAME, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => isHttps(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function getAuthContext(PDO $pdo, string $secret): ?array {
    $cookie = (string)($_COOKIE[COOKIE_NAME] ?? '');
    if ($cookie === '') return null;
    $sid = verifySid($cookie, $secret);
    if ($sid === null) return null;
    $stmt = $pdo->prepare("
        SELECT s.id AS sid, u.id, u.email, u.name, u.role
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.id = ? AND s.expires_at > datetime('now') AND u.is_active = 1
    ");
    $stmt->execute([$sid]);
    $row = $stmt->fetch();
    if (!$row) return null;
    return [
        'sid' => $row['sid'],
        'user' => [
            'id' => $row['id'],
            'email' => $row['email'],
            'name' => $row['name'],
            'role' => $row['role'],
        ],
    ];
}

function hasAnyAdmin(PDO $pdo): bool {
    $cnt = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role IN ('admin', 'staff')")->fetchColumn();
    return $cnt > 0;
}

try {
    $pdo = new PDO('sqlite:' . $API_DATA_DIR . '/nellys.db', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            role TEXT NOT NULL CHECK (role IN ('admin', 'staff')),
            password_hash TEXT NOT NULL,
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS inquiries (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT DEFAULT '',
            service TEXT DEFAULT '',
            requirements TEXT NOT NULL,
            source_page TEXT DEFAULT '/',
            status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS career_applications (
            id TEXT PRIMARY KEY,
            role TEXT NOT NULL,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT NOT NULL,
            experience TEXT DEFAULT '',
            portfolio_url TEXT DEFAULT '',
            cover_note TEXT DEFAULT '',
            status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'shortlisted', 'interviewing', 'rejected')),
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS rate_limits (
            k TEXT PRIMARY KEY,
            hits INTEGER NOT NULL DEFAULT 1,
            reset_at INTEGER NOT NULL
        );
    ");

    $SESSION_SECRET = getSessionSecret($API_DATA_DIR);
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    $pathname = (string)parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
    $ip = clientIp();

    if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        verifySameOrigin();
    }

    $CMS_FILES = [
        'jobs' => $DATA_JSON_DIR . '/jobs.json',
        'projects' => $DATA_JSON_DIR . '/projects.json',
        'team' => $DATA_JSON_DIR . '/team.json',
        'testimonials' => $DATA_JSON_DIR . '/testimonials.json',
        'divisions' => $DATA_JSON_DIR . '/divisions.json',
    ];

    if ($pathname === '/api/v1/health' && $method === 'GET') {
        ok(['status' => 'ok', 'hasAdmin' => hasAnyAdmin($pdo)]);
    }

    if ($pathname === '/api/v1/auth/setup' && $method === 'POST') {
        if (isRateLimited($pdo, $ip, 'setup', 10, 60)) fail(429, 'RATE_LIMITED', 'Too many requests.');
        $body = readJsonBody();
        $name = safeTrunc(trim((string)($body['name'] ?? '')), 120);
        $email = safeTrunc(strtolower(trim((string)($body['email'] ?? ''))), 180);
        $password = (string)($body['password'] ?? '');
        if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
            fail(422, 'VALIDATION_ERROR', 'Full name, valid email, and password (8+ chars) are required.');
        }

        $pdo->exec('BEGIN IMMEDIATE');
        if (hasAnyAdmin($pdo)) {
            $pdo->exec('ROLLBACK');
            fail(403, 'FORBIDDEN', 'Admin account already exists. Please sign in.');
        }
        $userId = newId('USR');
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $pdo->prepare("INSERT INTO users (id, email, name, role, password_hash) VALUES (?, ?, ?, 'admin', ?)")
            ->execute([$userId, $email, $name, $hash]);
        $pdo->exec('COMMIT');

        setSessionCookie($pdo, $userId, $SESSION_SECRET);
        ok(['user' => ['id' => $userId, 'email' => $email, 'name' => $name, 'role' => 'admin']], 201);
    }

    if ($pathname === '/api/v1/auth/login' && $method === 'POST') {
        if (isRateLimited($pdo, $ip, 'login', 15, 60)) fail(429, 'RATE_LIMITED', 'Too many login attempts. Try again shortly.');
        $body = readJsonBody();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        if ($email === '' || $password === '') fail(422, 'VALIDATION_ERROR', 'Email and password are required.');
        $stmt = $pdo->prepare('SELECT * FROM users WHERE lower(email) = ? AND is_active = 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        if (!$user || !password_verify($password, (string)$user['password_hash'])) {
            fail(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
        }
        setSessionCookie($pdo, $user['id'], $SESSION_SECRET);
        ok(['user' => ['id' => $user['id'], 'email' => $user['email'], 'name' => $user['name'], 'role' => $user['role']]]);
    }

    if ($pathname === '/api/v1/auth/logout' && $method === 'POST') {
        $ctx = getAuthContext($pdo, $SESSION_SECRET);
        if ($ctx) {
            $pdo->prepare('DELETE FROM sessions WHERE id = ?')->execute([$ctx['sid']]);
        }
        clearSessionCookie();
        ok(['loggedOut' => true]);
    }

    if ($pathname === '/api/v1/auth/me' && $method === 'GET') {
        $ctx = getAuthContext($pdo, $SESSION_SECRET);
        if (!$ctx) fail(401, 'UNAUTHENTICATED', 'Authentication required.');
        ok(['user' => $ctx['user']]);
    }

    if ($pathname === '/api/v1/inquiries' && $method === 'POST') {
        if (isRateLimited($pdo, $ip, 'inquiry', 10, 60)) fail(429, 'RATE_LIMITED', 'Too many requests.');
        $body = readJsonBody();
        $name = safeTrunc(trim((string)($body['name'] ?? '')), 120);
        $email = safeTrunc(trim((string)($body['email'] ?? '')), 180);
        $requirements = safeTrunc(trim((string)($body['requirements'] ?? '')), 4000);
        if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $requirements === '') {
            fail(422, 'VALIDATION_ERROR', 'Name, valid email, and project requirements are required.');
        }
        $sourcePage = trim((string)($body['sourcePage'] ?? ''));
        $id = newId('INQ');
        $pdo->prepare('INSERT INTO inquiries (id, name, email, phone, service, requirements, source_page) VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                $id,
                $name,
                $email,
                safeTrunc(trim((string)($body['phone'] ?? '')), 40),
                safeTrunc(trim((string)($body['service'] ?? '')), 120),
                $requirements,
                safeTrunc($sourcePage !== '' ? $sourcePage : '/', 120),
            ]);
        ok(['id' => $id, 'status' => 'new'], 201);
    }

    if ($pathname === '/api/v1/careers/apply' && $method === 'POST') {
        if (isRateLimited($pdo, $ip, 'apply', 10, 60)) fail(429, 'RATE_LIMITED', 'Too many requests.');
        $body = readJsonBody();
        $role = safeTrunc(trim((string)($body['role'] ?? '')), 160);
        $name = safeTrunc(trim((string)($body['name'] ?? '')), 120);
        $phone = safeTrunc(trim((string)($body['phone'] ?? '')), 40);
        $email = safeTrunc(trim((string)($body['email'] ?? '')), 180);
        $portfolioUrl = safeTrunc(trim((string)($body['portfolioUrl'] ?? '')), 500);
        if ($role === '' || $name === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            fail(422, 'VALIDATION_ERROR', 'Role, name, phone, and valid email are required.');
        }
        if ($portfolioUrl !== '' && !preg_match('/^https?:\/\//i', $portfolioUrl)) {
            fail(422, 'VALIDATION_ERROR', 'Portfolio URL must start with http:// or https://.');
        }
        $id = newId('APP');
        $pdo->prepare('INSERT INTO career_applications (id, role, name, phone, email, experience, portfolio_url, cover_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                $id,
                $role,
                $name,
                $phone,
                $email,
                safeTrunc(trim((string)($body['experience'] ?? '')), 80),
                $portfolioUrl,
                safeTrunc(trim((string)($body['coverNote'] ?? '')), 4000),
            ]);
        ok(['id' => $id, 'status' => 'new'], 201);
    }

    // ── Admin Routes ────────────────────────────────────────
    if (strpos($pathname, '/api/v1/admin/') === 0) {
        $ctx = getAuthContext($pdo, $SESSION_SECRET);
        if (!$ctx) fail(401, 'UNAUTHENTICATED', 'Admin sign-in required.');
        if (!in_array($ctx['user']['role'], ['admin', 'staff'], true)) {
            fail(403, 'FORBIDDEN', 'Admin or staff role required.');
        }

        if (strpos($pathname, '/api/v1/admin/cms/') === 0) {
            $type = substr($pathname, strlen('/api/v1/admin/cms/'));
            if (!array_key_exists($type, $CMS_FILES)) {
                fail(404, 'NOT_FOUND', 'Unknown CMS collection.');
            }
            $filePath = $CMS_FILES[$type];
            if ($method === 'GET') {
                $raw = is_file($filePath) ? trim((string)@file_get_contents($filePath)) : '[]';
                $parsed = json_decode($raw !== '' ? $raw : '[]', true);
                if (json_last_error() !== JSON_ERROR_NONE || !is_array($parsed)) {
                    fail(500, 'INTERNAL_ERROR', 'Stored content file is invalid.');
                }
                ok($parsed);
            }
            if ($method === 'PUT') {
                $rawBody = file_get_contents('php://input', false, null, 0, 524289);
                if ($rawBody === false || strlen($rawBody) > 524288) fail(413, 'PAYLOAD_TOO_LARGE', 'Payload too large.');
                $obj = json_decode(trim($rawBody), false);
                if (json_last_error() !== JSON_ERROR_NONE || !is_object($obj) || !isset($obj->items) || !is_array($obj->items)) {
                    fail(422, 'VALIDATION_ERROR', 'Expected { items: [ ...objects ] }.');
                }
                foreach ($obj->items as $item) {
                    if (!is_object($item)) fail(422, 'VALIDATION_ERROR', 'Each item must be an object.');
                }
                $encoded = json_encode($obj->items, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
                if ($encoded === false) fail(422, 'VALIDATION_ERROR', 'Could not encode items.');
                $tmp = $filePath . '.tmp';
                if (@file_put_contents($tmp, $encoded . "\n", LOCK_EX) === false || !@rename($tmp, $filePath)) {
                    @unlink($tmp);
                    fail(500, 'INTERNAL_ERROR', 'Failed to write content file.');
                }
                ok($obj->items);
            }
        }

        if ($pathname === '/api/v1/admin/inquiries') {
            if ($method === 'GET') {
                ok($pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC')->fetchAll());
            }
            if ($method === 'PATCH') {
                $body = readJsonBody();
                $id = trim((string)($body['id'] ?? ''));
                $status = (string)($body['status'] ?? '');
                if ($id === '' || !in_array($status, ['new', 'contacted', 'closed'], true)) {
                    fail(422, 'VALIDATION_ERROR', 'Valid inquiry id and status required.');
                }
                $stmt = $pdo->prepare('UPDATE inquiries SET status = ? WHERE id = ?');
                $stmt->execute([$status, $id]);
                if ($stmt->rowCount() === 0) fail(404, 'NOT_FOUND', 'Inquiry not found.');
                ok(['id' => $id, 'status' => $status]);
            }
        }

        if ($pathname === '/api/v1/admin/applications') {
            if ($method === 'GET') {
                ok($pdo->query('SELECT * FROM career_applications ORDER BY created_at DESC')->fetchAll());
            }
            if ($method === 'PATCH') {
                $body = readJsonBody();
                $id = trim((string)($body['id'] ?? ''));
                $status = (string)($body['status'] ?? '');
                if ($id === '' || !in_array($status, ['new', 'shortlisted', 'interviewing', 'rejected'], true)) {
                    fail(422, 'VALIDATION_ERROR', 'Valid application id and status required.');
                }
                $stmt = $pdo->prepare('UPDATE career_applications SET status = ? WHERE id = ?');
                $stmt->execute([$status, $id]);
                if ($stmt->rowCount() === 0) fail(404, 'NOT_FOUND', 'Application not found.');
                ok(['id' => $id, 'status' => $status]);
            }
        }
    }

    fail(404, 'NOT_FOUND', 'No API route matches ' . $method . ' ' . $pathname);
} catch (Throwable $e) {
    fail(500, 'INTERNAL_ERROR', 'Internal Server Error.');
}
