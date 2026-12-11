<?php

/*
 * Ensures the oracle API key exists in a migrated Grocy database. Idempotent.
 *
 * Usage: php bootstrap.php <path/to/grocy.db> <api-key> <created-timestamp "YYYY-MM-DD HH:MM:SS">
 *
 * The key belongs to the user with the lowest id (user 1 = "admin" on a fresh install),
 * never expires and has key_type "default", so it is accepted in the GROCY-API-KEY header.
 * An existing row with the same key is left untouched.
 *
 * Oracle tooling (P0-01). Runs without libfaketime; the timestamp is passed explicitly.
 */

if ($argc !== 4)
{
	fwrite(STDERR, "usage: php bootstrap.php <grocy.db> <api-key> <created-timestamp>\n");
	exit(2);
}

[, $dbFile, $apiKey, $createdTimestamp] = $argv;

if (!is_file($dbFile))
{
	fwrite(STDERR, "bootstrap.php: database '$dbFile' not found (did the migrations run?)\n");
	exit(1);
}

$db = new PDO('sqlite:' . $dbFile, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$db->exec('PRAGMA busy_timeout = 10000');

if ($db->query("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'api_keys'")->fetchColumn() == 0)
{
	fwrite(STDERR, "bootstrap.php: table api_keys does not exist (did the migrations run?)\n");
	exit(1);
}

$stmt = $db->prepare('SELECT COUNT(*) FROM api_keys WHERE api_key = ?');
$stmt->execute([$apiKey]);
if ($stmt->fetchColumn() > 0)
{
	echo "api key already present\n";
	exit(0);
}

$userId = $db->query('SELECT MIN(id) FROM users')->fetchColumn();
if ($userId === null || $userId === false)
{
	fwrite(STDERR, "bootstrap.php: no user exists\n");
	exit(1);
}

$stmt = $db->prepare("INSERT INTO api_keys (api_key, user_id, expires, key_type, description, row_created_timestamp) VALUES (?, ?, '2999-12-31 23:59:59', 'default', 'oracle legacy runner', ?)");
$stmt->execute([$apiKey, $userId, $createdTimestamp]);
echo "api key created for user id $userId\n";
