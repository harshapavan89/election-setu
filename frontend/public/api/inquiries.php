<?php
// POST saves a demo inquiry; GET only reports whether the database is reachable.
// config.php is written by the deploy workflow from GitHub secrets, never committed.

function respond(int $status, bool $success, string $message): never
{
    http_response_code($status);
    echo json_encode(['success' => $success, 'message' => $message]);
    exit;
}

header('Content-Type: application/json');
header('Cache-Control: no-store');

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'GET' && $method !== 'POST') {
    respond(405, false, 'Method not allowed');
}

$values = [];

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);

    // field => [maximum length, required]
    $fields = [
        'name' => [100, true],
        'mobile' => [10, true],
        'electionLevel' => [100, true],
        'state' => [100, true],
        'district' => [100, false],
        'message' => [1000, false],
    ];

    foreach ($fields as $field => [$max, $required]) {
        $value = $input[$field] ?? '';
        if (!is_string($value) || mb_strlen($value = trim($value)) > $max || ($required && $value === '')) {
            respond(400, false, "Invalid $field");
        }
        $values[] = $value;
    }

    if (!preg_match('/^[6-9]\d{9}$/D', $values[1])) {
        respond(400, false, 'Invalid mobile number');
    }
}

try {
    $config = require __DIR__ . '/config.php';
    $db = new PDO($config['dsn'], $config['user'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
    $db->exec("CREATE TABLE IF NOT EXISTS inquiries (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        mobile CHAR(10) NOT NULL,
        election_level VARCHAR(100) NOT NULL,
        state VARCHAR(100) NOT NULL,
        district VARCHAR(100) NOT NULL DEFAULT '',
        message VARCHAR(1000) NOT NULL DEFAULT '',
        status ENUM('Pending', 'Contacted', 'Completed') NOT NULL DEFAULT 'Pending',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) DEFAULT CHARSET=utf8mb4");

    if ($method === 'GET') {
        respond(200, true, 'Database connected');
    }

    $db->prepare('INSERT INTO inquiries (name, mobile, election_level, state, district, message)
        VALUES (?, ?, ?, ?, ?, ?)')->execute($values);
} catch (Throwable $error) {
    error_log('Inquiry API: ' . $error->getMessage());
    respond(500, false, 'Unable to save inquiry. Please try again later.');
}

respond(201, true, 'Inquiry submitted successfully');
