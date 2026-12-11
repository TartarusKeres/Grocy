<?php

/*
 * Router script for PHP's built-in web server (`php -S`), used by the oracle legacy runner.
 *
 * Existing static files below public/ (css, js, images, public/packages from yarn) are served
 * directly by the built-in server. Every other request goes to Grocy's front controller
 * public/index.php, exactly as the .htaccess rewrite rule of a normal installation does.
 *
 * This file is oracle tooling (P0-01). It never modifies the legacy application.
 */

$publicDir = realpath(getenv('ORACLE_APP_DIR') . '/public');
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');

if ($path !== '/')
{
	$file = realpath($publicDir . $path);
	if ($file !== false && is_file($file) && str_starts_with($file, $publicDir . '/') && strtolower(pathinfo($file, PATHINFO_EXTENSION)) !== 'php')
	{
		return false;
	}
}

$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['SCRIPT_FILENAME'] = $publicDir . '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';

require $publicDir . '/index.php';
