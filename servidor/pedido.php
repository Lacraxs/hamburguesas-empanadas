<?php
/* Man.hu: recibe un pedido de la web y manda dos WhatsApp con la API oficial (WhatsApp Business Cloud API):
   1) al local, con todos los datos del pedido   2) al cliente, con la confirmación.
   Los datos secretos van en config.php, que no se sube a GitHub. */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function fin(int $http, array $d): never { http_response_code($http); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function falla(int $http, string $t): never { fin($http, ['ok' => false, 'error' => $t]); }

/* las plantillas no admiten saltos de línea ni datos vacíos */
function limpia(mixed $t, int $max): string {
  $t = is_scalar($t) ? (string) $t : '';
  $t = preg_replace('/[*_~`\p{C}]/u', ' ', $t) ?? '';
  return mb_substr(trim(preg_replace('/\s+/u', ' ', $t) ?? ''), 0, $max);
}
function movil(string $t): ?string {
  $n = preg_replace('/\D/', '', $t);
  if (str_starts_with($n, '0034')) $n = substr($n, 2);
  if (strlen($n) === 9) $n = '34' . $n;
  return preg_match('/^34[67]\d{8}$/', $n) ? $n : null; /* solo móviles de España */
}
function euros(float $n): string { return number_format($n, 2, ',', '.') . ' €'; }

/* como mucho $max pedidos por hora desde la misma conexión o al mismo teléfono, y $total entre todos */
function dejaPasar(string $carpeta, array $claves): bool {
  if (!is_dir($carpeta) && !mkdir($carpeta, 0700, true)) return false;
  $f = fopen("$carpeta/limites.json", 'c+'); if (!$f || !flock($f, LOCK_EX)) return false;
  $d = json_decode(stream_get_contents($f) ?: '[]', true) ?: []; $ya = time(); $ok = true;
  foreach ($d as $k => $v) { $d[$k] = array_values(array_filter($v, fn($t) => $t > $ya - 3600)); if (!$d[$k]) unset($d[$k]); }
  foreach ($claves as [$k, $max]) if (count($d[hash('sha256', $k)] ?? []) >= $max) $ok = false;
  if ($ok) foreach ($claves as [$k]) $d[hash('sha256', $k)][] = $ya;
  ftruncate($f, 0); rewind($f); fwrite($f, json_encode($d)); fclose($f);
  return $ok;
}

function manda(array $c, string $para, string $plantilla, array $datos): bool {
  $q = curl_init(rtrim($c['api'], '/') . '/' . $c['id_numero'] . '/messages');
  curl_setopt_array($q, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $c['token'], 'Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode(['messaging_product' => 'whatsapp', 'to' => $para, 'type' => 'template', 'template' => [
      'name' => $plantilla, 'language' => ['code' => $c['idioma']],
      'components' => [['type' => 'body', 'parameters' => array_map(fn($t) => ['type' => 'text', 'text' => $t === '' ? '-' : $t], $datos)]],
    ]], JSON_UNESCAPED_UNICODE)]);
  $r = curl_exec($q); $http = curl_getinfo($q, CURLINFO_RESPONSE_CODE);
  if ($r !== false && $http >= 200 && $http < 300) return true;
  $e = json_decode((string) $r, true)['error'] ?? [];
  error_log("WhatsApp $plantilla: HTTP $http, código " . ($e['code'] ?? '-')); /* sin datos del cliente */
  return false;
}

$ruta = getenv('MANHU_CONFIG') ?: dirname(__DIR__, 2) . '/manhu-privado/config.php';
if (!is_file($ruta)) falla(503, 'WhatsApp todavía no está configurado.');
$c = require $ruta;

if ($_SERVER['REQUEST_METHOD'] !== 'POST') falla(405, 'Método no permitido.');
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== $c['web']) falla(403, 'Origen no permitido.');
$b = file_get_contents('php://input', false, null, 0, 20001);
if (strlen($b) > 20000) falla(413, 'Pedido demasiado largo.');
$p = json_decode($b, true); if (!is_array($p)) falla(400, 'Pedido no válido.');

/* los precios salen de aquí, no de lo que diga el navegador */
$total = 0.0; $platos = [];
foreach (is_array($p['items'] ?? null) ? array_slice($p['items'], 0, 30) : [] as $i) {
  $plato = is_array($i) && is_string($i['id'] ?? null) ? ($c['carta'][$i['id']] ?? null) : null; $n = is_array($i) ? ($i['q'] ?? 0) : 0;
  if (!$plato || !is_int($n) || $n < 1 || $n > 50) falla(422, 'Hay un plato que ya no está en la carta.');
  $platos[$i['id']] = ($platos[$i['id']] ?? 0) + $n;
}
$lineas = [];
foreach ($platos as $id => $n) { [$que, $vale] = $c['carta'][$id]; $total += $n * $vale; $lineas[] = "$n × $que — " . euros($n * $vale); }
if (!$lineas) falla(422, 'El pedido está vacío.');
$d = is_array($p['partes'] ?? null) ? $p['partes'] : [];
$nombre = limpia($p['nombre'] ?? '', 60); $calle = limpia($d['calle'] ?? '', 110); $cp = limpia($d['cp'] ?? '', 5); $ciudad = limpia($d['ciudad'] ?? '', 60);
$tel = movil(limpia($p['tel'] ?? '', 20));
$pago = ['efectivo' => 'Efectivo', 'bizum' => 'Bizum', 'transferencia' => 'Transferencia'][is_string($p['pago'] ?? null) ? $p['pago'] : ''] ?? null;
if (!$tel) falla(422, 'Escribe un móvil español de 9 cifras.');
if ($nombre === '' || $calle === '' || $ciudad === '' || !preg_match('/^\d{5}$/', $cp) || !$pago) falla(422, 'Faltan datos del pedido.');
if (!dejaPasar($c['datos'], [['ip ' . ($_SERVER['REMOTE_ADDR'] ?? ''), 5], ["tel $tel", 3], ['todos', $c['max_hora']]])) falla(429, 'Demasiados pedidos seguidos. Prueba más tarde.');

$codigo = 'MH-'; for ($i = 0; $i < 5; $i++) $codigo .= '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[random_int(0, 31)];
$comida = implode(' + ', $lineas); if (mb_strlen($comida) > 600) $comida = mb_substr($comida, 0, 597) . '...';

/* una plantilla por número de platos distintos (pedido_nuevo_1 a pedido_nuevo_4), para que cada uno salga en su línea;
   si hay más de 4, los que sobran van juntos en la última */
$filas = count($lineas) > 4 ? [...array_slice($lineas, 0, 3), implode(' + ', array_slice($lineas, 3))] : $lineas;

/* si el aviso al local no sale, el pedido no se da por recibido y al cliente no se le confirma nada */
if (!manda($c, $c['whatsapp_local'], $c['plantilla_local'] . '_' . count($filas), [$codigo, ...$filas, euros($total), $nombre, '+' . $tel, $calle, limpia($d['piso'] ?? '', 30), $cp, $ciudad, limpia($d['indica'] ?? '', 80), $pago, limpia($p['nota'] ?? '', 200) ?: 'Sin nota']))
  falla(502, 'No se ha podido enviar el pedido. Prueba otra vez.');
$avisado = manda($c, $tel, $c['plantilla_cliente'], [$nombre, $codigo, $comida, euros($total), $pago]);
fin(200, ['ok' => true, 'codigo' => $codigo, 'total' => $total, 'avisado' => $avisado]);
