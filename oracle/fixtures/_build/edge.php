<?php

/*
 * Builds the "edge" fixture through the legacy REST API (P0-02). Called by build.sh against a fresh,
 * migrated install served by the legacy runner (fake clock at ORACLE_NOW).
 *
 * Everything goes through the public API, so all legacy triggers, services and caches run exactly as in
 * production. Dates are computed relative to <now> (the runner's fake instant), never from the wall clock.
 * Ids are captured from the API responses; nothing assumes an id except the seed rows of a fresh
 * install (location 2 "Fridge", quantity units 2 "Piece" / 3 "Pack", shopping list 1, user 1 "admin").
 *
 * Coverage (see oracle/fixtures/README.md for the full list):
 *   users with permissions, all userfield types on several entities, user entities/objects, quantity units
 *   with default and product-specific conversions incl. chains, parent/child products with cumulated
 *   min. stock, opened/frozen/spoiled/expired/due-soon stock, price history, edited and undone bookings,
 *   several shopping lists, recipes nested 3 levels deep, meal plan, chores of every period and assignment
 *   type, batteries and tasks due/overdue, equipment, files.
 *
 * Usage: php edge.php <base-url> <api-key> <now "YYYY-MM-DD HH:MM:SS"> <demo-resources-dir>
 */

declare(strict_types=1);

if ($argc !== 5)
{
	fwrite(STDERR, "usage: php edge.php <base-url> <api-key> <now> <demo-resources-dir>\n");
	exit(2);
}
[, $baseUrl, $apiKey, $nowString, $resourcesDir] = $argv;

$now = new DateTimeImmutable($nowString);

/** Date relative to the fixture instant, e.g. day('+3 days') */
function day(string $modifier = 'now'): string
{
	global $now;
	return $now->modify($modifier)->format('Y-m-d');
}

/** Date and time relative to the fixture instant */
function at(string $modifier = 'now'): string
{
	global $now;
	return $now->modify($modifier)->format('Y-m-d H:i:s');
}

final class ApiError extends RuntimeException
{
}

/**
 * Calls the API and returns the decoded JSON body (null for empty bodies).
 * Any status other than $expectedStatus aborts the build.
 */
function api(string $method, string $path, $body = null, int $expectedStatus = 0, string $contentType = 'application/json')
{
	global $baseUrl, $apiKey;

	$headers = ["GROCY-API-KEY: $apiKey", 'Accept: application/json'];
	$content = null;
	if ($body !== null)
	{
		$content = $contentType === 'application/json' ? json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION) : $body;
		$headers[] = "Content-Type: $contentType";
	}

	$context = stream_context_create(['http' => [
		'method' => $method,
		'header' => implode("\r\n", $headers),
		'content' => $content ?? '',
		'ignore_errors' => true,
		'timeout' => 60,
	]]);
	$responseBody = file_get_contents($baseUrl . '/api' . $path, false, $context);
	$responseHeaders = http_get_last_response_headers() ?? [];
	$status = isset($responseHeaders[0]) ? (int)explode(' ', $responseHeaders[0])[1] : 0;

	if ($expectedStatus === 0)
	{
		$ok = $status >= 200 && $status < 300;
	}
	else
	{
		$ok = $status === $expectedStatus;
	}
	if (!$ok)
	{
		throw new ApiError("$method $path -> HTTP $status: " . substr((string)$responseBody, 0, 500));
	}

	if ($responseBody === '' || $responseBody === false)
	{
		return null;
	}
	return json_decode($responseBody, true, 512, JSON_THROW_ON_ERROR);
}

/** POST /api/objects/<entity>, returns the new id */
function create(string $entity, array $fields): int
{
	return (int)api('POST', "/objects/$entity", $fields)['created_object_id'];
}

function edit(string $entity, int $id, array $fields): void
{
	api('PUT', "/objects/$entity/$id", $fields);
}

function userfields(string $entity, $objectId, array $values): void
{
	api('PUT', "/userfields/$entity/$objectId", $values);
}

/**
 * Sets a QU conversion. Creating a product makes a trigger insert factor-1 product-specific conversions
 * for its purchase/consume/price units when none resolves, so an existing row is updated instead.
 */
function conversion(int $fromQuId, int $toQuId, float $factor, ?int $productId = null): int
{
	foreach (api('GET', '/objects/quantity_unit_conversions') as $row)
	{
		if ((int)$row['from_qu_id'] === $fromQuId && (int)$row['to_qu_id'] === $toQuId && ($row['product_id'] === null ? null : (int)$row['product_id']) === $productId)
		{
			edit('quantity_unit_conversions', (int)$row['id'], ['factor' => $factor]);
			return (int)$row['id'];
		}
	}
	// product_id is left out for default conversions: the API would store a JSON null as '' (see below)
	$fields = ['from_qu_id' => $fromQuId, 'to_qu_id' => $toQuId, 'factor' => $factor];
	if ($productId !== null)
	{
		$fields['product_id'] = $productId;
	}
	return create('quantity_unit_conversions', $fields);
}

function upload(string $group, string $fileName, string $sourcePath): void
{
	api('PUT', "/files/$group/" . base64_encode($fileName), file_get_contents($sourcePath), 0, 'application/octet-stream');
}

/** POST a stock booking, returns the stock_log rows of the transaction */
function book(int $productId, string $action, array $body): array
{
	return api('POST', "/stock/products/$productId/$action", $body);
}

function purchase(int $productId, float $amount, array $extra = []): array
{
	return book($productId, 'add', ['amount' => $amount] + $extra);
}

function step(string $title): void
{
	fwrite(STDERR, "edge.php: $title\n");
}

