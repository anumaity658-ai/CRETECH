<?php
/**
 * Serves every page of the site.
 *  1. Works out the clean address (/about, /services/seo-services ...)
 *  2. 301-redirects old addresses (about.php, terms.php, *.html, trailing slashes, capitals)
 *  3. Loads the matching HTML template and fills in: <base>, SEO tags, structured data,
 *     tracking tags and the page data that js/script.js renders.
 */
declare(strict_types=1);

require_once __DIR__ . '/app/cms.php';
require_once __DIR__ . '/app/security.php';
require_once __DIR__ . '/app/urls.php';
require_once __DIR__ . '/app/seo.php';
require_once __DIR__ . '/app/tracking.php';

send_security_headers();

[$path, $needsCleanup] = url_request_path();

$redirect = url_redirect_for($path, $_GET);
if ($redirect !== null) {
    redirect_permanent($redirect);
}
if ($needsCleanup) {
    redirect_permanent($path);
}

$route = url_resolve($path);
$data = cms_public_data();
// A service's own page design ("page") is large: send it only on that service's page.
foreach ($data['services'] ?? [] as $i => $service) {
    if (is_array($service) && ($service['slug'] ?? '') !== $route['slug']) {
        // keep only the banner picture: the Services page cards show it
        $data['services'][$i]['heroImage'] = (string) ($service['page']['hero']['image'] ?? $service['hero']['image'] ?? '');
        unset($data['services'][$i]['page']);
    }
    // homepage carousel: card-size cut of the same banner (tools/make-svc-cards.php), while it is up to date
    if ($route['page'] === 'home' && is_array($service)) {
        $hero = (string) ($service['page']['hero']['image'] ?? $service['hero']['image'] ?? '');
        $card = 'assets/images/svc-cards/' . ($service['slug'] ?? '') . '.jpg';
        if ($hero !== '' && is_file(__DIR__ . '/' . $card) && is_file(__DIR__ . '/' . $hero) && filemtime(__DIR__ . '/' . $card) >= filemtime(__DIR__ . '/' . $hero)) {
            $data['services'][$i]['cardImage'] = $card;
        }
    }
}

$template = (string) file_get_contents(__DIR__ . '/' . $route['template']);

$pageData = [
    'page' => $route['page'],
    'slug' => $route['slug'],
    'formToken' => $route['page'] === 'contact' ? form_token() : null,
];
$jsonFlags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
$dataScript = '<script>window.SITE_DATA=' . json_encode($data, $jsonFlags)
    . ';window.PAGE_DATA=' . json_encode($pageData, $jsonFlags) . ';</script>';

$head = '<base href="' . h(url_base()) . '">' . "\n" . seo_head($route, $data);

// Start downloading the first hero photo straight away (it is the largest thing on the homepage).
$firstSlide = $data['home']['heroSlides'][0] ?? null;
if ($route['page'] === 'home' && is_array($firstSlide) && !empty($firstSlide['image'])) {
    $small = (string) ($firstSlide['imageSmall'] ?? '');
    $phone = (string) ($firstSlide['imagePhone'] ?? '');
    // same picks as the hero <picture>: phone photo up to 600px, small photo up to 760px, big photo above
    $pre = static fn (string $src, string $media) => "\n" . '<link rel="preload" as="image" fetchpriority="high" href="' . h($src) . '"' . ($media !== '' ? ' media="' . $media . '"' : '') . '>';
    // laptops / tablets (601px and up) show the hero video, not the photo (js/hero-video.js):
    // start with the video's first frame, the first thing they see
    $poster = 'assets/images/hero/videos/hero-1-c-poster.jpg';
    if ($phone !== '' && is_file(__DIR__ . '/' . $poster)) {
        $head .= $pre($poster, '(min-width: 601px)') . $pre($phone, '(max-width: 600px)');
    } elseif ($small === '' && $phone === '') {
        $head .= $pre((string) $firstSlide['image'], '');
    } else {
        $head .= $pre((string) $firstSlide['image'], '(min-width: 761px)');
        if ($phone !== '') {
            $head .= $pre($phone, '(max-width: 600px)');
        }
        if ($small !== '') {
            $head .= $pre($small, $phone !== '' ? '(min-width: 601px) and (max-width: 760px)' : '(max-width: 760px)');
        }
    }
}
// Service pages and About: start downloading the banner photo straight away (the biggest thing on screen)
$banner = $route['service'] !== null
    ? (string) ($route['service']['page']['hero']['image'] ?? '')
    : ($route['page'] === 'about' ? (string) ($data['about']['banner']['image'] ?? '') : '');
if ($banner !== '' && !str_starts_with($banner, 'http')) {
    $head .= "\n" . '<link rel="preload" as="image" href="' . h($banner) . '">';
}
// copy protection for the public website (not the admin panel)
$head .= "\n" . '<script src="js/protect.js" defer></script>'
    . "\n" . '<style>body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:default}input,textarea,select,[contenteditable="true"]{-webkit-user-select:text;user-select:text}@media print{body{display:none!important}}</style>';
$trackingHead = tracking_head();
if ($trackingHead !== '') {
    $head .= "\n" . $trackingHead;
}

$html = (string) preg_replace('#<title>.*?</title>\s*#s', '', $template, 1);
// Speed: the render-critical CSS / JS have minified copies (x.min.css / x.min.js, made with Node: terser + lightningcss).
// Line 1 of a copy holds the md5 of the source it was made from; the copy is used only while that still matches,
// so after an edit the normal file is served until the copy is made again.
// First visit (no "sc_v" cookie yet): these files are put inside the page itself, so a phone does not have to open
// extra connections before it can show anything (the server speaks HTTP/1.1). Later pages use the cached files.
$inline = empty($_COOKIE['sc_v']);
if ($inline) {
    setcookie('sc_v', '1', ['expires' => time() + 30 * 86400, 'path' => url_base(), 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
}
foreach (['css/cms.css', 'css/style.css', 'js/site-components.js', 'js/script.js'] as $asset) {
    $min = (string) preg_replace('/\.(css|js)$/', '.min.$1', $asset);
    $stamp = is_file(__DIR__ . '/' . $min) ? (string) file_get_contents(__DIR__ . '/' . $min, false, null, 0, 48) : '';
    if ($stamp === '' || !str_starts_with($stamp, '/*src-md5:' . md5_file(__DIR__ . '/' . $asset) . '*/')) {
        continue;
    }
    $html = str_replace('"' . $asset . '"', '"' . $min . '"', $html);
    if ($inline) {
        $code = (string) file_get_contents(__DIR__ . '/' . $min);
        $code = substr($code, (int) strpos($code, "\n") + 1); // drop the md5 line
        if (str_ends_with($asset, '.css')) {
            // "../assets/x" in a css/ file = "assets/x" from the page (its <base> is the site root)
            $code = (string) preg_replace('#url\((["\']?)\.\./#', 'url($1', $code);
            $html = str_replace('<link rel="stylesheet" href="' . $min . '">', '<style>' . $code . '</style>', $html);
        } elseif (stripos($code, '</script') === false) {
            $html = str_replace('<script src="' . $min . '"></script>', '<script>' . $code . '</script>', $html);
        }
    }
}
$html = str_replace(
    ['<!--HEAD-->', '<!--BODY-START-->', '<!--DATA-->', '<script src="content/site-config.js"></script>'],
    [$head, tracking_body(), $dataScript, ''],
    $html
);

http_response_code($route['status']);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo $html;
