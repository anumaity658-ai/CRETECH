<?php
/** Makes the WebP copy of one uploaded photo the first time it is asked for, then serves it (or the original). */
declare(strict_types=1);
require __DIR__ . '/app/webp.php';

$path = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH));
if (!preg_match('#^/uploads/media/([A-Za-z0-9._-]+\.(jpe?g|png))$#i', $path, $m)) {
    http_response_code(404);
    exit;
}
$src = __DIR__ . '/uploads/media/' . $m[1];
if (!is_file($src)) {
    http_response_code(404);
    exit;
}
$webp = webp_make($src);
$file = $webp ? $src . '.webp' : $src;
header('Content-Type: ' . ($webp ? 'image/webp' : (preg_match('/png$/i', $src) ? 'image/png' : 'image/jpeg')));
header('Content-Length: ' . filesize($file));
header('Vary: Accept');
header('Cache-Control: public, max-age=2592000');
readfile($file);