try
{
	$fridge = 2; // seed rows of a fresh install
	$piece = 2;
	$pack = 3;
	$defaultShoppingList = 1;
	$admin = 1;

	// ------------------------------------------------------------------ users & permissions
	step('users and permissions');
	foreach ([['alice', 'Alice', 'Anderson'], ['bob', 'Bob', null], ['carol', null, 'Cooper']] as [$username, $first, $last])
	{
		api('POST', '/users', ['username' => $username, 'password' => 'test', 'first_name' => $first, 'last_name' => $last, 'picture_file_name' => null]);
	}
	$users = [];
	foreach (api('GET', '/users') as $user)
	{
		$users[$user['username']] = (int)$user['id'];
	}
	$alice = $users['alice'];
	$bob = $users['bob'];
	$carol = $users['carol'];

	$permissionIds = [];
	foreach (api('GET', '/objects/permission_hierarchy') as $permission)
	{
		$permissionIds[$permission['name']] = (int)$permission['id'];
	}
	// bob: read-mostly user (no admin); carol: stock + shopping list only
	api('PUT', "/users/$bob/permissions", ['permissions' => [$permissionIds['STOCK'], $permissionIds['CHORE_TRACK_EXECUTION'], $permissionIds['TASKS_MARK_COMPLETED']]]);
	api('PUT', "/users/$carol/permissions", ['permissions' => [$permissionIds['STOCK_PURCHASE'], $permissionIds['STOCK_CONSUME'], $permissionIds['SHOPPINGLIST']]]);

	// user settings: a stored value for a setting a view reads (grocy_user_setting('stock_due_soon_days')),
	// plus settings of other users
	api('PUT', '/user/settings/stock_due_soon_days', ['value' => '7']);
	api('PUT', '/user/settings/shopping_list_show_calendar', ['value' => '1']);

	// ------------------------------------------------------------------ master data
	step('locations, shopping locations, product groups');
	$freezer = create('locations', ['name' => 'Freezer', 'description' => 'Chest freezer', 'is_freezer' => 1]);
	$pantry = create('locations', ['name' => 'Pantry']);
	$cellar = create('locations', ['name' => 'Cellar']);
	create('locations', ['name' => 'Old shed', 'description' => 'Not used any more', 'active' => 0]);

	$marketA = create('shopping_locations', ['name' => 'Market A', 'description' => 'Around the corner']);
	$marketB = create('shopping_locations', ['name' => 'Market B']);
	$marketOld = create('shopping_locations', ['name' => 'Closed market', 'active' => 0]);

	$dairy = create('product_groups', ['name' => 'Dairy', 'description' => 'Milk products']);
	$meat = create('product_groups', ['name' => 'Meat']);
	$baking = create('product_groups', ['name' => 'Baking']);
	$drinks = create('product_groups', ['name' => 'Drinks']);
	$retired = create('product_groups', ['name' => 'Retired group', 'active' => 0]);

	step('quantity units and conversions');
	$gram = create('quantity_units', ['name' => 'Gram', 'name_plural' => 'Grams']);
	$kilogram = create('quantity_units', ['name' => 'Kilogram', 'name_plural' => 'Kilograms']);
	$milliliter = create('quantity_units', ['name' => 'Milliliter', 'name_plural' => 'Milliliters']);
	$liter = create('quantity_units', ['name' => 'Liter', 'name_plural' => 'Liters']);
	$bottle = create('quantity_units', ['name' => 'Bottle', 'name_plural' => 'Bottles']);
	$crate = create('quantity_units', ['name' => 'Crate', 'name_plural' => 'Crates', 'description' => 'Beer crate']);
	$slice = create('quantity_units', ['name' => 'Slice', 'name_plural' => 'Slices', 'plural_forms' => "Slice\nSlices"]);
	$tablespoon = create('quantity_units', ['name' => 'Tablespoon', 'name_plural' => 'Tablespoons']);
	$cup = create('quantity_units', ['name' => 'Cup', 'name_plural' => 'Cups']);
	$dozen = create('quantity_units', ['name' => 'Dozen', 'name_plural' => 'Dozens']);
	$oldUnit = create('quantity_units', ['name' => 'Old unit', 'name_plural' => 'Old units', 'active' => 0]);

	// default (product-independent) conversions, incl. a chain: Kilogram -> Gram -> Tablespoon
	conversion($kilogram, $gram, 1000);
	conversion($liter, $milliliter, 1000);
	conversion($tablespoon, $gram, 12.5);
	conversion($cup, $milliliter, 236.588);
	conversion($dozen, $piece, 12);
	// Legacy quirk kept on purpose: the API runs every value through HTMLPurifier, which turns a JSON null
	// into ''. This conversion is therefore stored with product_id '' (not NULL): SQL treats it as neither
	// a default nor a product-specific conversion (the API returns null for it).
	create('quantity_unit_conversions', ['from_qu_id' => $cup, 'to_qu_id' => $tablespoon, 'factor' => 16, 'product_id' => null]);

	// ------------------------------------------------------------------ products
	step('products');
	$milk = create('products', [
		'name' => 'Milk', 'description' => '<p>Fresh <b>whole</b> milk</p>', 'product_group_id' => $dairy, 'location_id' => $fridge,
		'shopping_location_id' => $marketA, 'qu_id_purchase' => $liter, 'qu_id_stock' => $milliliter, 'qu_id_consume' => $milliliter,
		'qu_id_price' => $liter, 'min_stock_amount' => 2000, 'default_best_before_days' => 10, 'default_best_before_days_after_open' => 3,
		'default_best_before_days_after_freezing' => 60, 'default_best_before_days_after_thawing' => 2, 'calories' => 64,
		'quick_consume_amount' => 250, 'quick_open_amount' => 1000,
	]);

	// parent with cumulated min. stock of its children, no own stock
	$cheese = create('products', [
		'name' => 'Cheese', 'product_group_id' => $dairy, 'location_id' => $fridge, 'qu_id_purchase' => $gram, 'qu_id_stock' => $gram,
		'min_stock_amount' => 500, 'cumulate_min_stock_amount_of_sub_products' => 1, 'no_own_stock' => 1,
	]);
	$gouda = create('products', [
		'name' => 'Gouda', 'product_group_id' => $dairy, 'location_id' => $fridge, 'qu_id_purchase' => $gram, 'qu_id_stock' => $gram,
		'parent_product_id' => $cheese, 'min_stock_amount' => 200, 'default_best_before_days' => 30, 'default_best_before_days_after_open' => 14,
	]);
	$cheddar = create('products', [
		'name' => 'Cheddar', 'product_group_id' => $dairy, 'location_id' => $fridge, 'qu_id_purchase' => $gram, 'qu_id_stock' => $gram,
		'parent_product_id' => $cheese, 'min_stock_amount' => 300, 'default_best_before_days' => 45,
	]);
	// parent without cumulation, with own stock
	$pasta = create('products', [
		'name' => 'Pasta', 'product_group_id' => $baking, 'location_id' => $pantry, 'qu_id_purchase' => $pack, 'qu_id_stock' => $pack,
		'min_stock_amount' => 1,
	]);
	$spaghetti = create('products', [
		'name' => 'Spaghetti', 'product_group_id' => $baking, 'location_id' => $pantry, 'qu_id_purchase' => $pack, 'qu_id_stock' => $pack,
		'parent_product_id' => $pasta, 'min_stock_amount' => 2, 'default_best_before_days' => -1,
	]);
	$penne = create('products', [
		'name' => 'Penne', 'product_group_id' => $baking, 'location_id' => $pantry, 'qu_id_purchase' => $pack, 'qu_id_stock' => $pack,
		'parent_product_id' => $pasta, 'min_stock_amount' => 0,
	]);
	// purchase in Kilogram, stock in Gram (default conversion), consume in Tablespoon (chain)
	$flour = create('products', [
		'name' => 'Flour', 'product_group_id' => $baking, 'location_id' => $pantry, 'qu_id_purchase' => $kilogram, 'qu_id_stock' => $gram,
		'qu_id_consume' => $tablespoon, 'qu_id_price' => $kilogram, 'min_stock_amount' => 1000, 'default_best_before_days' => 180,
		'default_purchase_price_type' => 2,
	]);
	// tare weight handling
	$sugar = create('products', [
		'name' => 'Sugar jar', 'product_group_id' => $baking, 'location_id' => $pantry, 'qu_id_purchase' => $gram, 'qu_id_stock' => $gram,
		'enable_tare_weight_handling' => 1, 'tare_weight' => 350, 'default_best_before_days' => -1,
	]);
	// product-specific conversions incl. a chain Crate -> Bottle -> Milliliter
	$beer = create('products', [
		'name' => 'Beer', 'product_group_id' => $drinks, 'location_id' => $cellar, 'default_consume_location_id' => $fridge,
		'move_on_open' => 1, 'qu_id_purchase' => $crate, 'qu_id_stock' => $bottle, 'qu_id_consume' => $bottle, 'qu_id_price' => $crate,
		'min_stock_amount' => 6, 'default_best_before_days' => 365, 'treat_opened_as_out_of_stock' => 0,
	]);
	conversion($crate, $bottle, 20, $beer);
	conversion($bottle, $milliliter, 500, $beer);
	conversion($pack, $bottle, 6, $beer);
	// freezable
	$groundMeat = create('products', [
		'name' => 'Ground meat', 'product_group_id' => $meat, 'location_id' => $fridge, 'qu_id_purchase' => $gram, 'qu_id_stock' => $gram,
		'default_best_before_days' => 2, 'default_best_before_days_after_freezing' => 90, 'default_best_before_days_after_thawing' => 1,
		'default_stock_label_type' => 1,
	]);
	$bread = create('products', [
		'name' => 'Bread', 'product_group_id' => $baking, 'location_id' => $pantry, 'qu_id_purchase' => $piece, 'qu_id_stock' => $slice,
		'should_not_be_frozen' => 1, 'default_best_before_days' => 4, 'quick_consume_amount' => 2,
	]);
	conversion($piece, $slice, 20, $bread);
	// due type 2 = expiration date (expired instead of overdue)
	$eggs = create('products', [
		'name' => 'Eggs', 'product_group_id' => $dairy, 'location_id' => $fridge, 'qu_id_purchase' => $dozen, 'qu_id_stock' => $piece,
		'due_type' => 2, 'min_stock_amount' => 6, 'default_best_before_days' => 21, 'disable_open' => 1,
	]);
	$yogurt = create('products', [
		'name' => 'Yogurt', 'product_group_id' => $dairy, 'location_id' => $fridge, 'qu_id_purchase' => $piece, 'qu_id_stock' => $piece,
		'due_type' => 2, 'default_best_before_days' => 14, 'default_best_before_days_after_open' => 2, 'auto_reprint_stock_label' => 1,
	]);
	$tomatoes = create('products', [
		'name' => 'Tomatoes', 'location_id' => $fridge, 'qu_id_purchase' => $piece, 'qu_id_stock' => $piece, 'min_stock_amount' => 4,
		'default_best_before_days' => 7, 'hide_on_stock_overview' => 0, 'not_check_stock_fulfillment_for_recipes' => 0,
	]);
	$salt = create('products', [
		'name' => 'Salt', 'location_id' => $pantry, 'qu_id_purchase' => $gram, 'qu_id_stock' => $gram, 'default_best_before_days' => -1,
		'not_check_stock_fulfillment_for_recipes' => 1, 'hide_on_stock_overview' => 1,
	]);
	$water = create('products', [
		'name' => 'Sparkling water', 'product_group_id' => $drinks, 'location_id' => $cellar, 'qu_id_purchase' => $pack, 'qu_id_stock' => $bottle,
		'min_stock_amount' => 12, 'default_purchase_price_type' => 3,
	]);
	conversion($pack, $bottle, 6, $water);
	$pizzaDough = create('products', [
		'name' => 'Pizza dough', 'product_group_id' => $baking, 'location_id' => $freezer, 'qu_id_purchase' => $piece, 'qu_id_stock' => $piece,
		'default_best_before_days' => 3, 'default_best_before_days_after_freezing' => 60,
	]);
	$retiredProduct = create('products', [
		'name' => 'Discontinued snack', 'product_group_id' => $retired, 'location_id' => $pantry, 'shopping_location_id' => $marketOld,
		'qu_id_purchase' => $oldUnit, 'qu_id_stock' => $oldUnit, 'active' => 0,
	]);
	$neverStocked = create('products', [
		'name' => 'Saffron', 'location_id' => $pantry, 'qu_id_purchase' => $gram, 'qu_id_stock' => $gram, 'min_stock_amount' => 1,
	]);

	step('barcodes and pictures');
	create('product_barcodes', ['product_id' => $milk, 'barcode' => '4000000000017', 'qu_id' => $liter, 'amount' => 1, 'shopping_location_id' => $marketA, 'last_price' => 1.19, 'note' => 'Single carton']);
	create('product_barcodes', ['product_id' => $milk, 'barcode' => '4000000000024', 'qu_id' => $pack, 'note' => 'Pack without amount']);
	create('product_barcodes', ['product_id' => $beer, 'barcode' => '4000000000031', 'qu_id' => $crate, 'amount' => 1]);
	create('product_barcodes', ['product_id' => $beer, 'barcode' => '4000000000048', 'qu_id' => $bottle, 'amount' => 1]);
	create('product_barcodes', ['product_id' => $flour, 'barcode' => 'FLOUR-1KG']);
	upload('productpictures', 'tomatoes.jpg', "$resourcesDir/productpictures/tomato.jpg");
	edit('products', $tomatoes, ['picture_file_name' => 'tomatoes.jpg']);

	// ------------------------------------------------------------------ userfields (every type) & user entities
	step('userfields and user entities');
	$userfieldTypes = [
		'checkbox' => 'Organic', 'date' => 'Opened on', 'datetime' => 'Last checked', 'number-integral' => 'Shelf', 'number-decimal' => 'Rating',
		'number-currency' => 'Deposit', 'file' => 'Data sheet', 'image' => 'Photo', 'link' => 'Website', 'link-with-title' => 'Recipe link',
		'preset-checklist' => 'Allergens', 'preset-list' => 'Origin', 'text-single-line' => 'Brand', 'text-multi-line' => 'Notes',
	];
	$i = 0;
	foreach ($userfieldTypes as $type => $caption)
	{
		$fields = [
			'entity' => 'products', 'name' => 'uf_' . str_replace('-', '_', $type), 'caption' => $caption, 'type' => $type,
			'show_as_column_in_tables' => $i % 2, 'sort_number' => $i, 'input_required' => $type === 'text-single-line' ? 1 : 0,
		];
		if ($type === 'preset-checklist')
		{
			$fields['config'] = "Gluten\nLactose\nNuts";
		}
		if ($type === 'preset-list')
		{
			$fields['config'] = "Local\nEU\nOverseas";
		}
		if ($type === 'number-integral')
		{
			$fields['default_value'] = '1';
		}
		create('userfields', $fields);
		$i++;
	}
	create('userfields', ['entity' => 'chores', 'name' => 'room', 'caption' => 'Room', 'type' => 'preset-list', 'config' => "Kitchen\nBathroom\nGarden"]);
	create('userfields', ['entity' => 'chores', 'name' => 'effort', 'caption' => 'Effort', 'type' => 'number-integral']);
	create('userfields', ['entity' => 'batteries', 'name' => 'battery_type', 'caption' => 'Type', 'type' => 'text-single-line']);
	create('userfields', ['entity' => 'locations', 'name' => 'temperature', 'caption' => 'Temperature', 'type' => 'number-decimal', 'show_as_column_in_tables' => 1]);
	create('userfields', ['entity' => 'stock', 'name' => 'lot', 'caption' => 'Lot number', 'type' => 'text-single-line']);
	create('userfields', ['entity' => 'recipes', 'name' => 'cuisine', 'caption' => 'Cuisine', 'type' => 'preset-list', 'config' => "Italian\nGerman"]);
	create('userfields', ['entity' => 'users', 'name' => 'nickname', 'caption' => 'Nickname', 'type' => 'text-single-line']);

	upload('userfiles', 'milk-datasheet.pdf', "$resourcesDir/equipmentmanuals/loremipsum.pdf");
	upload('userpictures', 'milk-photo.jpg', "$resourcesDir/productpictures/cucumber.jpg");
	userfields('products', $milk, [
		'uf_checkbox' => '1', 'uf_date' => day('-3 days'), 'uf_datetime' => at('-2 hours'), 'uf_number_integral' => '3',
		'uf_number_decimal' => '4.5', 'uf_number_currency' => '0.25', 'uf_file' => base64_encode('milk-datasheet.pdf'),
		'uf_image' => base64_encode('milk-photo.jpg'), 'uf_link' => 'https://example.com/milk',
		'uf_link_with_title' => json_encode(['title' => 'Milk recipes', 'link' => 'https://example.com/recipes']),
		'uf_preset_checklist' => "Lactose", 'uf_preset_list' => 'Local', 'uf_text_single_line' => 'Happy Cow', 'uf_text_multi_line' => "Line one\nLine two",
	]);
	userfields('products', $gouda, ['uf_checkbox' => '0', 'uf_preset_checklist' => "Gluten,Lactose", 'uf_text_single_line' => 'Dutch & Co', 'uf_number_decimal' => '3.75']);
	userfields('products', $beer, ['uf_number_currency' => '3.10', 'uf_text_single_line' => '']);
	userfields('locations', $fridge, ['temperature' => '4.5']);
	userfields('locations', $freezer, ['temperature' => '-18']);
	userfields('users', $alice, ['nickname' => 'Ali']);

	$library = create('userentities', ['name' => 'books', 'caption' => 'Books', 'description' => 'Home library', 'show_in_sidebar_menu' => 1, 'icon_css_class' => 'fa-solid fa-book']);
	create('userentities', ['name' => 'plants', 'caption' => 'Plants', 'show_in_sidebar_menu' => 0]);
	create('userfields', ['entity' => 'userentity-books', 'name' => 'title', 'caption' => 'Title', 'type' => 'text-single-line', 'show_as_column_in_tables' => 1]);
	create('userfields', ['entity' => 'userentity-books', 'name' => 'read', 'caption' => 'Read', 'type' => 'checkbox', 'show_as_column_in_tables' => 1]);
	$book1 = create('userobjects', ['userentity_id' => $library]);
	$book2 = create('userobjects', ['userentity_id' => $library]);
	userfields('userentity-books', $book1, ['title' => 'Cooking basics', 'read' => '1']);
	userfields('userentity-books', $book2, ['title' => 'Fermentation']);

	// ------------------------------------------------------------------ stock
	step('stock: purchases and price history');
	// Milk: three purchases with different prices and shopping locations (price history), one due soon
	purchase($milk, 1000, ['best_before_date' => day('+10 days'), 'purchased_date' => day('-30 days'), 'price' => 0.99, 'shopping_location_id' => $marketA, 'location_id' => $fridge]);
	purchase($milk, 2000, ['best_before_date' => day('+2 days'), 'purchased_date' => day('-8 days'), 'price' => 1.09, 'shopping_location_id' => $marketB]);
	purchase($milk, 1000, ['best_before_date' => day('+12 days'), 'purchased_date' => day('-2 days'), 'price' => 1.19, 'shopping_location_id' => $marketA, 'note' => 'Organic batch']);
	// Gouda/Cheddar (children of Cheese): Cheese stays below its cumulated min. stock
	purchase($gouda, 150, ['best_before_date' => day('+20 days'), 'price' => 0.012, 'shopping_location_id' => $marketA]);
	purchase($cheddar, 250, ['best_before_date' => day('-1 day'), 'purchased_date' => day('-40 days'), 'price' => 0.015]);
	// Pasta parent with own stock and a never-overdue child
	purchase($pasta, 1, ['best_before_date' => day('+300 days'), 'price' => 1.5]);
	purchase($spaghetti, 3, ['best_before_date' => '2999-12-31', 'price' => 0.89, 'shopping_location_id' => $marketB]);
	// Flour: purchased amount is in stock units (grams); price per stock unit
	purchase($flour, 2500, ['best_before_date' => day('+180 days'), 'purchased_date' => day('-60 days'), 'price' => 0.0011]);
	purchase($flour, 1000, ['best_before_date' => day('+200 days'), 'purchased_date' => day('-5 days'), 'price' => 0.0013, 'location_id' => $fridge]);
	// Sugar jar with tare weight: the amount posted is the gross weight
	purchase($sugar, 1350, ['best_before_date' => '2999-12-31', 'price' => 2.5]);
	// Beer: stock in a non-default location, two purchases
	purchase($beer, 20, ['best_before_date' => day('+200 days'), 'purchased_date' => day('-20 days'), 'price' => 0.75, 'location_id' => $cellar]);
	purchase($beer, 6, ['best_before_date' => day('+5 days'), 'price' => 0.85, 'location_id' => $fridge]);
	// Ground meat: will be frozen and partly thawed
	$meatBooking = purchase($groundMeat, 1000, ['best_before_date' => day('+2 days'), 'price' => 0.009, 'shopping_location_id' => $marketB]);
	// Bread: due soon (slices)
	purchase($bread, 20, ['best_before_date' => day('+1 day'), 'price' => 0.15]);
	// Eggs: one expired entry (due_type 2) and one fresh
	purchase($eggs, 6, ['best_before_date' => day('-3 days'), 'purchased_date' => day('-25 days'), 'price' => 0.3]);
	purchase($eggs, 10, ['best_before_date' => day('+18 days'), 'price' => 0.32]);
	// Yogurt: expires today
	purchase($yogurt, 4, ['best_before_date' => day(), 'price' => 0.6]);
	// Tomatoes: below min. stock, without price
	purchase($tomatoes, 2, ['best_before_date' => day('+6 days')]);
	purchase($salt, 500, ['best_before_date' => '2999-12-31', 'price' => 0.002]);
	purchase($water, 6, ['best_before_date' => day('+100 days'), 'price' => 0.4, 'location_id' => $cellar]);
	purchase($pizzaDough, 2, ['best_before_date' => day('+60 days'), 'price' => 1.2, 'location_id' => $freezer]);

	step('stock: open, freeze, thaw, consume, spoil, inventory, edit, undo');
	// open
	book($milk, 'open', ['amount' => 1000]);
	book($gouda, 'open', ['amount' => 50]);
	book($beer, 'open', ['amount' => 1]); // move_on_open: moves to the default consume location
	// freeze (transfer to a freezer location) and thaw part of it again
	book($groundMeat, 'transfer', ['amount' => 1000, 'location_id_from' => $fridge, 'location_id_to' => $freezer]);
	book($groundMeat, 'transfer', ['amount' => 250, 'location_id_from' => $freezer, 'location_id_to' => $fridge]);
	// consume: normal, spoiled, from a specific location, exact amount
	book($milk, 'consume', ['amount' => 250, 'spoiled' => false]);
	book($yogurt, 'consume', ['amount' => 1, 'spoiled' => true]);
	book($eggs, 'consume', ['amount' => 2, 'spoiled' => false, 'location_id' => $fridge]);
	book($beer, 'consume', ['amount' => 2, 'spoiled' => false, 'location_id' => $cellar]);
	book($sugar, 'consume', ['amount' => 1250, 'spoiled' => false]); // gross weight after consumption (tare weight handling)
	// inventory: correct the bread amount (inventory-correction booking)
	book($bread, 'inventory', ['new_amount' => 14, 'best_before_date' => day('+1 day')]);
	book($tomatoes, 'inventory', ['new_amount' => 3, 'best_before_date' => day('+5 days'), 'price' => 0.45]);
	// edit a stock entry (stock-edit-old / stock-edit-new log rows)
	$flourEntries = api('GET', "/stock/products/$flour/entries");
	$flourEntry = $flourEntries[0];
	api('PUT', "/stock/entry/{$flourEntry['id']}", [
		'amount' => 2400, 'best_before_date' => day('+170 days'), 'location_id' => $pantry, 'shopping_location_id' => $marketA,
		'price' => 0.0012, 'open' => false, 'purchased_date' => $flourEntry['purchased_date'], 'note' => 'Re-weighed',
	]);
	// a stock entry with a userfield value (excluded from stock_splits)
	$milkEntries = api('GET', "/stock/products/$milk/entries");
	userfields('stock', $milkEntries[0]['stock_id'], ['lot' => 'L-2026-001']);
	// two identical purchases (stock_splits candidates)
	purchase($penne, 1, ['best_before_date' => day('+400 days'), 'price' => 0.99]);
	purchase($penne, 1, ['best_before_date' => day('+400 days'), 'price' => 0.99]);
	// transfer away and back: two rows with identical attributes (legacy compacts only after purchase/edit),
	// so stock_splits lists them
	book($penne, 'transfer', ['amount' => 1, 'location_id_from' => $pantry, 'location_id_to' => $fridge]);
	book($penne, 'transfer', ['amount' => 1, 'location_id_from' => $fridge, 'location_id_to' => $pantry]);
	// undone bookings: a whole transaction and a single booking
	$undoTransaction = purchase($tomatoes, 5, ['best_before_date' => day('+7 days'), 'price' => 0.5]);
	api('POST', '/stock/transactions/' . $undoTransaction[0]['transaction_id'] . '/undo');
	$undoBooking = book($eggs, 'consume', ['amount' => 1, 'spoiled' => false]);
	api('POST', '/stock/bookings/' . $undoBooking[0]['id'] . '/undo');
	// a self production booking via transaction type
	purchase($pizzaDough, 1, ['best_before_date' => day('+3 days'), 'transaction_type' => 'self-production', 'location_id' => $fridge]);

	// ------------------------------------------------------------------ shopping lists
	step('shopping lists');
	$weekendList = create('shopping_lists', ['name' => 'Weekend party', 'description' => 'Drinks and snacks']);
	$hardwareList = create('shopping_lists', ['name' => 'Hardware store']);
	api('POST', '/stock/shoppinglist/add-missing-products', ['list_id' => $defaultShoppingList]);
	api('POST', '/stock/shoppinglist/add-product', ['product_id' => $milk, 'list_id' => $defaultShoppingList, 'product_amount' => 2, 'note' => 'Low fat']);
	create('shopping_list', ['shopping_list_id' => $defaultShoppingList, 'product_id' => $flour, 'amount' => 2, 'qu_id' => $kilogram]);
	create('shopping_list', ['shopping_list_id' => $defaultShoppingList, 'note' => 'Birthday candles', 'amount' => 1]);
	create('shopping_list', ['shopping_list_id' => $defaultShoppingList, 'product_id' => $bread, 'amount' => 1, 'qu_id' => $piece, 'done' => 1]);
	create('shopping_list', ['shopping_list_id' => $weekendList, 'product_id' => $beer, 'amount' => 2, 'qu_id' => $crate, 'note' => 'Cold ones']);
	create('shopping_list', ['shopping_list_id' => $weekendList, 'product_id' => $water, 'amount' => 12, 'qu_id' => $bottle]);
	create('shopping_list', ['shopping_list_id' => $hardwareList, 'note' => 'AA batteries', 'amount' => 8]);

	// ------------------------------------------------------------------ recipes
	step('recipes (3 levels of nesting) and meal plan');
	$tomatoBase = create('recipes', ['name' => 'Tomato base', 'description' => 'Level 3', 'base_servings' => 2, 'desired_servings' => 2]);
	create('recipes_pos', ['recipe_id' => $tomatoBase, 'product_id' => $tomatoes, 'amount' => 4, 'qu_id' => $piece, 'ingredient_group' => 'Sauce']);
	create('recipes_pos', ['recipe_id' => $tomatoBase, 'product_id' => $salt, 'amount' => 5, 'qu_id' => $gram, 'note' => 'To taste', 'variable_amount' => 'a pinch']);
	$bolognese = create('recipes', ['name' => 'Bolognese sauce', 'description' => 'Level 2', 'base_servings' => 4, 'desired_servings' => 4]);
	create('recipes_pos', ['recipe_id' => $bolognese, 'product_id' => $groundMeat, 'amount' => 500, 'qu_id' => $gram]);
	create('recipes_pos', ['recipe_id' => $bolognese, 'product_id' => $milk, 'amount' => 0.1, 'qu_id' => $liter, 'price_factor' => 0.5]);
	create('recipes_nestings', ['recipe_id' => $bolognese, 'includes_recipe_id' => $tomatoBase, 'servings' => 2]);
	$lasagne = create('recipes', ['name' => 'Lasagne', 'description' => '<p>Level 1</p>', 'base_servings' => 4, 'desired_servings' => 6, 'product_id' => $pizzaDough]);
	create('recipes_pos', ['recipe_id' => $lasagne, 'product_id' => $pasta, 'amount' => 1, 'qu_id' => $pack, 'only_check_single_unit_in_stock' => 1]);
	create('recipes_pos', ['recipe_id' => $lasagne, 'product_id' => $cheese, 'amount' => 250, 'qu_id' => $gram, 'ingredient_group' => 'Topping']);
	create('recipes_pos', ['recipe_id' => $lasagne, 'product_id' => $flour, 'amount' => 2.5, 'qu_id' => $tablespoon, 'round_up' => 1, 'ingredient_group' => 'Bechamel']);
	create('recipes_pos', ['recipe_id' => $lasagne, 'product_id' => $milk, 'amount' => 0.5, 'qu_id' => $liter, 'ingredient_group' => 'Bechamel']);
	create('recipes_pos', ['recipe_id' => $lasagne, 'product_id' => $neverStocked, 'amount' => 1, 'qu_id' => $gram, 'not_check_stock_fulfillment' => 1]);
	create('recipes_nestings', ['recipe_id' => $lasagne, 'includes_recipe_id' => $bolognese, 'servings' => 4]);
	$pizza = create('recipes', ['name' => 'Pizza', 'base_servings' => 2, 'desired_servings' => 1, 'not_check_shoppinglist' => 1]);
	create('recipes_pos', ['recipe_id' => $pizza, 'product_id' => $pizzaDough, 'amount' => 1, 'qu_id' => $piece]);
	create('recipes_pos', ['recipe_id' => $pizza, 'product_id' => $cheddar, 'amount' => 100, 'qu_id' => $gram]);
	create('recipes_pos', ['recipe_id' => $pizza, 'product_id' => $beer, 'amount' => 1, 'qu_id' => $bottle, 'note' => 'For the cook']);
	create('recipes_nestings', ['recipe_id' => $pizza, 'includes_recipe_id' => $tomatoBase, 'servings' => 1]);
	$eggsOnToast = create('recipes', ['name' => 'Eggs on toast', 'base_servings' => 1, 'desired_servings' => 1]);
	create('recipes_pos', ['recipe_id' => $eggsOnToast, 'product_id' => $eggs, 'amount' => 2, 'qu_id' => $piece]);
	create('recipes_pos', ['recipe_id' => $eggsOnToast, 'product_id' => $bread, 'amount' => 2, 'qu_id' => $slice]);
	userfields('recipes', $lasagne, ['cuisine' => 'Italian']);
	upload('recipepictures', 'lasagne.jpg', "$resourcesDir/recipepictures/spaghetti.jpg");
	edit('recipes', $lasagne, ['picture_file_name' => 'lasagne.jpg']);
	// consume a recipe (stock_log rows with recipe_id)
	api('POST', "/recipes/$eggsOnToast/consume");
	api('POST', "/recipes/$pizza/add-not-fulfilled-products-to-shoppinglist", ['excludedProductIds' => [$beer]]);

	$breakfast = create('meal_plan_sections', ['name' => 'Breakfast', 'sort_number' => 1, 'time_info' => '08:00']);
	$dinner = create('meal_plan_sections', ['name' => 'Dinner', 'sort_number' => 3, 'time_info' => '19:00']);
	create('meal_plan', ['day' => day('-1 day'), 'type' => 'recipe', 'recipe_id' => $pizza, 'recipe_servings' => 2, 'section_id' => $dinner, 'done' => 1]);
	create('meal_plan', ['day' => day(), 'type' => 'recipe', 'recipe_id' => $eggsOnToast, 'recipe_servings' => 1, 'section_id' => $breakfast]);
	create('meal_plan', ['day' => day(), 'type' => 'recipe', 'recipe_id' => $lasagne, 'recipe_servings' => 3, 'section_id' => $dinner]);
	create('meal_plan', ['day' => day('+1 day'), 'type' => 'product', 'product_id' => $yogurt, 'product_amount' => 2, 'product_qu_id' => $piece, 'section_id' => $breakfast]);
	create('meal_plan', ['day' => day('+1 day'), 'type' => 'note', 'note' => 'Eat out', 'section_id' => $dinner]);
	create('meal_plan', ['day' => day('+8 days'), 'type' => 'recipe', 'recipe_id' => $lasagne, 'recipe_servings' => 4]);

	// ------------------------------------------------------------------ chores
	step('chores');
	$allUsers = implode(',', [$admin, $alice, $bob, $carol]);
	$chores = [
		'Water plants' => ['period_type' => 'manually', 'assignment_type' => 'no-assignment'],
		'Check smoke alarm' => ['period_type' => 'hourly', 'period_interval' => 12, 'assignment_type' => 'who-least-did-first', 'assignment_config' => $allUsers],
		'Wash dishes' => ['period_type' => 'daily', 'period_interval' => 1, 'assignment_type' => 'in-alphabetical-order', 'assignment_config' => "$alice,$bob,$carol", 'track_date_only' => 1, 'rollover' => 1],
		'Vacuum' => ['period_type' => 'weekly', 'period_interval' => 1, 'period_config' => 'monday,thursday', 'assignment_type' => 'random', 'assignment_config' => $allUsers, 'track_date_only' => 1],
		'Clean windows' => ['period_type' => 'monthly', 'period_interval' => 2, 'period_days' => 15, 'assignment_type' => 'who-least-did-first', 'assignment_config' => "$alice,$bob"],
		'Service boiler' => ['period_type' => 'yearly', 'period_interval' => 1, 'assignment_type' => 'no-assignment', 'start_date' => day('-400 days') . ' 09:00:00'],
		'Descale kettle' => ['period_type' => 'adaptive', 'assignment_type' => 'in-alphabetical-order', 'assignment_config' => $allUsers, 'consume_product_on_execution' => 1, 'product_id' => $salt, 'product_amount' => 20],
		'Old chore' => ['period_type' => 'daily', 'assignment_type' => 'no-assignment', 'active' => 0],
	];
	$choreIds = [];
	foreach ($chores as $name => $fields)
	{
		$choreIds[$name] = create('chores', ['name' => $name, 'description' => "Chore: $name"] + $fields);
	}
	userfields('chores', $choreIds['Vacuum'], ['room' => 'Kitchen', 'effort' => '2']);
	userfields('chores', $choreIds['Clean windows'], ['room' => 'Garden']);
	$track = function (string $name, string $trackedTime, ?int $doneBy = null, bool $skipped = false): int
	{
		global $choreIds;
		$body = ['tracked_time' => $trackedTime, 'skipped' => $skipped];
		if ($doneBy !== null)
		{
			$body['done_by'] = $doneBy;
		}
		return (int)api('POST', '/chores/' . $choreIds[$name] . '/execute', $body)['id'];
	};
	$track('Check smoke alarm', at('-30 hours'), $alice);
	$track('Check smoke alarm', at('-14 hours'), $bob); // next due 2 hours ago -> overdue
	$track('Wash dishes', day('-3 days'), $alice);
	$track('Wash dishes', day('-2 days'), $bob, true); // skipped
	$track('Vacuum', day('-7 days'), $carol);
	$track('Clean windows', at('-70 days'), $alice);
	$track('Service boiler', at('-360 days'), $admin); // due in 5 days
	$track('Descale kettle', at('-40 days'), $alice);
	$track('Descale kettle', at('-25 days'), $bob);
	$undoneExecution = $track('Descale kettle', at('-5 days'), $carol);
	api('POST', "/chores/executions/$undoneExecution/undo");
	$track('Water plants', at('-1 day'), $admin);
	edit('chores', $choreIds['Clean windows'], ['rescheduled_date' => day('+3 days') . ' 10:00:00', 'rescheduled_next_execution_assigned_to_user_id' => $bob]);
	api('POST', '/chores/executions/calculate-next-assignments', []);

	// ------------------------------------------------------------------ batteries
	step('batteries');
	$battery = fn (string $name, int $interval, array $extra = []) => create('batteries', ['name' => $name, 'description' => "Battery: $name", 'used_in' => 'Remote control', 'charge_interval_days' => $interval] + $extra);
	$overdueBattery = $battery('Remote AA', 30);
	$dueSoonBattery = $battery('Smoke detector 9V', 180);
	$okBattery = $battery('Camera pack', 365);
	$noIntervalBattery = $battery('Spare cells', 0);
	$inactiveBattery = $battery('Old phone', 90, ['active' => 0]);
	api('POST', "/batteries/$overdueBattery/charge", ['tracked_time' => at('-45 days')]);
	api('POST', "/batteries/$dueSoonBattery/charge", ['tracked_time' => at('-200 days')]);
	api('POST', "/batteries/$dueSoonBattery/charge", ['tracked_time' => at('-177 days')]);
	api('POST', "/batteries/$okBattery/charge", ['tracked_time' => at('-10 days')]);
	$undoneCharge = api('POST', "/batteries/$okBattery/charge", ['tracked_time' => at('-1 day')]);
	api('POST', '/batteries/charge-cycles/' . $undoneCharge['id'] . '/undo');
	userfields('batteries', $overdueBattery, ['battery_type' => 'NiMH']);

	// ------------------------------------------------------------------ tasks
	step('tasks');
	$household = create('task_categories', ['name' => 'Household']);
	$paperwork = create('task_categories', ['name' => 'Paperwork', 'description' => 'Bills and forms']);
	create('tasks', ['name' => 'Pay rent', 'category_id' => $paperwork, 'due_date' => day('-2 days'), 'assigned_to_user_id' => $admin]);
	create('tasks', ['name' => 'Buy gift', 'description' => 'For the party', 'due_date' => day(), 'assigned_to_user_id' => $alice]);
	create('tasks', ['name' => 'Fix shelf', 'category_id' => $household, 'due_date' => day('+3 days')]);
	create('tasks', ['name' => 'Renew passport', 'category_id' => $paperwork, 'due_date' => day('+60 days'), 'assigned_to_user_id' => $bob]);
	create('tasks', ['name' => 'Someday', 'category_id' => $household]);
	$doneTask = create('tasks', ['name' => 'File taxes', 'category_id' => $paperwork, 'due_date' => day('-10 days')]);
	api('POST', "/tasks/$doneTask/complete", ['done_time' => at('-9 days')]);
	$reopenedTask = create('tasks', ['name' => 'Call plumber', 'category_id' => $household, 'due_date' => day('-1 day')]);
	api('POST', "/tasks/$reopenedTask/complete", ['done_time' => at('-1 day')]);
	api('POST', "/tasks/$reopenedTask/undo");

	// ------------------------------------------------------------------ equipment
	step('equipment');
	upload('equipmentmanuals', 'mixer-manual.pdf', "$resourcesDir/equipmentmanuals/loremipsum.pdf");
	create('equipment', ['name' => 'Stand mixer', 'description' => '<p>Kitchen <i>helper</i></p>', 'instruction_manual_file_name' => 'mixer-manual.pdf']);
	create('equipment', ['name' => 'Vacuum cleaner']);

	step('done');
}
catch (Throwable $ex)
{
	fwrite(STDERR, 'edge.php: ' . get_class($ex) . ': ' . $ex->getMessage() . "\n");
	exit(1);
}
