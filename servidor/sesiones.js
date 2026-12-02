// Inicio de sesión de las administradoras.
// Las cuentas se guardan en servidor/usuarios.json (fuera de las carpetas públicas)
// con la contraseña cifrada con scrypt. Las sesiones viven en memoria.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ARCHIVO_USUARIOS = path.join(__dirname, "usuarios.json");
const COOKIE = "tles_sesion";
const DURACION_CORTA = 8 * 60 * 60 * 1000; // 8 horas
const DURACION_LARGA = 30 * 24 * 60 * 60 * 1000; // 30 días ("Mantener sesión iniciada")

const sesiones = new Map();

function cifrar(clave, sal = crypto.randomBytes(16).toString("hex")) {
    const hash = crypto.scryptSync(clave, sal, 64).toString("hex");
    return { sal, hash };
}

function leerUsuarios() {
    if (!fs.existsSync(ARCHIVO_USUARIOS)) return [];
    return JSON.parse(fs.readFileSync(ARCHIVO_USUARIOS, "utf8")).usuarios || [];
}

function guardarUsuarios(usuarios) {
    fs.writeFileSync(ARCHIVO_USUARIOS, JSON.stringify({ usuarios }, null, 2) + "\n", "utf8");
}

// Crea o actualiza una cuenta (lo usa el script "npm run crear-admin")
function guardarUsuaria({ correo, clave, nombre }) {
    const usuarios = leerUsuarios();
    const correoNormal = correo.trim().toLowerCase();
    const datos = { correo: correoNormal, nombre: nombre || "Equipo editorial", rol: "Administradora", ...cifrar(clave) };
    const indice = usuarios.findIndex(u => u.correo === correoNormal);
    if (indice >= 0) usuarios[indice] = datos; else usuarios.push(datos);
    guardarUsuarios(usuarios);
}

// Si todavía no hay cuentas, crea la inicial con ADMIN_CORREO y ADMIN_CLAVE
function asegurarCuentaInicial() {
    if (leerUsuarios().length) return null;
    const correo = process.env.ADMIN_CORREO || "admin@tulugarenstem.org";
    const clave = process.env.ADMIN_CLAVE || "CambiaEstaClave2026";
    guardarUsuaria({ correo, clave });
    return correo;
}

function verificar(correo, clave) {
    const usuaria = leerUsuarios().find(u => u.correo === String(correo || "").trim().toLowerCase());
    if (!usuaria || typeof clave !== "string") {
        cifrar("tiempo-constante"); // evita revelar por el tiempo si el correo existe
        return null;
    }
    const { hash } = cifrar(clave, usuaria.sal);
    const iguales = crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(usuaria.hash, "hex"));
    return iguales ? usuaria : null;
}

function leerCookie(req) {
    const cabecera = req.headers.cookie || "";
    const par = cabecera.split(";").map(c => c.trim()).find(c => c.startsWith(COOKIE + "="));
    return par ? decodeURIComponent(par.slice(COOKIE.length + 1)) : null;
}

function sesionDe(req) {
    const token = leerCookie(req);
    const sesion = token && sesiones.get(token);
    if (!sesion) return null;
    if (sesion.vence < Date.now()) {
        sesiones.delete(token);
        return null;
    }
    return sesion;
}

function iniciar(res, usuaria, recordar) {
    const token = crypto.randomBytes(32).toString("hex");
    const duracion = recordar ? DURACION_LARGA : DURACION_CORTA;
    sesiones.set(token, { correo: usuaria.correo, nombre: usuaria.nombre, rol: usuaria.rol, vence: Date.now() + duracion });
    const partes = [`${COOKIE}=${token}`, "Path=/", "HttpOnly", "SameSite=Strict"];
    if (recordar) partes.push(`Max-Age=${duracion / 1000}`);
    res.setHeader("Set-Cookie", partes.join("; "));
}

function cerrar(req, res) {
    const token = leerCookie(req);
    if (token) sesiones.delete(token);
    res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}

// Middleware para la API: responde 401 si no hay sesión
function exigirSesion(req, res, next) {
    const sesion = sesionDe(req);
    if (!sesion) return res.status(401).json({ error: "Tu sesión terminó. Vuelve a iniciar sesión." });
    req.sesion = sesion;
    next();
}

module.exports = { asegurarCuentaInicial, guardarUsuaria, verificar, sesionDe, iniciar, cerrar, exigirSesion };
