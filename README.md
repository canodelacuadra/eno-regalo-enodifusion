# EnoRegalo · Enodifusion

Asistente web para solicitar un **bono regalo** de las catas de Enodifusion. Sin backend: la solicitud se prepara y se envía por email o WhatsApp.

## Estructura

```
index.html   Estructura del wizard (5 pantallas)
styles.css   Diseño móvil primero y accesible
data.js      Catas, precios y datos de contacto del negocio
app.js       Estado del wizard, validación, borrador y enlaces de envío
```

## Ejecutar en local

Abre `index.html` directamente en el navegador, o sirve la carpeta:

```bash
python -m http.server 8000
```

y visita `http://localhost:8000`.

## Configuración

Todo lo editable está en `data.js`:

- `negocio.email`: correo que recibe las solicitudes. Ahora mismo apunta al de pruebas (`candodelacuadra@gmail.com`); antes de publicar debe ser `enodifusion@gmail.com`.
- `negocio.whatsapp`: número con prefijo de país, sin espacios. Si está vacío, la opción de WhatsApp aparece desactivada.
- `catas`: nombre, precio por persona, mínimo de personas, descripción y lo que incluye cada cata.

## Cómo funciona

1. El usuario elige cata, personas, datos de los agasajados y sus propios datos.
2. El resumen calcula el total **estimado** (precio por persona × personas). El precio final lo confirma el negocio.
3. Al enviar, se abre el cliente de correo o WhatsApp con el mensaje ya redactado.
4. El borrador se guarda en `localStorage` y se ofrece recuperarlo al volver.

La solicitud **no es una compra**: el pago se gestiona fuera de la web (Bizum, transferencia o metálico) y el bono se entrega por email o WhatsApp con un año de vigencia.

## Despliegue

Pensado para Netlify: conecta el repositorio o arrastra la carpeta. No hay paso de build (`netlify.toml` publica la raíz).

## Pendiente

- Número de WhatsApp del negocio.
- Logo e imágenes de las catas (hoy se usan marcadores de color con emoji).
- Cambiar el email de pruebas por el de producción antes de publicar.
- Futuro: pasarela de pago online, emisión del bono con código único y panel de administración.
