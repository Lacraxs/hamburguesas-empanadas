<?php /* imita a Meta: apunta lo que recibe y falla si el teléfono es 34699999999 */
$b = file_get_contents('php://input'); $d = json_decode($b, true);
file_put_contents(getenv('REGISTRO'), json_encode(['ruta' => $_SERVER['REQUEST_URI'], 'auth' => $_SERVER['HTTP_AUTHORIZATION'] ?? '', 'd' => $d], JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND);
if (($d['to'] ?? '') === '34699999999') { http_response_code(400); echo '{"error":{"code":131026}}'; } else echo '{"messages":[{"id":"x"}]}';
