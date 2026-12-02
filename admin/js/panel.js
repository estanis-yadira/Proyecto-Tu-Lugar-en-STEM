// Funciones comunes del panel: sesión, contadores del menú, avisos y ventana de confirmación.
const Panel = (() => {
    const { api } = TLES;
    const COLECCIONES = ["carreras", "historias", "oportunidades"];

    // ---------- Datos (una sola petición por colección y página) ----------
    const cache = {};
    const datos = coleccion => (cache[coleccion] ??= api(coleccion));

    function irAlLogin() {
        location.href = `login.html?siguiente=${encodeURIComponent(location.pathname + location.search)}`;
    }

    // ---------- Avisos breves ----------
    const aviso = document.querySelector(".aviso");
    let temporizador;
    function avisar(texto, tipo = "exito") {
        if (!aviso) return;
        aviso.textContent = texto;
        aviso.dataset.tipo = tipo;
        aviso.hidden = false;
        clearTimeout(temporizador);
        temporizador = setTimeout(() => { aviso.hidden = true; }, 4500);
    }

    // Un aviso pendiente de la página anterior (por ejemplo, después de guardar)
    function avisarAlLlegar(texto) {
        sessionStorage.setItem("tles-aviso", texto);
    }
    const pendiente = sessionStorage.getItem("tles-aviso");
    if (pendiente) {
        sessionStorage.removeItem("tles-aviso");
        avisar(pendiente);
    }

    function manejarError(error) {
        if (error.estado === 401) return irAlLogin();
        avisar(error.message, "error");
    }

    // ---------- Ventana de confirmación ----------
    const modal = document.getElementById("confirmar-eliminar");
    function confirmar(titulo) {
        if (!modal) return Promise.resolve(window.confirm(titulo));
        const anterior = document.activeElement;
        modal.querySelector("[data-modal-titulo]").textContent = titulo;
        modal.classList.add("abierto");
        const botonConfirmar = modal.querySelector("[data-confirmar-modal]");
        botonConfirmar.focus();
        return new Promise(resolver => {
            function cerrar(respuesta) {
                modal.classList.remove("abierto");
                modal.removeEventListener("click", alHacerClic);
                document.removeEventListener("keydown", alPresionar);
                if (anterior) anterior.focus();
                resolver(respuesta);
            }
            function alHacerClic(evento) {
                if (evento.target.closest("[data-confirmar-modal]")) cerrar(true);
                else if (evento.target.closest("[data-cerrar-modal]")) cerrar(false);
            }
            function alPresionar(evento) {
                if (evento.key === "Escape") cerrar(false);
            }
            modal.addEventListener("click", alHacerClic);
            document.addEventListener("keydown", alPresionar);
        });
    }

    // ---------- Sesión y menú ----------
    api("sesion")
        .then(usuaria => {
            document.querySelectorAll("[data-usuaria-nombre]").forEach(el => { el.textContent = usuaria.nombre; });
            document.querySelectorAll("[data-usuaria-iniciales]").forEach(el => { el.textContent = TLES.iniciales(usuaria.nombre); });
        })
        .catch(error => { if (error.estado === 401) irAlLogin(); });

    COLECCIONES.forEach(coleccion => {
        datos(coleccion)
            .then(lista => document.querySelectorAll(`[data-contador="${coleccion}"]`).forEach(el => { el.textContent = lista.length; }))
            .catch(() => {});
    });

    document.querySelectorAll("[data-cerrar-sesion]").forEach(boton => boton.addEventListener("click", async () => {
        await api("sesion", { metodo: "DELETE" }).catch(() => {});
        location.href = "login.html";
    }));

    // ---------- Etiquetas de estado ----------
    const ESTADOS = {
        publicada: ["estado-publicado", "Publicada"],
        proximamente: ["estado-proximamente", "Próximamente"],
        borrador: ["estado-borrador", "Borrador"],
        vencida: ["estado-vencida", "Vencida"]
    };
    const etiquetaEstado = estado => {
        const [clase, texto] = ESTADOS[estado] || ESTADOS.borrador;
        return `<span class="estado ${clase}">${texto}</span>`;
    };

    // Una oportunidad publicada con fecha límite pasada se considera vencida
    const hoy = new Date().toISOString().slice(0, 10);
    const estaVencida = o => !o.permanente && Boolean(o.fechaLimite) && o.fechaLimite < hoy;

    const ICONO = {
        editar: '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
        eliminar: '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4h6v3"/></svg>',
        ver: '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'
    };

    // Cada colección: formulario del panel, página pública y cómo se llama cada registro
    const SECCIONES = {
        carreras: { formulario: "carrera-form.html", publica: "../carrera.html", nombre: r => r.nombre, articulo: "esta carrera" },
        historias: { formulario: "historia-form.html", publica: "../historia.html", nombre: r => r.nombre, articulo: "esta historia" },
        oportunidades: { formulario: "oportunidad-form.html", publica: "../oportunidad.html", nombre: r => r.titulo, articulo: "esta oportunidad" }
    };

    return { datos, avisar, avisarAlLlegar, manejarError, confirmar, etiquetaEstado, estaVencida, ICONO, SECCIONES, irAlLogin };
})();
