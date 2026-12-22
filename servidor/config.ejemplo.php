<?php
/* Copia este archivo como manhu-privado/config.php, FUERA de la carpeta pública de la web, y rellénalo allí.
   Nunca subas el config.php relleno a GitHub. */
return [
  'web' => 'https://tudominio.com',            // dirección exacta de la web, sin barra final
  'token' => '',                               // token permanente de Meta
  'id_numero' => '',                           // "Phone number ID" del número que envía
  'whatsapp_local' => '34600000000',           // número donde quieres recibir los pedidos
  'api' => 'https://graph.facebook.com/v23.0', // comprueba en Meta cuál es la versión actual
  'idioma' => 'es',
  'plantilla_local' => 'pedido_nuevo',         // se le añade _1, _2, _3 o _4 según los platos
  'plantilla_cliente' => 'pedido_confirmado',  // igual: _1, _2, _3 o _4
  'datos' => __DIR__ . '/datos',
  'max_hora' => 60,                            // tope de pedidos por hora entre todos
  'carta' => [                                 // id => [nombre, precio]; igual que en app.js
    'hamburguesa' => ['Menú hamburguesa y patatas', 12],
    'emp-pollo' => ['Empanada de pollo', 4],
    'emp-carne' => ['Empanada de carne', 4],
    'emp-jyq' => ['Empanada de jamón y queso', 4],
  ],
];
