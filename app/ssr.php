<?php
/**
 * Plain HTML copy of each page's text, sent inside <main> with the page.
 * js/script.js replaces <main> with the designed page straight away, so visitors never see it
 * (it is hidden while JavaScript runs, see the <style> in ssr_head()). Search engines and
 * link previews that do not run JavaScript (Bing, AI search, WhatsApp, LinkedIn) read this
 * copy instead: the same words, headings and links as the designed page.
 */
declare(strict_types=1);

/** Hides the copy from visitors whose browser runs JavaScript (the designed page replaces it). */
function ssr_head(): string
{
    return '<script>document.documentElement.classList.add("js")</script>'
        . '<style>.js .ssr-copy{display:none}</style>';
}

/** "Our Project *Journey*\nnext line" -> "Our Project Journey next line" */
function ssr_plain(string $s): string
{
    $s = str_replace(['*', "\r"], '', $s);
    return trim((string) preg_replace('/\s+/u', ' ', $s));
}

function ssr_link(string $href): string
{
    $href = trim($href);
    if ($href === '' || $href === '#') {
        return '';
    }
    if (preg_match('#^(https?:|mailto:|tel:)#i', $href)) {
        return $href;
    }
    if (preg_match('#^[a-z][a-z0-9+.-]*:#i', $href)) {
        return ''; // javascript:, data: ...
    }
    return $href; // relative to <base href>
}

/**
 * Walks one part of the site content and writes its words as simple HTML:
 * titles -> headings, texts -> paragraphs, lists of words -> lists, buttons -> links.
 */
function ssr_walk(mixed $node, int $level, array &$out): void
{
    if (is_string($node)) {
        if (ssr_is_words($node)) {
            $out[] = '<p>' . h(ssr_plain($node)) . '</p>';
        }
        return;
    }
    if (!is_array($node)) {
        return;
    }
    // a list of plain strings: a bullet list
    if (array_is_list($node) && $node !== [] && count(array_filter($node, 'is_string')) === count($node)) {
        $items = array_filter(array_map('ssr_plain', $node), static fn ($s) => $s !== '' && ssr_is_words($s));
        if ($items) {
            $out[] = '<ul>' . implode('', array_map(static fn ($s) => '<li>' . h($s) . '</li>', $items)) . '</ul>';
        }
        return;
    }
    if (array_is_list($node)) {
        foreach ($node as $child) {
            ssr_walk($child, $level, $out);
        }
        return;
    }
    // own-design pages: each text item already says what it is (h2, h3, p ...)
    if (($node['t'] ?? '') === 'txt' && isset($node['text']) && is_string($node['text'])) {
        $tag = in_array($node['tag'] ?? 'p', ['h2', 'h3', 'h4', 'p', 'li'], true) ? ($node['tag'] ?? 'p') : 'p';
        $tag = $tag === 'li' ? 'p' : $tag;
        $text = ssr_plain($node['text']);
        if ($text !== '') {
            $out[] = "<$tag>" . h($text) . "</$tag>";
        }
        return;
    }
    $hTag = 'h' . min(4, max(2, $level));
    // button / link
    if (isset($node['label'], $node['href']) && is_string($node['label']) && is_string($node['href'])) {
        $href = ssr_link($node['href']);
        $label = ssr_plain($node['label']);
        if ($label !== '') {
            $out[] = '<p>' . ($href !== '' ? '<a href="' . h($href) . '">' . h($label) . '</a>' : h($label)) . '</p>';
        }
    }
    // FAQ
    if (isset($node['q']) && is_string($node['q'])) {
        $out[] = "<$hTag>" . h(ssr_plain($node['q'])) . "</$hTag>";
        if (isset($node['a']) && is_string($node['a'])) {
            $out[] = '<p>' . h(ssr_plain($node['a'])) . '</p>';
        }
    }
    // stats: "250" + "+" + label
    if (isset($node['number']) && (is_string($node['number']) || is_int($node['number'])) && trim((string) ($node['label'] ?? '')) !== '') {
        $out[] = '<p>' . h(ssr_plain((string) $node['number'] . (string) ($node['suffix'] ?? '')) . ' ' . ssr_plain((string) ($node['label'] ?? ''))) . '</p>';
    }
    if (isset($node['eyebrow']) && is_string($node['eyebrow'])) {
        $out[] = '<p>' . h(ssr_plain($node['eyebrow'])) . '</p>';
    }
    $title = '';
    if (isset($node['titleLines']) && is_array($node['titleLines'])) {
        $title = implode(' ', array_map(static fn ($l) => is_string($l) ? $l : '', $node['titleLines']));
    } elseif (isset($node['title']) && is_string($node['title'])) {
        $title = $node['title'];
    }
    if ($title !== '') {
        if (isset($node['script']) && is_string($node['script'])) {
            $title .= ' ' . $node['script'];
        }
        $out[] = "<$hTag>" . h(ssr_plain($title)) . "</$hTag>";
    }
    foreach (['subtitle', 'lead', 'text', 'intro', 'summary', 'short', 'description', 'quote', 'highlight', 'message', 'note', 'line', 'scoreLabel'] as $k) {
        if (isset($node[$k]) && is_string($node[$k]) && ssr_plain($node[$k]) !== '' && ssr_is_words($node[$k])) {
            $out[] = '<p>' . h(ssr_plain($node[$k])) . '</p>';
        }
    }
    foreach (['benefitsTitle', 'includedTitle', 'processTitle', 'otherTitle'] as $k) {
        if (isset($node[$k]) && is_string($node[$k])) {
            $out[] = '<h' . min(4, $level + 1) . '>' . h(ssr_plain($node[$k])) . '</h' . min(4, $level + 1) . '>';
        }
    }
    // everything inside: sections, cards, lists
    $done = ['label', 'href', 'q', 'a', 'number', 'suffix', 'eyebrow', 'title', 'titleLines', 'script', 'subtitle', 'lead', 'text', 'intro',
        'summary', 'short', 'description', 'quote', 'highlight', 'message', 'note', 'line', 'scoreLabel', 'benefitsTitle', 'includedTitle',
        'processTitle', 'otherTitle', 'tag', 't'];
    foreach ($node as $k => $child) {
        if (!is_string($k) || in_array($k, $done, true) || $k[0] === '_' || is_string($child) && !in_array($k, ['features'], true)) {
            continue; // other single words: pictures, colours, settings
        }
        ssr_walk($child, $level + 1, $out);
    }
}

