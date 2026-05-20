<?php
// api.php — API de datos del Torneo de Oratoria de Chamberí
// Maneja GET y POST sobre datos.json sin ninguna dependencia externa.

$DATA_FILE = __DIR__ . '/datos.json';
$VACIO     = json_encode(['equipos' => [], 'puntuaciones' => []], JSON_PRETTY_PRINT);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

// Preflight CORS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// GET — devuelve datos.json
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    echo file_exists($DATA_FILE) ? file_get_contents($DATA_FILE) : $VACIO;
    exit;
}

// POST — guarda datos.json
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = file_get_contents('php://input');
    $parsed = json_decode($body);
    if ($parsed === null) {
        http_response_code(400);
        echo json_encode(['error' => 'JSON inválido']);
        exit;
    }
    file_put_contents($DATA_FILE, json_encode($parsed, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    echo json_encode(['ok' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
