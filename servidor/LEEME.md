# WhatsApp automático

`pedido.php` recibe el pedido y manda dos mensajes con la API oficial de WhatsApp Business: uno al local y otro al cliente.
**Todavía no está conectado a la web.** Está probado contra una API simulada, no contra Meta.

## Qué hace falta
1. Una cuenta de empresa en Meta (business.facebook.com) con forma de pago. Meta cobra por estos mensajes.
2. Un número para enviar. Tiene que ser distinto del número donde se reciben los pedidos.
3. Las dos plantillas de abajo aprobadas por Meta: categoría **Utilidad**, idioma **Español**.
4. Un token permanente y el "Phone number ID".
5. Un alojamiento con PHP 8.1 o más. `config.php` va fuera de la carpeta pública.

## Plantilla `pedido_nuevo` (para el local)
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

## Plantilla `pedido_confirmado` (para el cliente)
```
Hola {{1}}, tu pedido en *Man.hu* ha sido confirmado ✅
📋 Número de pedido: {{2}}

🍔 {{3}}
💰 Total: {{4}}
💳 Pago: {{5}} al recibir

Te lo llevamos a casa. ¡Gracias por tu pedido!
```
Los datos de una plantilla no pueden llevar saltos de línea, así que los platos salen seguidos, separados por "+".

## Antes de abrirlo al público
- La web debe avisar de que se usará el teléfono para mandar la confirmación por WhatsApp.
- Conectar el botón de pedir con `pedido.php`. El código del pedido lo da el servidor.
- Los precios de `config.php` tienen que coincidir con los de la web.

## Prueba
`bash servidor/pruebas/prueba.sh`
