<?php
/**
 * Newsletter: subscribers are kept in storage/private/subscribers.json (server only).
 *
 *  1. Subscribe  -> saved as "pending" and a confirmation email is sent (double opt-in).
 *  2. Confirm    -> the link in that email marks the address "confirmed".
 *  3. Unsubscribe-> every confirmation / future newsletter email carries a one-click link.
 *
 * Mail goes out through PHP mail() (the server's own mail system, same as contact enquiries).
 * No outside service or API key is needed; the admin panel lists and exports subscribers.
 */
declare(strict_types=1);

require_once __DIR__ . '/security.php';
require_once __DIR__ . '/urls.php';

const NEWSLETTER_LIMIT_PER_HOUR = 5;

function subscribers_all(): array
{
    return array_values(array_filter(store_read('subscribers'), 'is_array'));
}

function newsletter_find_by_email(string $email): ?array
{
    foreach (subscribers_all() as $s) {
        if (strcasecmp((string) ($s['email'] ?? ''), $email) === 0) {
            return $s;
        }
    }
    return null;
}

/** At most a few sign-ups per visitor per hour (same counter file as the contact form, own key). */
function newsletter_rate_limited(): bool
{
    $visitor = 'nl:' . hash('sha256', client_ip() . '|' . app_secret());
    $limited = false;
    store_update('ratelimit', static function (array $hits) use ($visitor, &$limited): array {
        $hourAgo = time() - 3600;
        $times = array_values(array_filter((array) ($hits[$visitor] ?? []), static fn ($t) => $t > $hourAgo));
        if (count($times) >= NEWSLETTER_LIMIT_PER_HOUR) {
            $limited = true;
        } else {
            $times[] = time();
        }
        $hits[$visitor] = $times;
        return $hits;
    });
    return $limited;
}

/**
 * @return array{0:string,1:string} [result, message]. result: ok | already | error
 */
function newsletter_subscribe(string $email): array
{
    $existing = newsletter_find_by_email($email);
    if ($existing && ($existing['status'] ?? '') === 'confirmed') {
        return ['already', 'You are already subscribed. Thank you!'];
    }

    $token = $existing['token'] ?? bin2hex(random_bytes(16));
    $row = null;
    store_update('subscribers', static function (array $all) use ($email, $token, &$row): array {
        foreach ($all as &$s) {
            if (strcasecmp((string) ($s['email'] ?? ''), $email) === 0) {
                $s['status'] = 'pending';
                $s['token'] = $s['token'] ?? $token;
                $s['requested_at'] = date('c');
                $row = $s;
                return $all;
            }
        }
        unset($s);
        $row = ['id' => bin2hex(random_bytes(6)), 'email' => $email, 'status' => 'pending', 'token' => $token,
            'created_at' => date('c'), 'requested_at' => date('c'), 'ip' => client_ip()];
        $all[] = $row;
        return $all;
    });

    if (!newsletter_mail_confirm($row)) {
        error_log('Newsletter: confirmation email could not be sent to ' . $email);
        return ['error', 'We could not send the confirmation email right now. Please try again later or write to us.'];
    }
    return ['ok', 'Almost done! Please check your inbox and click the link to confirm your subscription.'];
}

/** Sets the status of the subscriber with this token. @return string|null the email, or null if the link is not valid */
function newsletter_set_status(string $token, string $status): ?string
{
    if (!preg_match('/^[a-f0-9]{32}$/', $token)) {
        return null;
    }
    $email = null;
    store_update('subscribers', static function (array $all) use ($token, $status, &$email): array {
        foreach ($all as &$s) {
            if (hash_equals((string) ($s['token'] ?? ''), $token)) {
                $s['status'] = $status;
                $s[$status . '_at'] = date('c');
                $email = (string) $s['email'];
                break;
            }
        }
        return $all;
    });
    return $email;
}

function newsletter_link(string $action, string $token): string
{
    return absolute_url('admin/public.php') . '?action=' . $action . '&t=' . $token;
}

function newsletter_mail_confirm(array $sub): bool
{
    $site = cms_data()['site'] ?? [];
    $name = (string) ($site['name'] ?? 'Squared Creation');
    $host = preg_replace('/^www\./', '', (string) parse_url(site_url(), PHP_URL_HOST)) ?: 'localhost';
    $from = app_env('MAIL_FROM', 'website@' . $host);
    $replyTo = (string) ($site['email'] ?? '');

    $confirm = newsletter_link('confirm', $sub['token']);
    $unsubscribe = newsletter_link('unsubscribe', $sub['token']);
    $subject = 'Please confirm your subscription to ' . $name;
    $body = "Hello,\n\n"
        . "Thank you for subscribing to the {$name} blog.\n"
        . "Please confirm your email address by opening this link:\n\n{$confirm}\n\n"
        . "If you did not ask for this, simply ignore this email and you will not hear from us.\n\n"
        . "Unsubscribe at any time: {$unsubscribe}\n\n"
        . "{$name}\n" . site_url() . "\n";
    $headers = [
        'From: ' . $name . ' <' . $from . '>',
        'Content-Type: text/plain; charset=UTF-8',
        'List-Unsubscribe: <' . $unsubscribe . '>',
    ];
    if (filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    return @mail($sub['email'], '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, implode("\r\n", $headers));
}
