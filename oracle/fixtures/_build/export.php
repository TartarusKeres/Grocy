<?php

/*
 * Fixture exporter (P0-02): writes machine-readable snapshots of a legacy grocy.db.
 *
 *   dump/<table>.json   every table (except sqlite_*), all rows ordered by rowid
 *   views/<view>.json   SELECT * FROM <view> for every view, evaluated "now" for user id 1
 *   manifest.json       fixture metadata and row counts
 *
 * The database is opened exactly like services/DatabaseService.php opens it:
 *   - PDO\Sqlite with ERRMODE_EXCEPTION and NULL_EMPTY_STRING semantics ('' is returned as null),
 *   - the same user-defined SQL functions: regexp(), grocy_user_setting() (user id 1, defaults from
 *     config-dist.php) and ceil(),
 * so every value has the PHP type the legacy app sees (int, float, string or null).
 *
 * NULL_EMPTY_STRING hides a distinction the SQL itself makes: a stored '' is not NULL for IS NULL,
 * IFNULL() or joins, and the legacy API stores '' for every null it receives (HTMLPurifier turns null
 * into ''). So the connection fetches with NULL_NATURAL and the exporter applies the NULL_EMPTY_STRING
 * conversion itself, recording every converted cell in "empty_strings" ({column: [row indexes]}):
 * the dump stays exactly what PDO returns, and stays lossless. Run it under
 * libfaketime with the runner's clock spec (build.sh does) so views using 'now' are reproducible.
 * The database is opened read-only; it is never modified.
 *
 * Usage: php export.php <grocy.db> <fixture-dir> <fixture-name>
 * Environment: ORACLE_APP_DIR (legacy app root, for config-dist.php and helpers/extensions.php),
 *              ORACLE_NOW, ORACLE_TZ, ORACLE_API_KEY (recorded in manifest.json).
 */

declare(strict_types=1);

if ($argc !== 4)
{
	fwrite(STDERR, "usage: php export.php <grocy.db> <fixture-dir> <fixture-name>\n");
	exit(2);
}

[, $dbFile, $fixtureDir, $fixtureName] = $argv;
$appDir = getenv('ORACLE_APP_DIR') ?: '';
if (!is_file($dbFile) || !is_dir($fixtureDir) || !is_file("$appDir/config-dist.php"))
{
	fwrite(STDERR, "export.php: need an existing <grocy.db>, <fixture-dir> and ORACLE_APP_DIR (got '$dbFile', '$fixtureDir', '$appDir')\n");
	exit(2);
}

const EXPORT_USER_ID = 1;

// ---- legacy settings: config-dist.php through the legacy helper functions (Setting(), DefaultUserSetting())
// The data dir of a fixture has no config.php of its own (the runner's is empty), so config-dist.php
// alone yields the effective defaults. GROCY_* environment variables would override settings here as in
// the app; build.sh does not pass any.
define('GROCY_DATAPATH', sys_get_temp_dir() . '/grocy-fixture-export-no-settingoverrides');
require_once "$appDir/helpers/extensions.php";
require_once "$appDir/config-dist.php";

// ---- database connection, as DatabaseService::GetDbConnectionRaw()
$pdo = new \PDO\Sqlite('sqlite:' . $dbFile, null, null, [\PDO\Sqlite::ATTR_OPEN_FLAGS => \PDO\Sqlite::OPEN_READONLY]);
$pdo->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
// NULL_NATURAL here; exportRelation() and grocy_user_setting() apply the NULL_EMPTY_STRING conversion
// themselves (see the header), with the same result as DatabaseService's connection attribute.
$pdo->setAttribute(\PDO::ATTR_ORACLE_NULLS, \PDO::NULL_NATURAL);

$pdo->createFunction('regexp', function ($pattern, $value)
{
	mb_regex_encoding('UTF-8');
	return (false !== mb_ereg($pattern, $value)) ? 1 : 0;
});

// As UsersService::GetUserSetting(GROCY_USER_ID, $key): the stored row of user 1, else the default from
// config-dist.php, else null. Defaults keep their PHP type (bool/int/string), which PDO hands to SQLite
// the same way the legacy callback does.
$userSettingsCache = [];
$userSettingStatement = $pdo->prepare('SELECT value FROM user_settings WHERE user_id = :1 AND key = :2');
$pdo->createFunction('grocy_user_setting', function ($value) use (&$userSettingsCache, $userSettingStatement)
{
	if (array_key_exists($value, $userSettingsCache))
	{
		return $userSettingsCache[$value];
	}

	$userSettingStatement->execute([':1' => EXPORT_USER_ID, ':2' => $value]);
	$row = $userSettingStatement->fetch(\PDO::FETCH_ASSOC);
	$userSettingStatement->closeCursor();

	$result = null;
	if ($row !== false)
	{
		$result = $row['value'] === '' ? null : $row['value']; // NULL_EMPTY_STRING, as LessQL gets it
	}
	else
	{
		global $GROCY_DEFAULT_USER_SETTINGS;
		if (array_key_exists($value, $GROCY_DEFAULT_USER_SETTINGS))
		{
			$result = $GROCY_DEFAULT_USER_SETTINGS[$value];
		}
	}

	$userSettingsCache[$value] = $result;
	return $result;
});

