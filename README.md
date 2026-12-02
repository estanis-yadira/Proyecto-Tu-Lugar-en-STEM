# Tu Lugar en STEM

Plataforma para que más chicas descubran carreras STEM: carreras, historias de referentes, oportunidades (becas, cursos, concursos, eventos y comunidades) y un test vocacional. Incluye un panel de administración para gestionar todo el contenido.

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior (incluye `npm`).

## Cómo ejecutarlo

1. Se debe abrir una terminal en la carpeta del proyecto (donde está `package.json`).
2. Se instalan las dependencias (solo la primera vez):

   ```bash
   npm install
   ```

3. Se inicia el servidor:

   ```bash
   npm start
   ```

4. Se abre en el navegador:
   - Sitio público: <http://localhost:3000>

## Cuenta de administración

La primera vez que se inicia el servidor se crea una cuenta inicial:

- Correo: `admin@tulugarenstem.org`
- Contraseña: ``

## Qué hace cada parte

| Carpeta / archivo | Contenido |
|---|---|
| `server.js` | Servidor Express: sirve las páginas, protege el panel y expone la API. |
| `servidor/` | Lógica del servidor: API (`api.js`), validación de datos (`esquemas.js`), lectura y escritura de JSON (`almacen.js`) y sesiones (`sesiones.js`). |
| `data/` | Información del sitio: `carreras.json`, `historias.json` y `oportunidades.json`. Los cambios del panel se guardan aquí y se conservan al reiniciar. |
| `js/` | JavaScript del sitio público: listados con filtros, plantillas de detalle y test vocacional. |
| `admin/` | Panel de administración (HTML) y su JavaScript en `admin/js/`. |
| `styles/` | Hojas de estilo del sitio y del panel. |
| `imagenes/` | Ilustraciones del sitio. Las imágenes subidas desde el panel se guardan en `imagenes/subidas/`. |

### Estados del contenido

- **Publicada**: aparece en el sitio con enlace a su página de detalle.
- **Próximamente**: aparece su tarjeta, sin enlace.
- **Borrador**: solo lo ve el equipo en el panel.
