<?php

/*
 * Generates the "large" performance dataset (P8-03) through the legacy REST API, on top of the "demo"
 * fixture. Port of the legacy developer scripts in .devtools/data_generation_scripts/ (which run inside
 * DatabaseMigrationService and so cannot be used against a running app unchanged):
 *
 *   9999_big_stock.php      N times: purchase 1 unit of a random product (ids 3-8), best before +180 days,
 *                           purchased |day| days ago, random price; consume 1 unit of the same product;
 *                           move the stock_log timestamps of both transactions |day| days back
 *   9999_lots_recipes.php   N times: copy recipes 1-5
 *
 * Everything goes through the API, so triggers and services run as in production. Randomness comes from a
 * seeded mt_rand(), so two runs give the same data. The stock_log timestamp shift needs SQL: this script
 * writes it to <shift-file> (one UPDATE per transaction), build.sh applies it after the runner stopped.
 *
 * Usage: php generate.php <base-url> <api-key> <now "YYYY-MM-DD HH:MM:SS"> <shift-file> [stock-rounds] [recipe-rounds]
 */

declare(strict_types=1);

if ($argc < 5 || $argc > 7)
{
	fwrite(STDERR, "usage: php generate.php <base-url> <api-key> <now> <shift-file> [stock-rounds] [recipe-rounds]\n");
	exit(2);
}
[, $baseUrl, $apiKey, $nowString, $shiftFile] = $argv;
$stockRounds = (int)($argv[5] ?? 500);
$recipeRounds = (int)($argv[6] ?? 87);

$now = new DateTimeImmutable($nowString);
mt_srand(20260115);

function api(string $method, string $path, $body = null)
{
	global $baseUrl, $apiKey;
	$headers = ["GROCY-API-KEY: $apiKey", 'Accept: application/json', 'Content-Type: application/json'];
	$context = stream_context_create(['http' => [
		'method' => $method,
		'header' => implode("\r\n", $headers),
		'content' => $body === null ? '{}' : json_encode($body, JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION),
		'ignore_errors' => true,
		'timeout' => 60,
	]]);
	$responseBody = file_get_contents($baseUrl . '/api' . $path, false, $context);
	$responseHeaders = http_get_last_response_headers() ?? [];
	$status = isset($responseHeaders[0]) ? (int)explode(' ', $responseHeaders[0])[1] : 0;
	if ($status < 200 || $status >= 300)
	{
		throw new RuntimeException("$method $path -> HTTP $status: " . substr((string)$responseBody, 0, 500));
	}
	return ($responseBody === '' || $responseBody === false) ? null : json_decode($responseBody, true, 512, JSON_THROW_ON_ERROR);
}

$products = [3, 4, 5, 6, 7, 8];
$shift = [];
$days = -1;
for ($i = 1; $i <= $stockRounds; $i++)
{
	$productId = $products[mt_rand(0, count($products) - 1)];
	$price = mt_rand(2 * 100, 25 * 100) / 100 / 4;
	$add = api('POST', "/stock/products/$productId/add", [
		'amount' => 1,
		'best_before_date' => $now->modify('+180 days')->format('Y-m-d'),
		'transaction_type' => 'purchase',
		'purchased_date' => $now->modify("$days days")->format('Y-m-d'),
		'price' => $price,
	]);
	$consume = api('POST', "/stock/products/$productId/consume", ['amount' => 1, 'spoiled' => false, 'transaction_type' => 'consume']);
	foreach ([$add[0]['transaction_id'], $consume[0]['transaction_id']] as $transactionId)
	{
		$shift[] = "UPDATE stock_log SET row_created_timestamp = DATETIME(row_created_timestamp, '$days days') WHERE transaction_id = '$transactionId';";
	}
	$days--;
	if ($i % 100 === 0)
	{
		fwrite(STDERR, "[large] stock rounds: $i/$stockRounds\n");
	}
}
file_put_contents($shiftFile, implode("\n", $shift) . "\n");

for ($i = 1; $i <= $recipeRounds; $i++)
{
	foreach ([1, 2, 3, 4, 5] as $recipeId)
	{
		api('POST', "/recipes/$recipeId/copy");
	}
	if ($i % 20 === 0)
	{
		fwrite(STDERR, "[large] recipe rounds: $i/$recipeRounds\n");
	}
}
fwrite(STDERR, "[large] done\n");