$pdo->createFunction('ceil', function ($value)
{
	return ceil($value);
});

// ---- export
const JSON_FLAGS = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR;

/**
 * One relation as {"name", "type", "columns", "empty_strings", "rows"}: one row object per line, keys in
 * column order; "empty_strings" lists, per column, the indexes of the rows whose stored value is ''.
 * Returns the row count.
 */
function exportRelation(\PDO $pdo, string $name, string $type, string $sql, string $file): int
{
	$statement = $pdo->query($sql);
	$columns = [];
	for ($i = 0; $i < $statement->columnCount(); $i++)
	{
		$columns[] = $statement->getColumnMeta($i)['name'];
	}
	if (count($columns) !== count(array_unique($columns)))
	{
		throw new RuntimeException("$type $name has duplicate column names: " . implode(', ', $columns));
	}

	$rows = [];
	$emptyStrings = [];
	while (($row = $statement->fetch(\PDO::FETCH_ASSOC)) !== false)
	{
		foreach ($row as $column => $value)
		{
			if ($value === '')
			{
				$row[$column] = null; // PDO::NULL_EMPTY_STRING
				$emptyStrings[$column][] = count($rows);
			}
		}
		$rows[] = json_encode($row, JSON_FLAGS);
	}
	// columns in column order, row indexes ascending
	$emptyStrings = array_filter(array_replace(array_fill_keys($columns, []), $emptyStrings));

	$out = "{\n";
	$out .= '"name": ' . json_encode($name, JSON_FLAGS) . ",\n";
	$out .= '"type": ' . json_encode($type, JSON_FLAGS) . ",\n";
	$out .= '"columns": ' . json_encode($columns, JSON_FLAGS) . ",\n";
	$out .= '"empty_strings": ' . json_encode((object)$emptyStrings, JSON_FLAGS) . ",\n";
	$out .= '"rows": [' . (count($rows) > 0 ? "\n" . implode(",\n", $rows) . "\n" : '') . "]\n";
	$out .= "}\n";
	file_put_contents($file, $out);

	return count($rows);
}

function relationNames(\PDO $pdo, string $type): array
{
	$statement = $pdo->prepare("SELECT name FROM sqlite_master WHERE type = :type AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name");
	$statement->execute([':type' => $type]);
	return $statement->fetchAll(\PDO::FETCH_COLUMN);
}

function quoteIdentifier(string $name): string
{
	return '"' . str_replace('"', '""', $name) . '"';
}

function resetDir(string $dir): void
{
	if (is_dir($dir))
	{
		foreach (glob("$dir/*.json") as $file)
		{
			unlink($file);
		}
	}
	else
	{
		mkdir($dir, 0777, true);
	}
}

resetDir("$fixtureDir/dump");
resetDir("$fixtureDir/views");

$tableCounts = [];
foreach (relationNames($pdo, 'table') as $table)
{
	$tableCounts[$table] = exportRelation($pdo, $table, 'table', 'SELECT * FROM ' . quoteIdentifier($table) . ' ORDER BY rowid', "$fixtureDir/dump/$table.json");
}

$viewCounts = [];
foreach (relationNames($pdo, 'view') as $view)
{
	// No ORDER BY: rows come in SQLite's natural order for the view, as the legacy app gets them.
	$viewCounts[$view] = exportRelation($pdo, $view, 'view', 'SELECT * FROM ' . quoteIdentifier($view), "$fixtureDir/views/$view.json");
}

$manifest = [
	'fixture' => $fixtureName,
	'now' => getenv('ORACLE_NOW') ?: null,
	'timezone' => getenv('ORACLE_TZ') ?: null,
	'user_id' => EXPORT_USER_ID,
	'api_key' => getenv('ORACLE_API_KEY') ?: null,
	'php_version' => PHP_VERSION,
	'sqlite_version' => $pdo->query('SELECT sqlite_version()')->fetchColumn(),
	'tables' => $tableCounts,
	'views' => $viewCounts,
];
file_put_contents("$fixtureDir/manifest.json", json_encode($manifest, JSON_FLAGS | JSON_PRETTY_PRINT) . "\n");

fwrite(STDERR, sprintf("export.php: %s: %d tables (%d rows), %d views (%d rows)\n", $fixtureName, count($tableCounts), array_sum($tableCounts), count($viewCounts), array_sum($viewCounts)));
