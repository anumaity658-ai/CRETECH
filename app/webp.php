<?php
/**
 * WebP copies of photos: photo.jpg -> photo.jpg.webp (same picture, smaller file).
 * .htaccess serves the .webp copy to browsers that support it; the original stays for the rest.
 * If the WebP copy would not be smaller, a photo.jpg.nowebp marker is written instead.
 */
declare(strict_types=1);

const WEBP_QUALITY = 85;

/** Makes (or refreshes) the WebP copy of one JPG/PNG. Returns true when a usable .webp exists. */
function webp_make(string $src): bool
{
    if (!preg_match('/\.(jpe?g|png)$/i', $src) || !is_file($src) || !function_exists('imagewebp')) {
        return false;
    }
    $dst = $src . '.webp';
    $skip = $src . '.nowebp';
    $srcTime = (int) filemtime($src);
    if (is_file($dst) && filemtime($dst) >= $srcTime) {
        return true;
    }
    if (is_file($skip) && filemtime($skip) >= $srcTime) {
        return false;
    }
    $info = @getimagesize($src);
    if (!$info) {
        return false;
    }
    $img = $info[2] === IMAGETYPE_PNG ? @imagecreatefrompng($src) : ($info[2] === IMAGETYPE_JPEG ? @imagecreatefromjpeg($src) : false);
    if (!$img) {
        return false;
    }
    if ($info[2] === IMAGETYPE_PNG) {
        imagepalettetotruecolor($img);
        imagealphablending($img, false);
        imagesavealpha($img, true);
    }
    $tmp = $dst . '.tmp';
    $ok = @imagewebp($img, $tmp, WEBP_QUALITY);
    imagedestroy($img);
    if (!$ok || !is_file($tmp)) {
        @unlink($tmp);
        return false;
    }
    if (filesize($tmp) >= filesize($src)) {
        @unlink($tmp);
        @unlink($dst);
        @touch($skip);
        return false;
    }
    @unlink($skip);
    return @rename($tmp, $dst);
}
