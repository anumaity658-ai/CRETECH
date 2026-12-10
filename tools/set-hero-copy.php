<?php
/**
 * One-time helper (command line only): copy the hero banner text from
 * content/site-config.js into the admin-saved content (storage/private/cms.json).
 *
 * Only the heading lines, the orange script word and the paragraph of the
 * hero banners change. Labels, buttons, images and all other saved content stay
 * as they are. A backup of cms.json is written next to it first.
 *
 *   php tools/set-hero-copy.php
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../app/cms.php';

$path = store_path('cms');
if (!is_file($path)) {
    exit("No saved CMS content; the site already uses content/site-config.js.\n");
}
$backup = $path . '.bak-' . date('Ymd-His');
if (!copy($path, $backup)) {
    exit("Backup failed, nothing changed.\n");
}
echo "Backup: $backup\n";

$new = cms_defaults()['home']['heroSlides'] ?? [];

store_update('cms', static function (array $current) use ($new): array {
    $slides = $current['content']['home']['heroSlides'] ?? null;
    if (!is_array($slides)) {
        echo "No saved hero slides; nothing to change.\n";
        return $current;
    }
    foreach ($slides as $i => $slide) {
        if (!isset($new[$i]) || !is_array($slide)) {
            continue;
        }
        foreach (['titleLines', 'script', 'intro'] as $key) {
            $slides[$i][$key] = $new[$i][$key];
        }
        echo 'Banner ' . ($i + 1) . ': ' . implode(' ', $new[$i]['titleLines']) . ' ' . $new[$i]['script'] . "\n";
    }
    $current['content']['home']['heroSlides'] = $slides;
    $current['version'] = (int) ($current['version'] ?? 0) + 1;
    $current['updated_at'] = date('c');
    return $current;
});
echo "Done.\n";
