<?php
/**
 * SEO: title, description, canonical, share (Open Graph / Twitter) tags and
 * structured data (JSON-LD) for every page.
 */
declare(strict_types=1);

require_once __DIR__ . '/urls.php';

function seo_strip_markup(string $text): string
{
    return trim((string) preg_replace('/\s+/', ' ', str_replace(['*', "\n"], ['', ' '], $text)));
}

function seo_image(string $image): string
{
    if (str_starts_with($image, 'http')) {
        return $image;
    }
    // our own pictures (assets/..., uploads/...) -> full address on this site; bare ids are Unsplash photos
    if (str_contains($image, '/') || preg_match('/\.(jpe?g|png|webp|gif)$/i', $image)) {
        return absolute_url($image);
    }
    return 'https://images.unsplash.com/' . $image . '?auto=format&fit=crop&w=1200&q=80';
}

/** @return array{title:string, description:string, canonical:string, image:string, type:string, robots:string} */
function seo_meta(array $route, array $data): array
{
    $pages = $data['seo']['pages'] ?? [];
    $meta = $pages[$route['page']] ?? $pages['home'] ?? [];
    $title = (string) ($meta['title'] ?? $data['site']['name'] ?? '');
    $description = (string) ($meta['description'] ?? '');
    $keywords = (string) ($meta['keywords'] ?? '');
    $image = (string) ($data['seo']['image'] ?? '');

    if ($route['service'] !== null) {
        $service = $route['service'];
        $title = ($service['seoTitle'] ?? '') ?: $service['title'] . ' Services | ' . ($data['site']['name'] ?? '');
        $description = ($service['seoDescription'] ?? '') ?: ($service['summary'] ?? $service['short'] ?? '');
        $keywords = (string) ($service['seoKeywords'] ?? '');
        // share picture: the service banner (what the page shows first)
        $image = (string) (($service['page']['hero']['image'] ?? '') ?: ($service['image'] ?? $image));
    }

    if ($route['page'] === 'blog-post' && !empty($route['post'])) {
        $post = $route['post'];
        $title = (($post['seoTitle'] ?? '') ?: $post['title']) . ' | ' . ($data['site']['name'] ?? '');
        $description = (string) (($post['seoDescription'] ?? '') ?: ($post['excerpt'] ?? ''));
        $keywords = '';
        $image = (string) (($post['image'] ?? '') ?: $image);
    } elseif ($route['page'] === 'blog') {
        $image = (string) (($data['blogPage']['hero']['image'] ?? '') ?: $image);
    }

    return [
        'title' => seo_strip_markup($title),
        'description' => seo_strip_markup($description),
        'keywords' => seo_strip_markup($keywords),
        'canonical' => absolute_url($route['path']),
        'image' => $image !== '' ? seo_image($image) : '',
        'type' => $route['page'] === 'home' ? 'website' : 'article',
        'robots' => $route['status'] === 200 ? 'index, follow' : 'noindex, follow',
    ];
}

