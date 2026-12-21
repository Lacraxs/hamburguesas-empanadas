# Web de hamburguesas y empanadas

Web estática: no necesita instalación ni base de datos.

- `index.html`: la página
- `styles.css`: el diseño y las animaciones
- `app.js`: la carta, el pedido y los datos del negocio
- `img/`: las fotos

## Antes de publicar

Abre `app.js` y rellena, al principio del archivo:

- `nombre`, `whatsapp`, `direccion` y `horario`
- el `precio` de cada plato (por ejemplo `8.5`)

El WhatsApp va solo con números y con el prefijo del país. Sin él, los pedidos y las reservas no se envían.

## Publicar

**Hosting (Hostinger u otro):** sube el contenido a `public_html`, con `index.html` en la raíz.

**GitHub Pages:** crea un repositorio, sube estos archivos y, en Settings > Pages, elige la rama `main` y la carpeta `/ (root)`.
