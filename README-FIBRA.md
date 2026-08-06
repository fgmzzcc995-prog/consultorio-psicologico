# Lumen Fibra — landing premium de fibra óptica

Web pública de una empresa instaladora de fibra óptica, servida por la misma app Flask.
Marca, precios y testimonios son **de demostración**: están pensados para sustituirse.

## Rutas

| Ruta | Qué es |
|------|--------|
| `/` | Landing de fibra óptica |
| `/api/cobertura` | `POST {"direccion": "..."}` → estado de cobertura en JSON |
| `/api/contacto` | `POST` con el formulario → guarda el lead en SQLite |
| `/api/leads` | `GET` → listado de solicitudes (protegido, ver abajo) |
| `/consultorio` | App original del consultorio (intacta) |
| `/api/pacientes` | API original del consultorio |

Arranque local:

```bash
pip install -r requirements.txt
python app.py          # http://127.0.0.1:5000/
```

## Archivos

```
templates/fibra/index.html        Estructura de la landing
static/fibra/css/styles.css       Sistema de diseño completo (tokens al principio)
static/fibra/js/main.js           Interacciones: reveals, contadores, slider, formularios
static/fibra/js/fiber-canvas.js   Fondo del hero: hilos de fibra con pulsos de luz
static/fibra/img/                 Carpeta vacía para las imágenes reales
```

Sin dependencias de frontend, sin build: se edita y se recarga.

## Rellenar las imágenes

Los huecos son `<figure class="ph">` con el tamaño sugerido en `data-ph`:

| Dónde | Tamaño sugerido | Contenido propuesto |
|-------|-----------------|---------------------|
| Hero, bajo el panel | 1200×800 | Router + roseta óptica instalada |
| Sección Instalación | 2400×1000 | Técnico fusionando fibra |
| Testimonios | 200×200 | Retratos de clientes (6) |

Para sustituir uno, cambia el bloque entero por la imagen:

```html
<img src="{{ url_for('static', filename='fibra/img/router.webp') }}"
     alt="Router Wi-Fi 7 junto a la roseta óptica"
     width="1200" height="800" loading="lazy" class="media">
```

Y añade en el CSS, si quieres conservar el marco luminoso:

```css
.media { border-radius: var(--radius); border: 1px solid var(--line); }
```

## Datos que hay que sustituir por reales

- **Testimonios**: `templates/fibra/index.html`, sección `#testimonios`. Hay 6 tarjetas
  de ejemplo y una nota al pie que lo advierte — borra esa nota al poner los reales.
- **Planes y precios**: cada `<article class="plan">` lleva los valores en
  `data-hogar-*` y `data-negocio-*` (nombre, velocidad en Mb, precio, descripción).
  El texto visible se recalcula desde ahí.
- **Teléfono, email y horarios**: buscar `900 123 456` y `hola@lumenfibra.es`.
- **Marca**: buscar `Lumen` (nav, footer, `<title>`).
- **Mapa de cobertura**: `app.py`, diccionario `COBERTURA` y conjunto `CPS_10G`.
  Hoy resuelve por código postal y por prefijo; el resto de direcciones caen en un
  reparto estable de demostración. Cuando exista el inventario real de red, sustituye
  `_clasificar()` por la consulta a esa API — el frontend no necesita cambios.

## Comportamiento del comprobador de cobertura

1. El formulario extrae el código postal de la dirección (regex de 5 dígitos).
2. Llama a `/api/cobertura`. Si el backend no responde, hay un cálculo local de
   respaldo en `main.js` (`localCoverage`) para que la demo nunca se quede en blanco.
3. Pinta uno de tres estados: **disponible**, **próximamente** o **sin cobertura**,
   cada uno con su propio CTA hacia el formulario de contacto.

Códigos postales de prueba: `46001` (10 Gb), `28013` (1 Gb), `46020` (próximamente),
`33001` (sin cobertura).

## Leads

`POST /api/contacto` valida nombre, teléfono y email en servidor y guarda en la tabla
`leads_fibra` de `consultorio.db`, junto con la dirección que se escribió en el
comprobador.

Como esos registros son datos personales, `GET /api/leads` está desactivado salvo que
definas un token:

```bash
export LEADS_TOKEN="algo-largo-y-secreto"
curl -H "X-Leads-Token: algo-largo-y-secreto" http://127.0.0.1:5000/api/leads
```

Sin `LEADS_TOKEN` el endpoint responde 404, así que no expone nada por accidente.

## Accesibilidad y rendimiento

- Todas las animaciones se desactivan con `prefers-reduced-motion: reduce`.
- Sin JavaScript la página se ve completa y con los valores reales (bloque `<noscript>`).
- El canvas del hero se pausa al salir del viewport y con la pestaña en segundo plano.
- Navegación por teclado con `skip-link`, foco visible y menú móvil con `inert`.
