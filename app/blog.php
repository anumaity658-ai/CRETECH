<?php
/**
 * Blog posts and newsletter subscribers.
 *
 * Posts live in storage/private/blog.json (written from the admin panel, Blog page).
 * Only posts with status "published" are ever sent to the public website; drafts stay in the admin.
 * Dates are kept for sorting only: the website never shows them.
 *
 * Article text is plain text with a few simple marks (see blog_render_body), turned into
 * safe HTML here on the server. Nothing the admin types is ever output as raw HTML.
 */
declare(strict_types=1);

require_once __DIR__ . '/cms.php';

const BLOG_CATEGORIES = [
    'website-development' => 'Website Development',
    'app-development' => 'App Development',
    'ui-ux-design' => 'UI/UX Design',
    'seo-marketing' => 'SEO & Marketing',
    'business-growth' => 'Business & Growth',
];

/** Every post, newest first (drafts included). */
function blog_all(): array
{
    $posts = array_values(array_filter(store_read('blog'), 'is_array'));
    usort($posts, static fn ($a, $b) => strcmp((string) ($b['published_at'] ?? $b['created_at'] ?? ''), (string) ($a['published_at'] ?? $a['created_at'] ?? '')));
    return $posts;
}

function blog_is_public(array $post): bool
{
    return ($post['status'] ?? '') === 'published' && empty($post['hidden']) && ($post['slug'] ?? '') !== '';
}

/** Published posts only, newest first. */
function blog_published(): array
{
    return array_values(array_filter(blog_all(), 'blog_is_public'));
}

function blog_find(string $slug): ?array
{
    foreach (blog_published() as $post) {
        if ($post['slug'] === $slug) {
            return $post;
        }
    }
    return null;
}

function blog_post_path(string $slug): string
{
    return 'blog/' . $slug;
}

function blog_category_label(string $key): string
{
    return BLOG_CATEGORIES[$key] ?? '';
}

/** What a blog card needs (no article text, no dates). */
function blog_card(array $post): array
{
    return [
        'slug' => (string) $post['slug'],
        'title' => (string) ($post['title'] ?? ''),
        'excerpt' => (string) ($post['excerpt'] ?? ''),
        'category' => (string) ($post['category'] ?? ''),
        'categoryLabel' => blog_category_label((string) ($post['category'] ?? '')),
        'image' => (string) ($post['image'] ?? ''),
        'imageAlt' => (string) (($post['imageAlt'] ?? '') ?: ($post['title'] ?? '')),
        'featured' => !empty($post['featured']),
    ];
}

/** Data for the /blog page: the featured post first in its own key, then every card. */
function blog_page_data(): array
{
    $cards = array_map('blog_card', blog_published());
    $featured = null;
    foreach ($cards as $c) {
        if ($c['featured']) {
            $featured = $c;
            break;
        }
    }
    return [
        'categories' => array_map(static fn ($k, $l) => ['key' => $k, 'label' => $l], array_keys(BLOG_CATEGORIES), BLOG_CATEGORIES),
        'featured' => $featured ?? ($cards[0] ?? null),
        'posts' => $cards,
    ];
}

/** Data for one article page: the post, its text as HTML and a few related posts. */
function blog_post_data(array $post): array
{
    $related = array_values(array_filter(blog_published(), static fn ($p) => $p['slug'] !== $post['slug']));
    usort($related, static fn ($a, $b) => (int) (($b['category'] ?? '') === ($post['category'] ?? '')) - (int) (($a['category'] ?? '') === ($post['category'] ?? '')));
    return blog_card($post) + [
        'html' => blog_render_body((string) ($post['body'] ?? '')),
        'related' => array_map('blog_card', array_slice($related, 0, 3)),
    ];
}

/* ---------- Article text -> safe HTML ---------- */

/**
 * Simple marks the admin can use:
 *   ## Heading          ### Smaller heading
 *   - item  (or * item) 1. item
 *   > quote
 *   **bold**   *italic*   [link text](https://...)
 *   an empty line starts a new paragraph
 */
function blog_render_body(string $text): string
{
    $lines = explode("\n", str_replace("\r\n", "\n", trim($text)));
    $html = [];
    $para = [];
    $list = null; // 'ul' | 'ol'
    $items = [];

    $flushPara = static function () use (&$para, &$html): void {
        if ($para) {
            $html[] = '<p>' . blog_inline(implode(' ', $para)) . '</p>';
            $para = [];
        }
    };
    $flushList = static function () use (&$list, &$items, &$html): void {
        if ($list) {
            $html[] = '<' . $list . '>' . implode('', array_map(static fn ($i) => '<li>' . blog_inline($i) . '</li>', $items)) . '</' . $list . '>';
            $list = null;
            $items = [];
        }
    };

    foreach ($lines as $line) {
        $t = trim($line);
        if ($t === '') {
            $flushPara();
            $flushList();
            continue;
        }
        if (preg_match('/^(#{2,3})\s+(.+)$/', $t, $m)) {
            $flushPara();
            $flushList();
            $tag = strlen($m[1]) === 2 ? 'h2' : 'h3';
            $html[] = '<' . $tag . '>' . blog_inline($m[2]) . '</' . $tag . '>';
            continue;
        }
        if (preg_match('/^[-*]\s+(.+)$/', $t, $m) || preg_match('/^\d+[.)]\s+(.+)$/', $t, $n)) {
            $flushPara();
            $type = isset($m[1]) ? 'ul' : 'ol';
            if ($list !== $type) {
                $flushList();
                $list = $type;
            }
            $items[] = $m[1] ?? $n[1];
            unset($m, $n);
            continue;
        }
        if (preg_match('/^>\s*(.+)$/', $t, $m)) {
            $flushPara();
            $flushList();
            $html[] = '<blockquote>' . blog_inline($m[1]) . '</blockquote>';
            continue;
        }
        $flushList();
        $para[] = $t;
    }
    $flushPara();
    $flushList();
    return implode("\n", $html);
}

