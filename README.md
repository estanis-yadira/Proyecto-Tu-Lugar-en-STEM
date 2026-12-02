# Tu Lugar en STEM

Plataforma para que más chicas descubran carreras STEM: carreras, historias de referentes, oportunidades (becas, cursos, concursos, eventos y comunidades) y un test vocacional. Incluye un panel de administración para gestionar todo el contenido.

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior (incluye `npm`).

## Cómo ejecutarlo

1. Abre una terminal en la carpeta del proyecto (donde está `package.json`).
2. Instala las dependencias (solo la primera vez):

   ```bash
   npm install
   ```

3. Inicia el servidor:

   ```bash
   npm start
   ```

4. Abre en el navegador:
   - Sitio público: <http://localhost:3000>
   - Panel de administración: <http://localhost:3000/admin/login.html>

Para detener el servidor, presiona `Ctrl + C` en la terminal. Si el puerto 3000 está ocupado, puedes usar otro: `PORT=3001 npm start` (en PowerShell: `$env:PORT=3001; npm start`).

Mientras desarrollas, `npm run dev` reinicia el servidor automáticamente cuando cambias un archivo del servidor.

> Importante: el sitio debe abrirse a través del servidor (`http://localhost:3000`). Si abres los archivos `.html` con doble clic, las tarjetas no cargarán porque la información viene de la API.

## Cuenta de administración

La primera vez que se inicia el servidor se crea una cuenta inicial:

- Correo: `admin@tulugarenstem.org`
- Contraseña: `CambiaEstaClave2026`

Cámbiala (o crea otras cuentas) con:

```bash
npm run crear-admin -- tucorreo@ejemplo.com "TuNuevaClave" "Tu nombre"
```

Las cuentas se guardan en `servidor/usuarios.json` con la contraseña cifrada. También puedes definir la cuenta inicial con las variables de entorno `ADMIN_CORREO` y `ADMIN_CLAVE` antes del primer inicio.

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

### Páginas de detalle

Cada sección usa una sola plantilla que se llena según el ID de la dirección:

- `carrera.html?id=ingenieria-software`
- `historia.html?id=marie-curie`
- `oportunidad.html?id=excel-basico-intermedio`

### Estados del contenido

- **Publicada**: aparece en el sitio con enlace a su página de detalle.
- **Próximamente**: aparece su tarjeta, sin enlace.
- **Borrador**: solo lo ve el equipo en el panel.

## API

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/:coleccion` | Lista de `carreras`, `historias` u `oportunidades` (el público no recibe borradores). |
| `GET` | `/api/:coleccion/:id` | Un registro. |
| `POST` | `/api/:coleccion` | Crea un registro (requiere sesión). |
| `PUT` | `/api/:coleccion/:id` | Actualiza un registro (requiere sesión). |
| `DELETE` | `/api/:coleccion/:id` | Elimina un registro (requiere sesión). |
| `POST` | `/api/imagenes` | Sube una imagen SVG, PNG, JPG o WEBP de hasta 3 MB (requiere sesión). |
| `POST` / `GET` / `DELETE` | `/api/sesion` | Inicia, consulta y cierra la sesión. |

## Publicar en internet

Como ahora el proyecto tiene un servidor Node.js, **GitHub Pages ya no sirve para publicarlo** (solo muestra archivos estáticos, sin la API ni el panel). Usa un servicio que ejecute Node.js, como Render o Railway, con el comando de inicio `npm start`. Si el servicio borra los archivos al reiniciar, configura un disco persistente para la carpeta `data/` e `imagenes/subidas/`.
