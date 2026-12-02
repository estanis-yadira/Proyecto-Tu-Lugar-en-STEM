// Valida y ordena los datos que llegan desde el panel antes de guardarlos.
// Solo se guardan los campos conocidos de cada colección; el resto se descarta.

const AREAS = ["Ciencia", "Tecnología", "Ingeniería", "Matemáticas"];
const ESTADOS = ["publicada", "proximamente", "borrador"];
const TIPOS_HISTORIA = ["historica", "actual"];
const CATEGORIAS = ["Becas", "Cursos", "Concursos", "Eventos", "Comunidades"];
const MODALIDADES = ["Online", "Presencial", "Híbrido"];
const NIVELES = ["Básico", "Intermedio", "Avanzado"];
const COSTOS = ["Gratuito", "Con beca", "De pago"];

const ICONOS_CATEGORIA = {
    Becas: "imagenes/icons/beca.svg",
    Cursos: "imagenes/icons/curso.svg",
    Concursos: "imagenes/icons/trofeo.svg",
    Eventos: "imagenes/icons/eventos.svg",
    Comunidades: "imagenes/icons/comunidades.svg"
};
const ICONOS_HABILIDAD = ["imagenes/icons/matematicas.svg", "imagenes/icons/pc.svg", "imagenes/icons/comunidades.svg"];

class ErrorValidacion extends Error {}

const texto = (valor, max = 600) => (typeof valor === "string" ? valor.trim().slice(0, max) : "");

function obligatorio(valor, nombre, max) {
    const limpio = texto(valor, max);
    if (!limpio) throw new ErrorValidacion(`Completa el campo «${nombre}».`);
    return limpio;
}

function opcion(valor, lista, nombre, porDefecto) {
    if (lista.includes(valor)) return valor;
    if (porDefecto !== undefined && (valor === undefined || valor === "")) return porDefecto;
    throw new ErrorValidacion(`Elige una opción válida en «${nombre}».`);
}

function enlace(valor, nombre, requerido = false) {
    const limpio = texto(valor, 500);
    if (!limpio) {
        if (requerido) throw new ErrorValidacion(`Completa el campo «${nombre}».`);
        return "";
    }
    try {
        const url = new URL(limpio);
        if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    } catch { /* se informa abajo */ }
    throw new ErrorValidacion(`El enlace de «${nombre}» debe empezar con https://`);
}

// Solo se aceptan imágenes del propio proyecto (carpeta imagenes/)
function rutaImagen(valor) {
    const limpio = texto(valor, 300).replace(/^\.\.\//, "").replace(/^\//, "");
    if (!limpio) return "";
    if (/^imagenes\/[\w\-./]+\.(svg|png|jpe?g|webp)$/i.test(limpio) && !limpio.includes("..")) return limpio;
    throw new ErrorValidacion("La imagen elegida no es válida.");
}

function fecha(valor, nombre) {
    const limpio = texto(valor, 10);
    if (!limpio) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(limpio) && !Number.isNaN(Date.parse(limpio))) return limpio;
    throw new ErrorValidacion(`La fecha de «${nombre}» no es válida.`);
}

const listaTextos = (valor, maxItems = 10) =>
    (Array.isArray(valor) ? valor : []).map(v => texto(v, 300)).filter(Boolean).slice(0, maxItems);

const listaPares = (valor, maxItems = 6) =>
    (Array.isArray(valor) ? valor : [])
        .map(p => ({ titulo: texto(p && p.titulo, 80), descripcion: texto(p && p.descripcion, 300) }))
        .filter(p => p.titulo)
        .slice(0, maxItems);

// Convierte enlaces de YouTube a su versión para insertar; no se aceptan otros sitios
function videoYoutube(valor) {
    const limpio = texto(valor, 300);
    if (!limpio) return "";
    const patrones = [
        /youtube\.com\/embed\/([\w-]{11})/,
        /youtube\.com\/watch\?(?:.*&)?v=([\w-]{11})/,
        /youtu\.be\/([\w-]{11})/,
        /youtube\.com\/shorts\/([\w-]{11})/
    ];
    for (const patron of patrones) {
        const coincide = limpio.match(patron);
        if (coincide) return `https://www.youtube.com/embed/${coincide[1]}`;
    }
    throw new ErrorValidacion("El video debe ser un enlace de YouTube.");
}

function exigirParaPublicar(estado, valor, nombre) {
    if (estado === "publicada" && !valor) {
        throw new ErrorValidacion(`Para publicar, completa «${nombre}». Si aún no lo tienes, guárdalo como Próximamente o Borrador.`);
    }
}