/** A real sentence or phrase, not a file name, colour or setting. */
function ssr_is_words(string $s): bool
{
    $s = trim($s);
    return $s !== '' && !preg_match('#^(\#|https?:|assets/|uploads/|[a-z0-9_-]+\.(jpe?g|png|webp|svg|mp4)$)#i', $s)
        && !preg_match('#^[MLCQZHVSA0-9 .,\-]+$#i', $s); // drawing data of the decorative lines
}

/** The page's main heading, as the designed page shows it. */
function ssr_h1(array $hero): string
{
    if (isset($hero['titleLines']) && is_array($hero['titleLines'])) {
        $t = implode(' ', array_filter($hero['titleLines'], 'is_string'));
    } else {
        $t = (string) ($hero['title'] ?? '');
    }
    if (isset($hero['script']) && is_string($hero['script'])) {
        $t .= ' ' . $hero['script'];
    }
    return ssr_plain($t);
}

/** One hero: <h1> + its texts and buttons. */
function ssr_hero(array $hero, array &$out): void
{
    if (isset($hero['eyebrow']) && is_string($hero['eyebrow'])) {
        $out[] = '<p>' . h(ssr_plain($hero['eyebrow'])) . '</p>';
    }
    $out[] = '<h1>' . h(ssr_h1($hero)) . '</h1>';
    $rest = $hero;
    unset($rest['eyebrow'], $rest['title'], $rest['titleLines'], $rest['script']);
    ssr_walk($rest, 2, $out);
}

