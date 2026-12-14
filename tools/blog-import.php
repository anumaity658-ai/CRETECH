<?php
/**
 * Helper (command line only): publish a blog post from a JSON file in content/blog-posts/.
 * A post whose web address (slug) already exists is left alone, so running it twice is safe.
 *
 *   php tools/blog-import.php content/blog-posts/<file>.json
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../app/blog.php';

$file = (string) ($argv[1] ?? '');
$real = realpath($file);
$dir = realpath(__DIR__ . '/../content/blog-posts');
if ($real === false || $dir === false || !str_starts_with($real, $dir . DIRECTORY_SEPARATOR)) {
    exit("Give a file from content/blog-posts/.\n");
}
$in = json_decode((string) file_get_contents($real), true);
if (!is_array($in) || empty($in['title'])) {
    exit("The file could not be read.\n");
}
foreach (blog_all() as $p) {
    if (($p['slug'] ?? '') === ($in['slug'] ?? '')) {
        exit("Already there: /blog/{$p['slug']} (nothing changed)\n");
    }
}
$in['status'] = 'published';
$in['featured'] = !empty($in['featured']) ? '1' : '';
[$post, $error] = blog_save($in, null);
if ($error !== null) {
    exit("Not saved: $error\n");
}
echo "Published: /blog/{$post['slug']}\n";
