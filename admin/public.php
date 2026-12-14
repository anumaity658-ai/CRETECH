<?php
/**
 * Public endpoints used by the website (no login needed):
 *   GET  admin/public.php?action=data     -> site content as JSON
 *   POST admin/public.php?action=enquiry  -> contact form submission
 *   POST admin/public.php?action=subscribe -> newsletter sign-up (sends a confirmation email)
 *   GET  admin/public.php?action=confirm|unsubscribe&t=<token> -> links from that email
 */
declare(strict_types=1);

require_once __DIR__ . '/../app/cms.php';
require_once __DIR__ . '/../app/security.php';
require_once __DIR__ . '/../app/urls.php';
require_once __DIR__ . '/../app/contact-guard.php';
require_once __DIR__ . '/../app/contact-mail.php';

send_security_headers();

$action = (string) ($_GET['action'] ?? '');
$method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($action === 'data' && $method === 'GET') {
    json_reply(['ok' => true, 'data' => cms_public_data()]);
}

if ($action === 'enquiry' && $method === 'POST') {
    $messages = cms_data()['contact'] ?? [];

    $reply = static function (bool $ok, string $message, int $status = 200): never {
        if (wants_json()) {
            json_reply(['ok' => $ok, 'message' => $message], $status);
        }
        header('Location: ' . url_to('contact-us') . ($ok ? '?sent=1' : '?error=1'), true, 303);
        exit;
    };

    $enquiry = [
        'name' => clean_text((string) ($_POST['name'] ?? ''), 100),
        'email' => clean_text((string) ($_POST['email'] ?? ''), 150),
        'phone' => clean_text((string) ($_POST['phone'] ?? ''), 30),
        'service' => clean_text((string) ($_POST['service'] ?? ''), 100),
        'message' => clean_text((string) ($_POST['message'] ?? ''), 4000, true),
    ];

    $allowedServices = array_merge(array_column(cms_data()['services'] ?? [], 'title'), ['Other', '']);
    $valid = $enquiry['name'] !== ''
        && filter_var($enquiry['email'], FILTER_VALIDATE_EMAIL)
        && preg_match('/^[0-9+()\-.\s]*$/', $enquiry['phone'])
        && in_array($enquiry['service'], $allowedServices, true)
        && $enquiry['message'] !== '';
    if (!$valid) {
        $reply(false, 'Please enter your name, a valid email address and your message.', 422);
    }

    $guard = contact_guard($_POST, $enquiry['message']);
    if ($guard !== null) {
        error_log('Enquiry blocked (' . $guard . ') from ' . client_ip()); // so a lost enquiry can be traced
    }
    if ($guard === 'spam') {
        $reply(true, (string) ($messages['success'] ?? 'Thank you!')); // bots get a fake success
    }
    if ($guard === 'expired') {
        $reply(false, 'This form has expired. Please reload the page and try again.', 419);
    }
    if ($guard === 'rate-limit') {
        $reply(false, 'You have sent several messages recently. Please try again later or email us directly.', 429);
    }

    try {
        $saved = enquiry_save($enquiry + ['ip' => client_ip()]);
    } catch (Throwable $e) {
        error_log('Enquiry save failed: ' . $e->getMessage());
        $saved = null;
    }
    $mailed = enquiry_mail($enquiry);
    if ($saved !== null) {
        enquiry_mark_mailed($saved['id'], $mailed);
    }

    if ($saved === null && !$mailed) {
        $reply(false, (string) ($messages['error'] ?? 'Your message could not be sent.'), 500);
    }
    $reply(true, (string) ($messages['success'] ?? 'Thank you!'));
}

/* ---------- Newsletter (blog pages) ---------- */

if ($action === 'subscribe' && $method === 'POST') {
    require_once __DIR__ . '/../app/newsletter.php';
    $email = strtolower(clean_text((string) ($_POST['email'] ?? ''), 150));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_reply(['ok' => false, 'message' => 'Please enter a valid email address.'], 422);
    }
    // hidden field that people never fill (bots do): answer like a success so bots learn nothing
    if (trim((string) ($_POST['sc_hp'] ?? '')) !== '') {
        json_reply(['ok' => true, 'message' => 'Almost done! Please check your inbox and click the link to confirm your subscription.']);
    }
    $problem = form_token_problem((string) ($_POST['token'] ?? ''), 'newsletter', 0, 86400);
    if ($problem === 'expired') {
        json_reply(['ok' => false, 'message' => 'This page has been open for a long time. Please reload it and try again.'], 419);
    }
    if ($problem !== null) {
        json_reply(['ok' => false, 'message' => 'Something went wrong. Please reload the page and try again.'], 400);
    }
    if (newsletter_rate_limited()) {
        json_reply(['ok' => false, 'message' => 'Too many tries. Please wait a while and try again.'], 429);
    }
    try {
        [$result, $message] = newsletter_subscribe($email);
    } catch (Throwable $e) {
        error_log('Newsletter save failed: ' . $e->getMessage());
        [$result, $message] = ['error', 'Something went wrong on our side. Please try again later.'];
    }
    json_reply(['ok' => $result !== 'error', 'already' => $result === 'already', 'message' => $message], $result === 'error' ? 500 : 200);
}

if (($action === 'confirm' || $action === 'unsubscribe') && $method === 'GET') {
    require_once __DIR__ . '/../app/newsletter.php';
    $email = newsletter_set_status((string) ($_GET['t'] ?? ''), $action === 'confirm' ? 'confirmed' : 'unsubscribed');
    $state = $email === null ? 'invalid' : ($action === 'confirm' ? 'confirmed' : 'unsubscribed');
    header('Location: ' . url_to('blog') . '?newsletter=' . $state . '#newsletter', true, 303);
    exit;
}

json_reply(['ok' => false, 'message' => 'Not found'], 404);
