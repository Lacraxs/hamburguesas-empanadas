#!/usr/bin/env bash
# Prueba pedido.php contra una API de Meta simulada. No envía nada de verdad.
set -u
aqui=$(cd "$(dirname "$0")" && pwd); tmp=$(mktemp -d); export REGISTRO="$tmp/registro" MANHU_CONFIG="$tmp/config.php"
cat > "$MANHU_CONFIG" <<PHP
<?php \$c = require '$aqui/../config.ejemplo.php';
return ['web' => 'https://manhu.test', 'token' => 'falso', 'id_numero' => '111', 'whatsapp_local' => is_file('$tmp/local') ? '34699999999' : '34600000000', 'api' => 'http://127.0.0.1:5191/v1', 'datos' => '$tmp/datos'] + \$c;
PHP
php -S 127.0.0.1:5191 "$aqui/meta.php" >/dev/null 2>&1 & a=$!
php -S 127.0.0.1:5192 -t "$aqui/.." >/dev/null 2>&1 & b=$!
trap 'kill $a $b' EXIT; sleep 1; mal=0
P='{"items":[{"id":"hamburguesa","q":1,"e":0.01},{"id":"emp-pollo","q":2}],"nombre":"Ana *x*","tel":"600 123 123","partes":{"calle":"Calle Mayor 1","piso":"","cp":"15001","ciudad":"Coruña","indica":"Toca\ndos veces"},"pago":"bizum","nota":"","total":1}'
pide() { curl -s -w ' %{http_code}' -H "Origin: ${2:-https://manhu.test}" -H 'Content-Type: application/json' -d "$1" http://127.0.0.1:5192/pedido.php; }
ve() { if [[ "$2" == *"$3"* ]]; then echo "bien  $1"; else echo "MAL   $1: $2"; mal=1; fi; }
r=$(pide "$P"); ve 'pedido correcto, total del servidor' "$r" '"total":20,"avisado":true} 200'
ve 'dos mensajes' "$(wc -l < "$REGISTRO")" 2
ve 'al local con los platos' "$(sed -n 1p "$REGISTRO")" '"text":"1 × Menú hamburguesa y patatas — 12,00 €"},{"type":"text","text":"2 × Empanada de pollo — 8,00 €"}'
ve 'plantilla de dos platos' "$(sed -n 1p "$REGISTRO")" '"name":"pedido_nuevo_2"'
ve 'sin nota' "$(sed -n 1p "$REGISTRO")" 'Sin nota'
ve 'número de datos = huecos de la plantilla' "$(sed -n 1p "$REGISTRO" | grep -o '"type":"text"' | wc -l)" "$(sed -n '/`pedido_nuevo_2`/,/━━/p' "$aqui/../LEEME.md" | grep -o '{{[0-9]*}}' | wc -l)"
ve 'sin saltos de línea' "$(sed -n 1p "$REGISTRO")" 'Toca dos veces'
ve 'al cliente' "$(sed -n 2p "$REGISTRO")" '"to":"34600123123"'
ve 'al cliente, cada plato en su línea' "$(sed -n 2p "$REGISTRO")" '"text":"1 × Menú hamburguesa y patatas — 12,00 €"},{"type":"text","text":"2 × Empanada de pollo — 8,00 €"}'
ve 'datos del cliente = huecos de su plantilla' "$(sed -n 2p "$REGISTRO" | grep -o '"type":"text"' | wc -l)" "$(sed -n '/`pedido_confirmado_2`/,/Te lo llevamos/p' "$aqui/../LEEME.md" | grep -o '{{[0-9]*}}' | wc -l)"
ve 'otra web' "$(pide "$P" https://otra.test)" 403
ve 'plato inventado' "$(pide "${P/hamburguesa/x}")" 422
ve 'cantidad negativa' "$(pide "${P/\"q\":2/\"q\":-2}")" 422
ve 'teléfono malo' "$(pide "${P/600 123 123/123}")" 422
ve 'no es un pedido' "$(pide 'hola')" 400
ve 'WhatsApp del cliente falla: el pedido vale' "$(pide "${P/600 123 123/699999999}")" '"avisado":false} 200'
n=$(wc -l < "$REGISTRO"); touch "$tmp/local"
ve 'falla el local: no se confirma' "$(pide "${P/600 123 123/600123124}")" 502
ve 'y al cliente no se le escribe' "$(($(wc -l < "$REGISTRO") - n))" 1
rm "$tmp/local"; pide "$P" >/dev/null; pide "$P" >/dev/null
ve 'tope de pedidos' "$(pide "$P")" 429
exit $mal
