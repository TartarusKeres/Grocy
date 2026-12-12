<?php
// Port reference for web/src/server/api/sanitize.ts (P1-08). Same config as BaseApiController.
require (getenv('HTMLPURIFIER_VENDOR') ?: __DIR__ . '/vendor') . '/autoload.php';
$c = \HTMLPurifier_Config::createDefault();
$c->set('Cache.DefinitionImpl', null);
$c->set('HTML.Allowed', 'div,b,strong,i,em,u,a[href|title|target],iframe[src|width|height|frameborder],ul,ol,li,p[style],br,span[style],img[style|width|height|alt|src],table[border|width|style],tbody,tr,td,th,blockquote,*[style|class|id],h1,h2,h3,h4,h5,h6');
$c->set('Attr.EnableID', true);
$c->set('HTML.SafeIframe', true);
$c->set('CSS.AllowedProperties', 'font,font-size,font-weight,font-style,font-family,text-decoration,padding-left,color,background-color,text-align,width,height');
$c->set('URI.AllowedSchemes', ['data' => true, 'http' => true, 'https' => true]);
$c->set('URI.SafeIframeRegexp', '%^.*%');
$c->set('CSS.MaxImgLength', null);
$p = new \HTMLPurifier($c);
$in = json_decode(file_get_contents('php://stdin'), true);
$out = [];
foreach ($in as $k => $value) {
  if (!is_bool($value) && !is_array($value)) {
    $value = $p->purify($value);
    $value = str_replace('&amp;', '&', $value);
    $value = str_replace('&gt;', '>', $value);
    $value = str_replace('&lt;', '<', $value);
  }
  $out[$k] = $value;
}
echo json_encode($out, JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