function seo_schema(array $route, array $data): array
{
    $site = $data['site'] ?? [];
    $home = absolute_url('');
    // the demo number (+91 98765 43210) is not a real phone: keep it out of Google data until the real one is set
    if (preg_replace('/\D/', '', (string) ($site['phone'] ?? '')) === '919876543210') {
        unset($site['phone']);
    }
    $sameAs = array_values(array_filter(array_map(
        static fn ($s) => (string) ($s['url'] ?? ''),
        $site['socials'] ?? []
    ), static fn ($url) => str_starts_with($url, 'http')));

    $locationParts = array_map('trim', explode(',', (string) ($site['location'] ?? '')));
    $serviceList = array_values(array_filter($data['services'] ?? [], static fn ($s) => !empty($s['slug']) && empty($s['draft'])));
    $plain = static fn ($t) => seo_strip_markup(str_replace("\n", ' ', (string) $t));

    // the business: a professional service company (local business type) in Noida, serving all of India
    $organization = array_filter([
        '@type' => ['Organization', 'ProfessionalService'],
        '@id' => $home . '#organization',
        'name' => $site['name'] ?? '',
        'url' => $home,
        'logo' => !empty($site['logo']) ? absolute_url((string) $site['logo']) : null,
        'image' => !empty($data['seo']['image']) ? seo_image((string) $data['seo']['image']) : null,
        'description' => $plain($site['footerText'] ?? ''),
        'slogan' => $site['tagline'] ?? null,
        'email' => $site['email'] ?? null,
        'telephone' => $site['phone'] ?? null,
        'priceRange' => '₹₹',
        'address' => count($locationParts) > 1 ? [
            '@type' => 'PostalAddress',
            'addressLocality' => $locationParts[0],
            'addressRegion' => 'Uttar Pradesh',
            'addressCountry' => 'IN',
        ] : null,
        'areaServed' => ['@type' => 'Country', 'name' => 'India'],
        'contactPoint' => !empty($site['email']) ? array_filter([
            '@type' => 'ContactPoint', 'contactType' => 'customer service', 'email' => $site['email'],
            'telephone' => $site['phone'] ?? null, 'areaServed' => 'IN', 'availableLanguage' => ['English', 'Hindi'],
        ]) : null,
        'knowsAbout' => array_map(static fn ($s) => $plain($s['title']), $serviceList) ?: null,
        'hasOfferCatalog' => $serviceList ? [
            '@type' => 'OfferCatalog', 'name' => 'Digital and technical services',
            'itemListElement' => array_map(static fn ($s) => [
                '@type' => 'Offer', 'itemOffered' => ['@type' => 'Service', 'name' => $plain($s['title']), 'url' => absolute_url(service_path((string) $s['slug']))],
            ], $serviceList),
        ] : null,
        'sameAs' => $sameAs ?: null,
    ]);

    $graph = [$organization];
    $graph[] = ['@type' => 'WebSite', '@id' => $home . '#website', 'name' => $site['name'] ?? '', 'url' => $home, 'inLanguage' => 'en-IN', 'publisher' => ['@id' => $home . '#organization']];

    // the page itself (About / Contact get their own page types)
    $meta = seo_meta($route, $data);
    if ($route['status'] === 200) {
        $graph[] = [
            '@type' => ['about' => 'AboutPage', 'contact' => 'ContactPage', 'services' => 'CollectionPage', 'blog' => 'CollectionPage'][$route['page']] ?? 'WebPage',
            '@id' => $meta['canonical'] . '#webpage', 'url' => $meta['canonical'], 'name' => $meta['title'], 'description' => $meta['description'],
            'inLanguage' => 'en-IN', 'isPartOf' => ['@id' => $home . '#website'], 'about' => ['@id' => $home . '#organization'],
        ];
    }

    // questions and answers shown on the page -> FAQ rich results
    $faqs = [];
    if ($route['page'] === 'home') {
        $faqs = $data['home']['faqSection']['items'] ?? $data['home']['faq']['items'] ?? [];
    } elseif ($route['page'] === 'process') {
        $faqs = $data['processPage']['faq']['items'] ?? [];
    } elseif ($route['service'] !== null) {
        $faqs = $route['service']['page']['faq']['items'] ?? [];
    }
    $faqs = array_values(array_filter($faqs, static fn ($f) => !empty($f['q']) && !empty($f['a'])));
    if ($faqs) {
        $graph[] = [
            '@type' => 'FAQPage',
            'mainEntity' => array_map(static fn ($f) => [
                '@type' => 'Question',
                'name' => $plain($f['q']),
                'acceptedAnswer' => ['@type' => 'Answer', 'text' => $plain($f['a'])],
            ], $faqs),
        ];
    }

    if ($route['service'] !== null) {
        $graph[] = array_filter([
            '@type' => 'Service',
            '@id' => absolute_url($route['path']) . '#service',
            'name' => $plain($route['service']['title']),
            'serviceType' => $plain($route['service']['title']),
            'description' => $meta['description'],
            'url' => absolute_url($route['path']),
            'image' => $meta['image'] ?: null,
            'provider' => ['@id' => $home . '#organization'],
            'areaServed' => ['@type' => 'Country', 'name' => 'India'],
            'audience' => ['@type' => 'BusinessAudience', 'audienceType' => 'Startups, small businesses, companies and individuals'],
        ]);
    }

    if ($route['page'] === 'blog-post' && !empty($route['post'])) {
        $post = $route['post'];
        $graph[] = array_filter([
            '@type' => 'BlogPosting',
            '@id' => $meta['canonical'] . '#article',
            'mainEntityOfPage' => ['@id' => $meta['canonical'] . '#webpage'],
            'headline' => $plain((string) $post['title']),
            'description' => $meta['description'],
            'image' => $meta['image'] ?: null,
            'datePublished' => (string) ($post['published_at'] ?? '') ?: null,
            'dateModified' => (string) ($post['updated_at'] ?? $post['published_at'] ?? '') ?: null,
            'articleSection' => blog_category_label((string) ($post['category'] ?? '')) ?: null,
            'inLanguage' => 'en-IN',
            'author' => ['@id' => $home . '#organization'],
            'publisher' => ['@id' => $home . '#organization'],
        ]);
    }

    if ($route['page'] !== 'home' && $route['status'] === 200) {
        $crumbs = [['Home', '']];
        if ($route['page'] === 'blog-post' && !empty($route['post'])) {
            $crumbs[] = ['Blog', 'blog'];
            $crumbs[] = [(string) $route['post']['title'], $route['path']];
        } elseif ($route['service'] !== null) {
            $crumbs[] = ['Services', 'services'];
            $crumbs[] = [$route['service']['title'], $route['path']];
        } else {
            $crumbs[] = [seo_strip_markup(explode('|', seo_meta($route, $data)['title'])[0]), $route['path']];
        }
        $graph[] = [
            '@type' => 'BreadcrumbList',
            'itemListElement' => array_map(static fn ($c, $i) => [
                '@type' => 'ListItem', 'position' => $i + 1, 'name' => trim($c[0]), 'item' => absolute_url($c[1]),
            ], $crumbs, array_keys($crumbs)),
        ];
    }

    return ['@context' => 'https://schema.org', '@graph' => $graph];
}

