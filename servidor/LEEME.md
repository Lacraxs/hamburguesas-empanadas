# WhatsApp automático

`pedido.php` recibe el pedido y manda dos mensajes con la API oficial de WhatsApp Business: uno al local y otro al cliente.
**Todavía no está conectado a la web.** Está probado contra una API simulada, no contra Meta.

## Qué hace falta
1. Una cuenta de empresa en Meta (business.facebook.com) con forma de pago. Meta cobra por estos mensajes.
2. Un número para enviar. Tiene que ser distinto del número donde se reciben los pedidos.
3. Las ocho plantillas de abajo aprobadas por Meta: categoría **Utilidad**, idioma **Español**.
4. Un token permanente y el "Phone number ID".
5. Un alojamiento con PHP 8.1 o más. `config.php` va fuera de la carpeta pública.

## Plantillas para el local
Una por cada número de platos distintos, para que cada plato salga en su línea.

### `pedido_nuevo_1`
```
🆕 *PEDIDO · MAN.HU*
📋 Código: {{1}}

🍔 *PEDIDO*
• {{2}}
💰 *TOTAL: {{3}}*

👤 *CLIENTE*
• {{4}} · {{5}}

📍 *DIRECCIÓN*
• Calle: {{6}}
• Piso: {{7}}
• Código postal: {{8}}
• Ciudad: {{9}}
• Indicaciones: {{10}}

💳 *PAGO*
• {{11}} al recibir

📝 *NOTA*
• {{12}}
━━━━━━━━━━━━━━━━━━
```

### `pedido_nuevo_2`
```
🆕 *PEDIDO · MAN.HU*
📋 Código: {{1}}

🍔 *PEDIDO*
• {{2}}
• {{3}}
💰 *TOTAL: {{4}}*

👤 *CLIENTE*
• {{5}} · {{6}}

📍 *DIRECCIÓN*
• Calle: {{7}}
• Piso: {{8}}
• Código postal: {{9}}
• Ciudad: {{10}}
• Indicaciones: {{11}}

💳 *PAGO*
• {{12}} al recibir

📝 *NOTA*
• {{13}}
━━━━━━━━━━━━━━━━━━
```

### `pedido_nuevo_3`
```
🆕 *PEDIDO · MAN.HU*
📋 Código: {{1}}

🍔 *PEDIDO*
• {{2}}
• {{3}}
• {{4}}
💰 *TOTAL: {{5}}*

👤 *CLIENTE*
• {{6}} · {{7}}

📍 *DIRECCIÓN*
• Calle: {{8}}
• Piso: {{9}}
• Código postal: {{10}}
• Ciudad: {{11}}
• Indicaciones: {{12}}

💳 *PAGO*
• {{13}} al recibir

📝 *NOTA*
• {{14}}
━━━━━━━━━━━━━━━━━━
```

### `pedido_nuevo_4`
```
🆕 *PEDIDO · MAN.HU*
📋 Código: {{1}}

🍔 *PEDIDO*
• {{2}}
• {{3}}
• {{4}}
• {{5}}
💰 *TOTAL: {{6}}*

👤 *CLIENTE*
• {{7}} · {{8}}

📍 *DIRECCIÓN*
• Calle: {{9}}
• Piso: {{10}}
• Código postal: {{11}}
• Ciudad: {{12}}
• Indicaciones: {{13}}

💳 *PAGO*
• {{14}} al recibir

📝 *NOTA*
• {{15}}
━━━━━━━━━━━━━━━━━━
```

## Plantillas para el cliente
También una por cada número de platos distintos.

### `pedido_confirmado_1`
```
Hola {{1}}, tu pedido en *Man.hu* ha sido confirmado ✅
📋 Número de pedido: {{2}}

🍔 *TU PEDIDO*
• {{3}}
💰 *TOTAL: {{4}}*

💳 *PAGO*
• {{5}} al recibir

Te lo llevamos a casa. ¡Gracias por tu pedido!
```

### `pedido_confirmado_2`
```
Hola {{1}}, tu pedido en *Man.hu* ha sido confirmado ✅
📋 Número de pedido: {{2}}

🍔 *TU PEDIDO*
• {{3}}
• {{4}}
💰 *TOTAL: {{5}}*

💳 *PAGO*
• {{6}} al recibir

Te lo llevamos a casa. ¡Gracias por tu pedido!
```

### `pedido_confirmado_3`
```
Hola {{1}}, tu pedido en *Man.hu* ha sido confirmado ✅
📋 Número de pedido: {{2}}

🍔 *TU PEDIDO*
• {{3}}
• {{4}}
• {{5}}
💰 *TOTAL: {{6}}*

💳 *PAGO*
• {{7}} al recibir

Te lo llevamos a casa. ¡Gracias por tu pedido!
```

### `pedido_confirmado_4`
```
Hola {{1}}, tu pedido en *Man.hu* ha sido confirmado ✅
📋 Número de pedido: {{2}}

🍔 *TU PEDIDO*
• {{3}}
• {{4}}
• {{5}}
• {{6}}
💰 *TOTAL: {{7}}*

💳 *PAGO*
• {{8}} al recibir

Te lo llevamos a casa. ¡Gracias por tu pedido!
```

Si un pedido lleva más de 4 platos distintos, los que sobran van juntos en la última línea.

## Antes de abrirlo al público
- La web debe avisar de que se usará el teléfono para mandar la confirmación por WhatsApp.
- Conectar el botón de pedir con `pedido.php`. El código del pedido lo da el servidor.
- Los precios de `config.php` tienen que coincidir con los de la web.

## Prueba
`bash servidor/pruebas/prueba.sh`