function carrera(d) {
    const det = d.detalle || {};
    const estado = opcion(d.estado, ESTADOS, "Estado", "borrador");
    const registro = {
        nombre: obligatorio(d.nombre, "Nombre de la carrera", 80),
        area: opcion(d.area, AREAS, "Área STEM"),
        descripcion: obligatorio(d.descripcion, "Descripción corta", 160),
        imagen: rutaImagen(d.imagen) || "imagenes/banners/chicas-stem.svg",
        altImagen: texto(d.altImagen, 120),
        estado,
        detalle: {
            resumen: texto(det.resumen, 300),
            queEs: texto(det.queEs, 1500),
            banner: rutaImagen(det.banner),
            imagenQueEs: rutaImagen(det.imagenQueEs),
            habilidades: (Array.isArray(det.habilidades) ? det.habilidades : [])
                .map((h, i) => ({
                    ...listaPares([h])[0],
                    icono: rutaImagen(h && h.icono) || ICONOS_HABILIDAD[i % ICONOS_HABILIDAD.length]
                }))
                .filter(h => h.titulo)
                .slice(0, 6),
            queHace: listaPares(det.queHace),
            campoLaboral: listaPares(det.campoLaboral)
        }
    };
    exigirParaPublicar(estado, registro.detalle.queEs, "¿Qué es esta carrera?");
    return registro;
}

function historia(d) {
    const det = d.detalle || {};
    const estado = opcion(d.estado, ESTADOS, "Estado", "borrador");
    const tipo = opcion(d.tipo, TIPOS_HISTORIA, "Tipo de referente");
    const video = videoYoutube(det.video && det.video.url);
    const registro = {
        nombre: obligatorio(d.nombre, "Nombre completo", 80),
        tipo,
        area: opcion(d.area, AREAS, "Área STEM"),
        especialidad: obligatorio(d.especialidad, "Especialidad", 80),
        pais: texto(d.pais, 60),
        epoca: tipo === "historica" ? texto(d.epoca, 40) : "",
        cargoActual: tipo === "actual" ? texto(d.cargoActual, 150) : "",
        perfil: tipo === "actual" ? enlace(d.perfil, "Perfil público") : "",
        consejo: tipo === "actual" ? texto(d.consejo, 200) : "",
        autorizacion: tipo === "actual" ? d.autorizacion === true : false,
        resumen: obligatorio(d.resumen, "Resumen", 200),
        imagen: rutaImagen(d.imagen),
        estado,
        detalle: {
            introduccion: texto(det.introduccion, 600),
            titulo: texto(det.titulo, 100),
            historia: texto(det.historia, 3000),
            desafios: texto(det.desafios, 1500),
            aportes: listaTextos(det.aportes),
            video: video ? { url: video, creditos: texto(det.video.creditos, 120) } : null,
            banner: rutaImagen(det.banner)
        }
    };
    exigirParaPublicar(estado, registro.detalle.historia, "Su historia");
    return registro;
}

function oportunidad(d) {
    const det = d.detalle || {};
    const estado = opcion(d.estado, ESTADOS, "Estado", "borrador");
    const categoria = opcion(d.categoria, CATEGORIAS, "Tipo de oportunidad");
    const esCurso = categoria === "Cursos";
    const permanente = d.permanente === true;
    const registro = {
        titulo: obligatorio(d.titulo, "Nombre", 80),
        categoria,
        organizacion: obligatorio(d.organizacion, "Organización", 100),
        area: opcion(d.area, ["Todas las áreas", ...AREAS], "Área STEM", "Todas las áreas"),
        descripcion: obligatorio(d.descripcion, "Descripción", 160),
        publico: texto(d.publico, 150),
        modalidad: opcion(d.modalidad, MODALIDADES, "Modalidad", "Online"),
        ubicacion: texto(d.ubicacion, 100),
        fechaInicio: fecha(d.fechaInicio, "Fecha de inicio"),
        fechaLimite: permanente ? "" : fecha(d.fechaLimite, "Fecha límite"),
        permanente,
        enlace: enlace(d.enlace, "Enlace oficial", true),
        icono: ICONOS_CATEGORIA[categoria],
        estado,
        nivel: esCurso ? opcion(d.nivel, NIVELES, "Nivel", "Básico") : "",
        duracion: esCurso ? texto(d.duracion, 60) : "",
        costo: esCurso ? opcion(d.costo, COSTOS, "Costo", "Gratuito") : "",
        certificacion: esCurso ? texto(d.certificacion, 150) : "",
        banner: rutaImagen(d.banner),
        detalle: {
            descripcion: texto(det.descripcion, 2000),
            beneficios: listaPares(det.beneficios, 3),
            requisitos: listaTextos(det.requisitos)
        }
    };
    exigirParaPublicar(estado, registro.detalle.descripcion, "Descripción completa");
    return registro;
}

const NORMALIZADORES = { carreras: carrera, historias: historia, oportunidades: oportunidad };
const CAMPO_NOMBRE = { carreras: "nombre", historias: "nombre", oportunidades: "titulo" };

// "Ingeniería de Software" → "ingenieria-de-software"
function crearId(textoBase, existentes) {
    const base = textoBase.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "registro";
    let id = base;
    for (let n = 2; existentes.has(id); n++) id = `${base}-${n}`;
    return id;
}

module.exports = { NORMALIZADORES, CAMPO_NOMBRE, ErrorValidacion, crearId };