function seo_head(array $route, array $data): string
{
    $m = seo_meta($route, $data);
    $siteName = (string) ($data['seo']['siteName'] ?? $data['site']['name'] ?? '');
    $tags = [
        '<title>' . h($m['title']) . '</title>',
        '<meta name="description" content="' . h($m['description']) . '">',
        '<meta name="robots" content="' . h($m['robots'] === 'index, follow' ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' : $m['robots']) . '">',
    ];
    if (($m['keywords'] ?? '') !== '') {
        $tags[] = '<meta name="keywords" content="' . h($m['keywords']) . '">';
    }
    if ($route['status'] === 200) {
        $tags[] = '<link rel="canonical" href="' . h($m['canonical']) . '">';
    }
    $tags[] = '<meta property="og:site_name" content="' . h($siteName) . '">';
    $tags[] = '<meta property="og:type" content="' . h($m['type']) . '">';
    $tags[] = '<meta property="og:title" content="' . h($m['title']) . '">';
    $tags[] = '<meta property="og:description" content="' . h($m['description']) . '">';
    $tags[] = '<meta property="og:url" content="' . h($m['canonical']) . '">';
    $tags[] = '<meta property="og:locale" content="en_IN">';
    $tags[] = '<meta name="twitter:card" content="summary_large_image">';
    $tags[] = '<meta name="twitter:title" content="' . h($m['title']) . '">';
    $tags[] = '<meta name="twitter:description" content="' . h($m['description']) . '">';
    if ($m['image'] !== '') {
        $tags[] = '<meta property="og:image" content="' . h($m['image']) . '">';
        $tags[] = '<meta name="twitter:image" content="' . h($m['image']) . '">';
        $tags[] = '<meta property="og:image:alt" content="' . h($m['title']) . '">';
    }
    $schema = json_encode(seo_schema($route, $data), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
    $tags[] = '<script type="application/ld+json">' . $schema . '</script>';
    return implode("\n", $tags);
}
