<?php
/**
 * Homepage "Our Services" carousel: makes a card-size picture of every service's own banner
 * (assets/images/svc-cards/<slug>.jpg, 800 x 400): the right part of the banner, where the picture is,
 * the same part the "Other Services" cards on service pages show.
 * Run after a service banner changes: php tools/make-svc-cards.php  (then php tools/make-webp.php)
 * page.php uses the card picture only while it is newer than the banner, otherwise the banner itself.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require __DIR__ . '/../app/cms.php';

$root = dirname(__DIR__);
$out = "$root/assets/images/svc-cards";
is_dir($out) || mkdir($out, 0775, true);
$W = 800;
$H = 400;
foreach (cms_public_data()['services'] ?? [] as $s) {
    $src = (string) ($s['page']['hero']['image'] ?? $s['hero']['image'] ?? '');
    if ($src === '' || str_starts_with($src, 'http') || !is_file("$root/$src")) {
        echo "no banner file: {$s['slug']}\n";
        continue;
    }
    $img = @imagecreatefromstring((string) file_get_contents("$root/$src"));
    if (!$img) {
        echo "cannot read: $src\n";
        continue;
    }
    [$sw, $sh] = [imagesx($img), imagesy($img)];
    $cw = (int) min($sw, round($sh * $W / $H));
    $dst = imagecreatetruecolor($W, $H);
    imagecopyresampled($dst, $img, 0, 0, $sw - $cw, 0, $W, $H, $cw, $sh); // right part, like object-position: right
    imagejpeg($dst, "$out/{$s['slug']}.jpg", 84);
    echo "ok: {$s['slug']}\n";
}
