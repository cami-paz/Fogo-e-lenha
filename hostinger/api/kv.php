<?php
// Fogo e Leña · servicio de sincronización (PHP + MySQL) para Hostinger.
// GET  kv.php?since=ISO&limit=1000&offset=0  -> filas cambiadas desde "since"
// POST kv.php  (JSON: [{"key":"o:abc","value":{...}}])  -> guarda/actualiza filas
// GET  kv.php?ping=1  -> prueba de que el servicio está instalado (sin clave)
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-Api-Key');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Cache-Control: no-store');

function out(int $code, array $data): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
if (isset($_GET['ping'])) out(200, ['ok' => true, 'php' => PHP_VERSION, 'config' => is_file(__DIR__ . '/config.php')]);

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) out(500, ['message' => 'Falta api/config.php (copia config.sample.php y complétalo)']);
$cfg = require $cfgFile;

$sent = $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!is_string($cfg['api_key'] ?? null) || strlen($cfg['api_key']) < 8 || !hash_equals($cfg['api_key'], $sent)) {
    out(401, ['message' => 'Clave incorrecta']);
}

try {
    $pdo = new PDO($cfg['dsn'], $cfg['user'] ?? null, $cfg['pass'] ?? null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $sqlite = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite';
    if ($sqlite) {
        $pdo->exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at TEXT NOT NULL)');
        $pdo->exec('CREATE INDEX IF NOT EXISTS kv_updated ON kv (updated_at)');
    } else {
        $pdo->exec('CREATE TABLE IF NOT EXISTS kv (k VARCHAR(190) NOT NULL PRIMARY KEY, v LONGTEXT NOT NULL, updated_at DATETIME(3) NOT NULL, KEY kv_updated (updated_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    }

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $limit = max(1, min(1000, (int)($_GET['limit'] ?? 1000)));
        $offset = max(0, (int)($_GET['offset'] ?? 0));
        $since = $_GET['since'] ?? '';
        $sql = 'SELECT k, v, updated_at FROM kv';
        $args = [];
        if ($since !== '') {
            if (!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/', $since)) out(400, ['message' => 'since inválido']);
            $sql .= ' WHERE updated_at > ?';
            $args[] = str_replace(['T', 'Z'], [' ', ''], $since);
        }
        $sql .= ' ORDER BY updated_at ASC, k ASC LIMIT ' . $limit . ' OFFSET ' . $offset;
        $st = $pdo->prepare($sql);
        $st->execute($args);
        $parts = [];
        foreach ($st as $r) {
            $ts = (string)$r['updated_at'];
            if (strpos($ts, '.') === false) $ts .= '.000';
            $iso = str_replace(' ', 'T', substr($ts, 0, 23)) . 'Z';
            // "v" ya es JSON válido (se validó al guardar): se entrega tal cual
            $parts[] = '{"key":' . json_encode($r['k'], JSON_UNESCAPED_UNICODE) . ',"value":' . $r['v'] . ',"updated_at":"' . $iso . '"}';
        }
        echo '[' . implode(',', $parts) . ']';
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input');
        if ($raw === false || strlen($raw) > 8 * 1024 * 1024) out(413, ['message' => 'Cuerpo demasiado grande']);
        $rows = json_decode($raw); // sin 'true': conserva {} como objeto vacío
        if (!is_array($rows)) out(400, ['message' => 'JSON inválido']);
        $now = (new DateTime('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s.v');
        $sql = $sqlite
            ? 'INSERT INTO kv (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at'
            : 'INSERT INTO kv (k, v, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v), updated_at = VALUES(updated_at)';
        $st = $pdo->prepare($sql);
        $pdo->beginTransaction();
        $n = 0;
        foreach ($rows as $r) {
            if (!is_object($r) || !isset($r->key) || !property_exists($r, 'value')) { $pdo->rollBack(); out(400, ['message' => 'Fila inválida']); }
            if (!is_string($r->key) || !preg_match('/^[oc]:[A-Za-z0-9_\-]{1,120}$/', $r->key)) { $pdo->rollBack(); out(400, ['message' => 'Clave de fila inválida']); }
            $st->execute([$r->key, json_encode($r->value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), $now]);
            $n++;
        }
        $pdo->commit();
        out(201, ['ok' => true, 'n' => $n]);
    }

    out(405, ['message' => 'Método no permitido']);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('kv.php: ' . $e->getMessage());
    out(500, ['message' => 'Error del servidor (revisa los datos de la base en config.php)']);
}