/** Bold, italic and links inside one line. Everything else is escaped. */
function blog_inline(string $text): string
{
    $out = h($text);
    // [text](url): only http(s), mailto and links inside the site
    $out = (string) preg_replace_callback('/\[([^\]]+)\]\(([^)\s]+)\)/', static function (array $m): string {
        $url = html_entity_decode($m[2], ENT_QUOTES, 'UTF-8');
        if (!preg_match('#^(https?://|mailto:|/|[a-z0-9-]+(/|$))#i', $url) || preg_match('/^\s*(javascript|data|vbscript):/i', $url)) {
            return $m[1];
        }
        $host = (string) parse_url($url, PHP_URL_HOST);
        $external = $host !== '' && !preg_match('/(^|\.)squaredcreation\.com$/i', $host) && !str_starts_with($url, 'mailto:');
        return '<a href="' . h($url) . '"' . ($external ? ' target="_blank" rel="noopener"' : '') . '>' . $m[1] . '</a>';
    }, $out);
    $out = (string) preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $out);
    $out = (string) preg_replace('/(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/', '<em>$1</em>', $out);
    return $out;
}

/* ---------- Saving (admin panel) ---------- */

/**
 * Creates or updates a post from the admin form.
 * @return array{0:?array,1:?string} [saved post, error]
 */
function blog_save(array $in, ?string $id): array
{
    $title = clean_text((string) ($in['title'] ?? ''), 160);
    if ($title === '') {
        return [null, 'Please give the post a title.'];
    }
    $slug = slugify((string) ($in['slug'] ?? '')) ?: slugify($title);
    $slug = substr($slug, 0, 90);
    $category = array_key_exists((string) ($in['category'] ?? ''), BLOG_CATEGORIES) ? (string) $in['category'] : 'website-development';
    $status = ($in['status'] ?? '') === 'published' ? 'published' : 'draft';

    $saved = null;
    $error = null;
    store_update('blog', static function (array $all) use ($in, $id, $title, $slug, $category, $status, &$saved, &$error): array {
        $taken = [];
        $index = null;
        foreach ($all as $n => $p) {
            if ($id !== null && ($p['id'] ?? '') === $id) {
                $index = $n;
            } else {
                $taken[] = (string) ($p['slug'] ?? '');
            }
        }
        if ($id !== null && $index === null) {
            $error = 'This post was not found. It may have been deleted.';
            return $all;
        }
        for ($i = 2, $base = $slug; in_array($slug, $taken, true); $i++) {
            $slug = $base . '-' . $i;
        }
        $now = date('c');
        $post = $index !== null ? $all[$index] : ['id' => bin2hex(random_bytes(6)), 'created_at' => $now];
        $post = array_merge($post, [
            'title' => $title,
            'slug' => $slug,
            'category' => $category,
            'excerpt' => clean_text((string) ($in['excerpt'] ?? ''), 320),
            'body' => clean_text((string) ($in['body'] ?? ''), 60000, true),
            'imageAlt' => clean_text((string) ($in['imageAlt'] ?? ''), 160),
            'seoTitle' => clean_text((string) ($in['seoTitle'] ?? ''), 90),
            'seoDescription' => clean_text((string) ($in['seoDescription'] ?? ''), 170),
            'status' => $status,
            'featured' => !empty($in['featured']),
            'hidden' => !empty($in['hidden']),
            'updated_at' => $now,
        ]);
        if (isset($in['image']) && is_string($in['image']) && $in['image'] !== '') {
            $post['image'] = $in['image'];
        }
        if ($status === 'published' && empty($post['published_at'])) {
            $post['published_at'] = $now;
        }
        // only one featured post at a time
        if ($post['featured']) {
            foreach ($all as &$p) {
                $p['featured'] = false;
            }
            unset($p);
        }
        if ($index !== null) {
            $all[$index] = $post;
        } else {
            $all[] = $post;
        }
        $saved = $post;
        return $all;
    });
    return [$saved, $error];
}

function blog_delete(string $id): ?array
{
    $removed = null;
    store_update('blog', static function (array $all) use ($id, &$removed): array {
        foreach ($all as $n => $p) {
            if (($p['id'] ?? '') === $id) {
                $removed = $p;
                array_splice($all, $n, 1);
                break;
            }
        }
        return $all;
    });
    return $removed;
}

function blog_by_id(string $id): ?array
{
    foreach (store_read('blog') as $p) {
        if (is_array($p) && ($p['id'] ?? '') === $id) {
            return $p;
        }
    }
    return null;
}
