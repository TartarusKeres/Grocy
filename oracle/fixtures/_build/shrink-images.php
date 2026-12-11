<?php

/*
 * Scales every *.jpg below a directory down to at most 480 px on the longest side (JPEG quality 70),
 * in place. Used by fetch-demo-resources.sh only. Oracle tooling (P0-02).
 *
 * Usage: php shrink-images.php <dir>
 */

$dir = $argv[1] ?? null;
if ($dir === null || !is_dir($dir))
{
	fwrite(STDERR, "usage: php shrink-images.php <dir>\n");
	exit(2);
}

ini_set('memory_limit', '1G'); // the originals are up to 5472x3648 px
$maxSide = 480;
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
foreach ($it as $file)
{
	if (strtolower($file->getExtension()) !== 'jpg')
	{
		continue;
	}

	$path = $file->getPathname();
	$image = imagecreatefromjpeg($path);
	$width = imagesx($image);
	$height = imagesy($image);
	$scale = min(1, $maxSide / max($width, $height));
	$scaled = imagescale($image, (int)round($width * $scale), (int)round($height * $scale), IMG_BICUBIC);
	imageinterlace($scaled, false);
	imagejpeg($scaled, $path, 70);
	fwrite(STDERR, sprintf("%s: %dx%d -> %dx%d, %d bytes\n", $path, $width, $height, imagesx($scaled), imagesy($scaled), filesize($path)));
}
