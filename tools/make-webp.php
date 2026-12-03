<?php
/**
 * Makes WebP copies of every JPG/PNG in assets/ and uploads/ (new or changed photos only).
 * Run: php tools/make-webp.php
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require __DIR__ . '/../app/webp.php';

$root = dirname(__DIR__);
$made = $skipped = 0;
foreach (['assets', 'uploads'] as $folder) {
    if (!is_dir("$root/$folder")) {
        continue;
    }
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator("$root/$folder", FilesystemIterator::SKIP_DOTS));
    foreach ($it as $file) {
        if (preg_match('/\.(jpe?g|png)$/i', $file->getFilename())) {
            webp_make($file->getPathname()) ? $made++ : $skipped++;
        }
    }
}
echo "WebP ready: $made, kept original (WebP not smaller): $skipped\n";
