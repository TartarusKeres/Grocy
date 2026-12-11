<?php

/*
 * Cross-check of a fixture's snapshots against the running legacy app (P0-02, used by check.sh).
 *
 * For every entity that GET /api/objects/{entity} lists (ExposedEntity minus ExposedEntityNoListing in
 * grocy.openapi.json), the API response must contain the same rows as dump/<entity>.json (tables) or
 * views/<entity>.json (views), in the same order. The API adds a "userfields" property, which is ignored.
 * Values must be equal with the same JSON type, except that an integer and a float are equal when they are
 * numerically equal (json_encode() in the API drops ".0", the exporter keeps it).
 *
 * This proves that the exporter reads the database exactly like the app does (PDO types, NULL_EMPTY_STRING,
 * the SQL functions and the frozen clock).
 *
 * Usage: php crosscheck.php <base-url> <api-key> <fixture-dir>
 * Environment: ORACLE_APP_DIR (legacy app root, for grocy.openapi.json)
 */

declare(strict_types=1);

if ($argc !== 4)
{
	fwrite(STDERR, "usage: php crosscheck.php <base-url> <api-key> <fixture-dir>\n");
	exit(2);
}
[, $baseUrl, $apiKey, $fixtureDir] = $argv;

$spec = json_decode(file_get_contents(getenv('ORACLE_APP_DIR') . '/grocy.openapi.json'), true, 512, JSON_THROW_ON_ERROR);
$schemas = $spec['components']['schemas'];
$entities = array_values(array_diff($schemas['ExposedEntity']['enum'], $schemas['ExposedEntityNoListing']['enum']));

function valuesEqual($a, $b): bool
{
	if ((is_int($a) || is_float($a)) && (is_int($b) || is_float($b)))
	{
		return (float)$a === (float)$b;
	}
	return $a === $b;
}

$failures = 0;
foreach ($entities as $entity)
{
	$file = is_file("$fixtureDir/dump/$entity.json") ? "$fixtureDir/dump/$entity.json" : "$fixtureDir/views/$entity.json";
	$snapshot = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);

	$context = stream_context_create(['http' => ['header' => "GROCY-API-KEY: $apiKey\r\n", 'ignore_errors' => true]]);
	$body = file_get_contents("$baseUrl/api/objects/$entity", false, $context);
	$status = (int)explode(' ', http_get_last_response_headers()[0])[1];
	if ($status !== 200)
	{
		fwrite(STDERR, "crosscheck: $entity: HTTP $status\n");
		$failures++;
		continue;
	}
	$apiRows = json_decode($body, true, 512, JSON_THROW_ON_ERROR);

	$problems = [];
	if (count($apiRows) !== count($snapshot['rows']))
	{
		$problems[] = sprintf('row count API %d, snapshot %d', count($apiRows), count($snapshot['rows']));
	}
	else
	{
		foreach ($apiRows as $i => $apiRow)
		{
			unset($apiRow['userfields']);
			$row = $snapshot['rows'][$i];
			if (array_keys($apiRow) !== array_keys($row))
			{
				$problems[] = "row $i: columns differ: API " . implode(',', array_keys($apiRow)) . ' / snapshot ' . implode(',', array_keys($row));
				break;
			}
			foreach ($row as $column => $value)
			{
				if (!valuesEqual($apiRow[$column], $value))
				{
					$problems[] = "row $i, $column: API " . json_encode($apiRow[$column]) . ', snapshot ' . json_encode($value);
				}
			}
		}
	}

	if (count($problems) > 0)
	{
		$failures++;
		fwrite(STDERR, "crosscheck: $entity: " . implode('; ', array_slice($problems, 0, 5)) . (count($problems) > 5 ? ' …' : '') . "\n");
	}
}

fwrite(STDERR, sprintf("crosscheck: %s: %d entities compared, %d mismatching\n", basename($fixtureDir), count($entities), $failures));
exit($failures > 0 ? 1 : 0);
