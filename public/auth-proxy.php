<?php
// Relays sign-in requests (/api/auth/...) from schoolofpurposeglobal.com to the campus backend,
// so Google's sign-in screen shows the school's own address instead of the backend's.
// Only /api/auth/ is relayed. Cookies and redirects pass through unchanged.

$backend = 'https://reliable-corgi-987.eu-west-1.convex.site';
$uri = $_SERVER['REQUEST_URI'] ?? '/';
if (strpos($uri, '/api/auth/') !== 0) {
    http_response_code(404);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$forward = [];
foreach (['Cookie', 'Content-Type', 'Accept', 'Accept-Language', 'User-Agent', 'Origin', 'Referer'] as $name) {
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    if ($name === 'Content-Type' && isset($_SERVER['CONTENT_TYPE'])) $key = 'CONTENT_TYPE';
    if (!empty($_SERVER[$key])) $forward[] = $name . ': ' . $_SERVER[$key];
}
$forward[] = 'X-Forwarded-Host: ' . ($_SERVER['HTTP_HOST'] ?? '');
$forward[] = 'X-Forwarded-Proto: https';

$responseHeaders = [];
$ch = curl_init($backend . $uri);
curl_setopt_array($ch, [
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_HTTPHEADER => $forward,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_HEADERFUNCTION => function ($ch, $line) use (&$responseHeaders) {
        $parts = explode(':', $line, 2);
        if (count($parts) === 2) $responseHeaders[] = [trim($parts[0]), trim($parts[1])];
        return strlen($line);
    },
]);
if (!in_array($method, ['GET', 'HEAD'], true)) {
    curl_setopt($ch, CURLOPT_POSTFIELDS, file_get_contents('php://input'));
}
$body = curl_exec($ch);
if ($body === false) {
    http_response_code(502);
    header('Content-Type: text/plain');
    echo 'Sign-in is temporarily unavailable. Please try again.';
    exit;
}
http_response_code(curl_getinfo($ch, CURLINFO_RESPONSE_CODE));
curl_close($ch);

$pass = ['location', 'set-cookie', 'content-type', 'cache-control', 'access-control-allow-origin', 'access-control-allow-credentials', 'vary'];
foreach ($responseHeaders as [$name, $value]) {
    if (in_array(strtolower($name), $pass, true)) header($name . ': ' . $value, false);
}
echo $body;
