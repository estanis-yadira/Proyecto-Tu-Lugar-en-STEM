// Rutas de la API: sesión, CRUD de las tres colecciones y subida de imágenes.
const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const almacen = require("./almacen");
const sesiones = require("./sesiones");
const { NORMALIZADORES, CAMPO_NOMBRE, ErrorValidacion, crearId } = require("./esquemas");

const router = express.Router();
router.use(express.json({ limit: "6mb" })); // 6 MB permite imágenes de hasta 3 MB en base64
const CARPETA_SUBIDAS = path.join(__dirname, "..", "imagenes", "subidas");

// ---------- Sesión ----------

// Límite simple de intentos fallidos por IP para frenar ataques de fuerza bruta
const intentos = new Map();
const MAX_INTENTOS = 8;
const VENTANA = 15 * 60 * 1000;

router.post("/sesion", (req, res) => {
    const ip = req.ip;
    const registro = intentos.get(ip);
    if (registro && registro.cuenta >= MAX_INTENTOS && Date.now() - registro.desde < VENTANA) {
        return res.status(429).json({ error: "Demasiados intentos. Espera unos minutos y vuelve a probar." });
    }
    const { correo, clave, recordar } = req.body || {};
    const usuaria = sesiones.verificar(correo, clave);
    if (!usuaria) {
        const actual = registro && Date.now() - registro.desde < VENTANA ? registro : { cuenta: 0, desde: Date.now() };
        actual.cuenta++;
        intentos.set(ip, actual);
        return res.status(401).json({ error: "El correo o la contraseña no son correctos." });
    }
    intentos.delete(ip);
    sesiones.iniciar(res, usuaria, recordar === true);
    res.json({ nombre: usuaria.nombre, rol: usuaria.rol, correo: usuaria.correo });
});

router.get("/sesion", sesiones.exigirSesion, (req, res) => {
    const { nombre, rol, correo } = req.sesion;
    res.json({ nombre, rol, correo });
});

router.delete("/sesion", (req, res) => {
    sesiones.cerrar(req, res);
    res.status(204).end();
});

// ---------- Imágenes ----------

const TIPOS_IMAGEN = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" };
const MAX_BYTES = 3 * 1024 * 1024;

router.post("/imagenes", sesiones.exigirSesion, async (req, res, next) => {
    try {
        const { nombre = "imagen", datos = "" } = req.body || {};
        const partes = /^data:([\w/+.-]+);base64,(.+)$/.exec(datos);
        const extension = partes && TIPOS_IMAGEN[partes[1]];
        if (!extension) return res.status(400).json({ error: "Sube una imagen SVG, PNG, JPG o WEBP." });
        const contenido = Buffer.from(partes[2], "base64");
        if (contenido.length > MAX_BYTES) return res.status(400).json({ error: "La imagen pesa más de 3 MB." });
        const base = crearId(String(nombre).replace(/\.[a-z0-9]+$/i, ""), new Set());
        const archivo = `${base}-${crypto.randomBytes(4).toString("hex")}.${extension}`;
        await fs.mkdir(CARPETA_SUBIDAS, { recursive: true });
        await fs.writeFile(path.join(CARPETA_SUBIDAS, archivo), contenido);
        res.status(201).json({ ruta: `imagenes/subidas/${archivo}` });
    } catch (error) {
        next(error);
    }
});

// ---------- Colecciones ----------

router.param("coleccion", (req, res, next, coleccion) => {
    if (!almacen.COLECCIONES.includes(coleccion)) return res.status(404).json({ error: "Esa sección no existe." });
    next();
});

// El público solo ve lo publicado y lo próximo; el panel (con sesión) lo ve todo
const visible = (req, registro) => sesiones.sesionDe(req) || registro.estado !== "borrador";

router.get("/:coleccion", async (req, res, next) => {
    try {
        const lista = await almacen.leer(req.params.coleccion);
        res.json(lista.filter(r => visible(req, r)));
    } catch (error) {
        next(error);
    }
});

router.get("/:coleccion/:id", async (req, res, next) => {
    try {
        const lista = await almacen.leer(req.params.coleccion);
        const registro = lista.find(r => r.id === req.params.id);
        if (!registro || !visible(req, registro)) return res.status(404).json({ error: "No encontramos ese contenido." });
        res.json(registro);
    } catch (error) {
        next(error);
    }
});

router.post("/:coleccion", sesiones.exigirSesion, async (req, res, next) => {
    try {
        const { coleccion } = req.params;
        const datos = NORMALIZADORES[coleccion](req.body || {});
        const nuevo = await almacen.modificar(coleccion, lista => {
            const id = crearId(datos[CAMPO_NOMBRE[coleccion]], new Set(lista.map(r => r.id)));
            const registro = { id, ...datos, actualizado: new Date().toISOString() };
            lista.push(registro);
            return registro;
        });
        res.status(201).json(nuevo);
    } catch (error) {
        next(error);
    }
});

router.put("/:coleccion/:id", sesiones.exigirSesion, async (req, res, next) => {
    try {
        const { coleccion, id } = req.params;
        const datos = NORMALIZADORES[coleccion](req.body || {});
        const actualizado = await almacen.modificar(coleccion, lista => {
            const indice = lista.findIndex(r => r.id === id);
            if (indice < 0) return null;
            lista[indice] = { id, ...datos, actualizado: new Date().toISOString() };
            return lista[indice];
        });
        if (!actualizado) return res.status(404).json({ error: "No encontramos ese contenido." });
        res.json(actualizado);
    } catch (error) {
        next(error);
    }
});

router.delete("/:coleccion/:id", sesiones.exigirSesion, async (req, res, next) => {
    try {
        const { coleccion, id } = req.params;
        const eliminado = await almacen.modificar(coleccion, lista => {
            const indice = lista.findIndex(r => r.id === id);
            return indice < 0 ? false : Boolean(lista.splice(indice, 1));
        });
        if (!eliminado) return res.status(404).json({ error: "No encontramos ese contenido." });
        res.status(204).end();
    } catch (error) {
        next(error);
    }
});

// Errores de validación → 400 con mensaje claro; el resto → 500
router.use((error, req, res, next) => {
    if (error instanceof ErrorValidacion) return res.status(400).json({ error: error.message });
    if (error.type === "entity.too.large") return res.status(413).json({ error: "La información enviada es demasiado grande." });
    if (error.type === "entity.parse.failed") return res.status(400).json({ error: "Los datos enviados no son válidos." });
    console.error(error);
    res.status(500).json({ error: "Ocurrió un error en el servidor. Inténtalo de nuevo." });
});

module.exports = router;
