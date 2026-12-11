<?php

/*
 * Makes a freshly built fixture database reproducible (P0-02). Runs after the legacy runner has stopped.
 *
 * Legacy hashes passwords with password_hash(PASSWORD_ARGON2ID), which uses a random salt (migration
 * 0027 for "admin", UsersService for users created through the API). Every run would therefore produce a
 * different users.password, and so a different grocy.db. This script replaces each such hash with a
 * fixed, valid argon2id hash of the SAME password, so logins behave exactly as before.
 *
 * Every password hash in the database must verify against one of the known passwords below, otherwise
 * the script fails (a user with an unknown password would silently stay non-reproducible).
 * Rows whose password is not a password_hash() hash (the demo users have the literal 'x') are left as is.
 *
 * Usage: php postprocess.php <grocy.db>
 */

declare(strict_types=1);

// password => fixed hash of it, generated once with password_hash($password, PASSWORD_ARGON2ID)
const CANONICAL_HASHES = [
	'admin' => '$argon2id$v=19$m=65536,t=4,p=1$VlV1RlFseTgvcTVwdHZDUA$eNx9FW16LGU9tUAdnEvbrE78EQmnhHD7YIWLUA62VZg',
	'test' => '$argon2id$v=19$m=65536,t=4,p=1$cHViUlM0ajU1eGVOMDZteQ$yU41Td+ZTd5le+SOG+UFjsSJNjZZvXesWvGUNmXlxkQ',
];

if ($argc !== 2 || !is_file($argv[1]))
{
	fwrite(STDERR, "usage: php postprocess.php <grocy.db>\n");
	exit(2);
}

foreach (CANONICAL_HASHES as $password => $hash)
{
	if (!password_verify((string)$password, $hash))
	{
		fwrite(STDERR, "postprocess.php: the canonical hash for '$password' does not verify\n");
		exit(1);
	}
}

$db = new \PDO\Sqlite('sqlite:' . $argv[1]);
$db->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);

$update = $db->prepare('UPDATE users SET password = :hash WHERE id = :id');
$changed = 0;
foreach ($db->query('SELECT id, username, password FROM users ORDER BY id')->fetchAll(\PDO::FETCH_ASSOC) as $user)
{
	if (password_get_info($user['password'])['algo'] === null)
	{
		continue; // not a password_hash() hash
	}

	$known = null;
	foreach (CANONICAL_HASHES as $password => $hash)
	{
		if (password_verify((string)$password, $user['password']))
		{
			$known = $hash;
			break;
		}
	}
	if ($known === null)
	{
		fwrite(STDERR, "postprocess.php: user {$user['id']} ({$user['username']}) has a password that is not in CANONICAL_HASHES\n");
		exit(1);
	}

	if ($known !== $user['password'])
	{
		$update->execute([':hash' => $known, ':id' => $user['id']]);
		$changed++;
	}
}

fwrite(STDERR, "postprocess.php: $changed password hash(es) replaced by their canonical form\n");
