// Utilidades compartidas por el sitio público y el panel de administración.
const TLES = (() => {
    // Evita que el texto escrito en el panel se interprete como HTML
    function escapar(valor) {
        return String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    // Petición a la API: devuelve el JSON o lanza un error con el mensaje del servidor
    async function api(ruta, { metodo = "GET", datos } = {}) {
        const opciones = { method: metodo, headers: { Accept: "application/json" }, credentials: "same-origin" };
        if (datos !== undefined) {
            opciones.headers["Content-Type"] = "application/json";
            opciones.body = JSON.stringify(datos);
        }
        let respuesta;
        try {
            respuesta = await fetch(`/api/${ruta}`, opciones);
        } catch {
            throw Object.assign(new Error("No pudimos conectar con el servidor. Revisa que esté encendido."), { estado: 0 });
        }
        if (respuesta.status === 204) return null;
        const cuerpo = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) throw Object.assign(new Error(cuerpo.error || "Ocurrió un error inesperado."), { estado: respuesta.status });
        return cuerpo;
    }

    const parametro = nombre => new URLSearchParams(location.search).get(nombre);

    // Las rutas de imagen se guardan desde la raíz ("imagenes/..."); el panel las ve desde /admin
    const rutaImagen = (ruta, prefijo = "") => (ruta ? prefijo + ruta : "");

    const iniciales = nombre => String(nombre || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join("");

    // "2027-03-15" → "15 de marzo de 2027"
    function formatearFecha(texto) {
        if (!texto) return "";
        const [a, m, d] = texto.split("-").map(Number);
        return new Date(a, m - 1, d).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });
    }

    const SINGULAR = { Becas: "Beca", Cursos: "Curso", Concursos: "Concurso", Eventos: "Evento", Comunidades: "Comunidad" };

    return { escapar, api, parametro, rutaImagen, iniciales, formatearFecha, SINGULAR };
})();
