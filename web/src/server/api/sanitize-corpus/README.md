# HTMLPurifier corpus (P1-08)

`inputs.json` is a request body; `expected.json` is what legacy `GetParsedAndFilteredRequestBody`
made of it (HTMLPurifier 4.19 with the legacy configuration, then the `&amp;`/`&gt;`/`&lt;`
un-escaping). `purify.php` reproduces that loop.

Regenerate after changing `inputs.json` (needs PHP 8 and Composer):

```sh
(mkdir -p /tmp/hp && cd /tmp/hp && composer require -q ezyang/htmlpurifier:^4.19)
HTMLPURIFIER_VENDOR=/tmp/hp/vendor php purify.php < inputs.json > expected.json
```
