// Servidor de Tu Lugar en STEM
// - Sirve el sitio público y el panel de administración (HTML, CSS, JS e imágenes)
// - Expone la API /api que lee y guarda los archivos JSON de la carpeta /data
const express = require("express");
const path = require("path");
const api = require("./servidor/api");
const sesiones = require("./servidor/sesiones");

const app = express();
const RAIZ = __dirname;
const PUERTO = process.env.PORT || 3000;

app.disable("x-powered-by");

// Encabezados básicos de seguridad para todas las respuestas
app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
});

app.use("/api", api);

// Archivos del servidor que nunca deben descargarse desde el navegador
// (los JSON de /data se leen solo a través de la API, que oculta los borradores)
const PRIVADOS = ["/servidor", "/data", "/node_modules", "/server.js", "/package.json", "/package-lock.json", "/readme.md"];
app.use((req, res, next) => {
    const ruta = decodeURIComponent(req.path).toLowerCase();
    if (PRIVADOS.some(p => ruta === p || ruta.startsWith(p + "/")) || ruta.split("/").some(p => p.startsWith("."))) {
        return res.status(404).send("No encontrado");
    }
    next();
});

// Las páginas que antes eran individuales ahora usan las plantillas de detalle
const REDIRECCIONES = {
    "/carrera-software.html": "/carrera.html?id=ingenieria-software",
    "/historia-marie.html": "/historia.html?id=marie-curie",
    "/curso-excel.html": "/oportunidad.html?id=excel-basico-intermedio"
};
app.get(Object.keys(REDIRECCIONES), (req, res) => res.redirect(301, REDIRECCIONES[req.path]));

// Panel: todas las páginas, salvo el inicio de sesión, requieren una sesión activa
app.get(["/admin", "/admin/"], (req, res) => res.redirect("/admin/index.html"));
app.use("/admin", (req, res, next) => {
    if (!req.path.endsWith(".html")) return next();
    const conSesion = Boolean(sesiones.sesionDe(req));
    if (req.path === "/login.html") return conSesion ? res.redirect("/admin/index.html") : next();
    if (!conSesion) return res.redirect(`/admin/login.html?siguiente=${encodeURIComponent(req.originalUrl)}`);
    res.setHeader("Cache-Control", "no-store");
    next();
});

// Las imágenes subidas desde el panel no pueden ejecutar código aunque sean SVG
app.use("/imagenes/subidas", (req, res, next) => {
    res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    next();
});

app.use(express.static(RAIZ, { index: "index.html", dotfiles: "ignore", extensions: ["html"] }));

app.use((req, res) => res.status(404).sendFile(path.join(RAIZ, "404.html")));

const cuentaCreada = sesiones.asegurarCuentaInicial();

app.listen(PUERTO, error => {
    // En Express 5 los errores al abrir el puerto llegan a esta misma función
    if (error) {
        console.error(error.code === "EADDRINUSE"
            ? `\nEl puerto ${PUERTO} ya está en uso. Cierra la otra ventana del servidor o usa otro puerto: PORT=3001 npm start`
            : error);
        process.exit(1);
    }
    console.log(`\nTu Lugar en STEM está funcionando en http://localhost:${PUERTO}`);
    console.log(`Panel de administración: http://localhost:${PUERTO}/admin/login.html`);
    if (cuentaCreada) {
        console.log(`\nSe creó la cuenta inicial de administración (${cuentaCreada}).`);
        console.log("Consulta la contraseña inicial en README.md y cámbiala con: npm run crear-admin");
    }
});
