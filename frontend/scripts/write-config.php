<?php
// Usage: php write-config.php <target>. Writes the API's database config from DB_* variables.
$env = [];
foreach (['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'] as $key) {
    $env[$key] = getenv($key) ?: throw new Exception("$key is not set");
}
$config = [
    'dsn' => "mysql:host={$env['DB_HOST']};port={$env['DB_PORT']};dbname={$env['DB_NAME']};charset=utf8mb4",
    'user' => $env['DB_USER'],
    'password' => $env['DB_PASSWORD'],
];
file_put_contents($argv[1], '<?php return ' . var_export($config, true) . ";\n") !== false || exit(1);
