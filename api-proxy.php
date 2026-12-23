<?php
declare(strict_types=1);

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if (!is_string($requestPath) || !preg_match('~^/(?:api|media)(?:/|$)~', $requestPath)) {
    http_response_code(404);
    exit('Not found');
}

if (!function_exists('curl_init')) {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    exit(json_encode(['error' => 'The cPanel hosting account needs the PHP cURL extension enabled.']));
}

$upstream = 'https://mtqvfdoamddzptvljvwe.supabase.co/functions/v1/store' . $requestPath;
if (!empty($_SERVER['QUERY_STRING'])) {
    $upstream .= '?' . $_SERVER['QUERY_STRING'];
}

$forwardHeaders = [];
$incomingHeaders = function_exists('getallheaders') ? getallheaders() : [];
$allowedHeaders = [
    'accept',
    'authorization',
    'content-type',
    'cookie',
    'idempotency-key',
    'origin',
    'x-3pees-request',
];
foreach ($incomingHeaders as $name => $value) {
    if (in_array(strtolower($name), $allowedHeaders, true) && is_string($value)) {
        $forwardHeaders[] = $name . ': ' . $value;
    }
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$responseHeaders = [];
$curl = curl_init($upstream);
curl_setopt_array($curl, [
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_HTTPHEADER => $forwardHeaders,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_CONNECTTIMEOUT => 8,
    CURLOPT_TIMEOUT => 35,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2,
    CURLOPT_HEADERFUNCTION => static function ($handle, string $line) use (&$responseHeaders): int {
        $length = strlen($line);
        if (preg_match('~^HTTP/\S+\s+\d+~i', $line)) {
            $responseHeaders = [];
            return $length;
        }
        if (strpos($line, ':') === false) {
            return $length;
        }

        [$name, $value] = explode(':', $line, 2);
        $name = strtolower(trim($name));
        if (in_array($name, ['cache-control', 'content-disposition', 'content-type', 'set-cookie', 'x-content-type-options'], true)) {
            $responseHeaders[] = [$name, trim($value)];
        }
        return $length;
    },
]);

if (!in_array($method, ['GET', 'HEAD'], true)) {
    $body = file_get_contents('php://input');
    curl_setopt($curl, CURLOPT_POSTFIELDS, $body === false ? '' : $body);
}
if ($method === 'HEAD') {
    curl_setopt($curl, CURLOPT_NOBODY, true);
}

$responseBody = curl_exec($curl);
$curlError = curl_error($curl);
$status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
curl_close($curl);

if ($responseBody === false) {
    error_log('3Pees Supabase proxy failed: ' . $curlError);
    http_response_code(502);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    exit(json_encode(['error' => 'The store service could not be reached.']));
}

http_response_code($status ?: 502);
foreach ($responseHeaders as [$name, $value]) {
    header($name . ': ' . $value, $name !== 'set-cookie');
}
if ($method !== 'HEAD') {
    echo $responseBody;
}