/** The whole plain copy of the page, ready to go inside <main>. */
function ssr_main(array $route, array $data, array $pageData): string
{
    $out = [];
    $page = (string) $route['page'];
    $services = array_values(array_filter($data['services'] ?? [], 'is_array'));
    $serviceLinks = static function () use ($services, &$out): void {
        $out[] = '<ul>' . implode('', array_map(static fn ($s) => '<li><a href="' . h(service_path((string) ($s['slug'] ?? ''))) . '">'
            . h(ssr_plain((string) ($s['title'] ?? ''))) . '</a>' . (!empty($s['short']) ? ' - ' . h(ssr_plain((string) $s['short'])) : '') . '</li>', $services)) . '</ul>';
    };

    if ($page === 'home') {
        $home = $data['home'] ?? [];
        ssr_hero((array) ($home['heroSlides'][0] ?? []), $out);
        foreach ($home as $k => $section) {
            if ($k === 'heroSlides' || $k[0] === '_') {
                continue;
            }
            ssr_walk($section, 2, $out);
            if ($k === 'servicesSection') {
                $serviceLinks();
            }
        }
    } elseif ($page === 'service-detail' && $route['service'] !== null) {
        $s = $route['service'];
        $p = (array) ($s['page'] ?? []);
        ssr_hero((array) ($p['hero'] ?? ['title' => $s['title'] ?? '', 'text' => $s['summary'] ?? '']), $out);
        if ($p) {
            ssr_walk($p['body'] ?? [], 2, $out);
            ssr_walk(array_diff_key($p, ['hero' => 1, 'body' => 1, 'faq' => 1]), 2, $out);
            ssr_walk($p['faq'] ?? [], 2, $out);
        } else {
            ssr_walk(['intro' => $s['intro'] ?? '', 'features' => $s['features'] ?? []], 2, $out);
        }
        $out[] = '<h2>' . h(ssr_plain((string) ($data['servicesPage']['others']['title'] ?? 'Other Services'))) . '</h2>';
        $serviceLinks();
    } elseif (in_array($page, ['about', 'services', 'process', 'contact'], true)) {
        $key = ['about' => 'about', 'services' => 'servicesPage', 'process' => 'processPage', 'contact' => 'contactPage'][$page];
        $part = (array) ($data[$key] ?? []);
        $heroKey = isset($part['banner']) ? 'banner' : 'hero';
        ssr_hero((array) ($part[$heroKey] ?? []), $out);
        unset($part[$heroKey], $part['form']);
        foreach ($part as $k => $section) {
            if (is_string($k) && $k[0] !== '_') {
                ssr_walk($section, 2, $out);
            }
        }
        if ($page === 'services') {
            $serviceLinks();
        }
        if ($page === 'contact') {
            $site = $data['site'] ?? [];
            $out[] = '<p>Email: <a href="mailto:' . h((string) ($site['email'] ?? '')) . '">' . h((string) ($site['email'] ?? '')) . '</a></p>';
            if (!empty($site['phone'])) {
                $out[] = '<p>Phone: <a href="tel:' . h(preg_replace('/[^0-9+]/', '', (string) $site['phone'])) . '">' . h((string) $site['phone']) . '</a></p>';
            }
            if (!empty($site['location'])) {
                $out[] = '<p>Location: ' . h((string) $site['location']) . '</p>';
            }
        }
    } elseif (in_array($page, ['privacy-policy', 'terms-and-conditions', 'disclaimer'], true)) {
        $l = (array) ($data['legal'][$page] ?? []);
        $out[] = '<h1>' . h(ssr_plain((string) ($l['title'] ?? ''))) . '</h1>';
        if (!empty($l['intro'])) {
            $out[] = '<p>' . h(ssr_plain((string) $l['intro'])) . '</p>';
        }
        foreach ((array) ($l['body'] ?? []) as $para) {
            if (is_string($para)) {
                $out[] = '<p>' . h(ssr_plain($para)) . '</p>';
            }
        }
    } elseif ($page === 'blog') {
        ssr_hero((array) ($data['blogPage']['hero'] ?? []), $out);
        $cards = (array) ($pageData['blog']['posts'] ?? []);
        foreach ($cards as $c) {
            if (!is_array($c)) {
                continue;
            }
            $out[] = '<h2><a href="blog/' . h((string) ($c['slug'] ?? '')) . '">' . h((string) ($c['title'] ?? '')) . '</a></h2>';
            if (!empty($c['excerpt'])) {
                $out[] = '<p>' . h((string) $c['excerpt']) . '</p>';
            }
        }
    } elseif ($page === 'blog-post' && is_array($pageData['post'] ?? null)) {
        $post = $pageData['post'];
        $out[] = '<h1>' . h((string) ($post['title'] ?? '')) . '</h1>';
        if (!empty($post['excerpt'])) {
            $out[] = '<p>' . h((string) $post['excerpt']) . '</p>';
        }
        $out[] = (string) ($post['html'] ?? ''); // already safe: built by blog_render_body()
        foreach (['related' => 'Related Articles', 'others' => 'Other Blogs'] as $k => $label) {
            $list = array_filter((array) ($post[$k] ?? []), 'is_array');
            if ($list) {
                $out[] = '<h2>' . $label . '</h2><ul>' . implode('', array_map(static fn ($c) => '<li><a href="blog/' . h((string) ($c['slug'] ?? '')) . '">' . h((string) ($c['title'] ?? '')) . '</a></li>', $list)) . '</ul>';
            }
        }
    } else {
        $n = (array) ($data['notFound'] ?? []);
        $out[] = '<h1>' . h(ssr_plain((string) ($n['title'] ?? 'Page not found'))) . '</h1>';
        if (!empty($n['text'])) {
            $out[] = '<p>' . h(ssr_plain((string) $n['text'])) . '</p>';
        }
    }
    // remove repeats next to each other (same text written twice in the data)
    $clean = [];
    foreach ($out as $line) {
        if ($line !== '' && end($clean) !== $line) {
            $clean[] = $line;
        }
    }
    return '<div class="ssr-copy">' . implode("\n", $clean) . '</div>';
}
