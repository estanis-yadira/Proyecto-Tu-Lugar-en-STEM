// Plantillas de detalle: carrera.html, historia.html y oportunidad.html
// Leen el ?id= de la dirección, piden ese registro a la API y llenan la página.
(() => {
    const { escapar, api, parametro, formatearFecha, SINGULAR } = TLES;
    const tipo = document.body.dataset.detalleTipo;
    const contenido = document.querySelector("[data-detalle]");
    const mensaje = document.querySelector("[data-mensaje]");
    const COLECCION = { carrera: "carreras", historia: "historias", oportunidad: "oportunidades" }[tipo];
    const LISTADO = { carrera: "carreras.html", historia: "historias.html", oportunidad: "explora-comienza.html" }[tipo];

    // ---------- Ayudantes para llenar la plantilla ----------
    const campo = (nombre, valor) => document.querySelectorAll(`[data-campo="${nombre}"]`).forEach(el => {
        el.textContent = valor || "";
        el.hidden = !valor;
    });
    const imagen = (nombre, ruta, alt = "") => document.querySelectorAll(`[data-imagen="${nombre}"]`).forEach(img => {
        img.hidden = !ruta;
        if (ruta) { img.src = ruta; img.alt = alt; }
    });
    const lista = (nombre, html) => {
        const el = document.querySelector(`[data-lista="${nombre}"]`);
        el.innerHTML = html;
        // Si una sección no tiene contenido, se oculta completa (y su enlace en el índice)
        const seccion = el.closest("section");
        if (seccion && seccion.id) {
            seccion.hidden = !html;
            const enlaceIndice = document.querySelector(`.indice a[href="#${seccion.id}"]`);
            if (enlaceIndice) enlaceIndice.hidden = !html;
        }
    };
    const enlace = (nombre, url) => document.querySelectorAll(`[data-enlace="${nombre}"]`).forEach(a => {
        a.hidden = !url;
        if (url) a.href = url;
    });
    const tarjetasSimples = items => items.map(i => `
        <article class="tarjeta">
            ${i.icono ? `<img class="tarjeta-icono" src="${escapar(i.icono)}" alt="">` : ""}
            <h3>${escapar(i.titulo)}</h3>
            <p>${escapar(i.descripcion)}</p>
        </article>`).join("");
    const puntos = items => items.map(t => `<li>${escapar(t)}</li>`).join("");

    // ---------- Carrera ----------
    function carrera(c) {
        const d = c.detalle || {};
        campo("area", c.area.toUpperCase());
        campo("nombre", c.nombre);
        campo("resumen", d.resumen || c.descripcion);
        campo("tituloQueEs", `¿Qué es ${c.nombre}?`);
        campo("queEs", d.queEs);
        campo("tituloQueHace", `¿Qué hace una profesional de ${c.nombre}?`);
        imagen("hero", d.banner || c.imagen, c.altImagen || c.nombre);
        imagen("queEs", d.imagenQueEs || c.imagen, c.altImagen || c.nombre);
        lista("habilidades", tarjetasSimples(d.habilidades || []));
        lista("queHace", tarjetasSimples(d.queHace || []));
        lista("campoLaboral", tarjetasSimples(d.campoLaboral || []));
        return c.nombre;
    }

    // ---------- Historia ----------
    function historia(h) {
        const d = h.detalle || {};
        const esActual = h.tipo === "actual";
        const ilustracion = d.banner || h.imagen || "imagenes/banners/mujeres-inspiran.svg";
        campo("especialidad", h.especialidad.toUpperCase());
        campo("nombre", h.nombre);
        campo("introduccion", d.introduccion || h.resumen);
        campo("datos", [h.pais && `País: ${h.pais}`, h.epoca && `Época: ${h.epoca}`].filter(Boolean).join(" · "));
        campo("titulo", d.titulo || "Su camino en STEM");
        campo("historia", d.historia);
        campo("desafios", d.desafios);
        imagen("hero", ilustracion, `Ilustración de ${h.nombre}`);
        imagen("desafios", ilustracion, `Ilustración de ${h.nombre}`);
        lista("aportes", puntos(d.aportes || []));
        document.getElementById("desafios").hidden = !d.desafios;
        document.querySelector('.indice a[href="#desafios"]').hidden = !d.desafios;

        // Video de YouTube si existe; si no, su retrato
        const medio = document.querySelector("[data-medio]");
        medio.innerHTML = d.video && d.video.url
            ? `<iframe class="video" src="${escapar(d.video.url)}" title="Video sobre ${escapar(h.nombre)}" allowfullscreen loading="lazy"></iframe>
               ${d.video.creditos ? `<p class="video-creditos">Créditos: ${escapar(d.video.creditos)}.</p>` : ""}`
            : `<img class="historia-ilustracion" src="${escapar(h.imagen || ilustracion)}" alt="Ilustración de ${escapar(h.nombre)}">`;

        document.querySelectorAll("[data-solo-actual]").forEach(el => { el.hidden = !esActual; });
        if (esActual) {
            campo("cargoActual", h.cargoActual);
            campo("consejo", h.consejo && `Su consejo para ti: «${h.consejo}»`);
            enlace("perfil", h.perfil);
            document.getElementById("hoy").hidden = !(h.cargoActual || h.consejo || h.perfil);
        }
        return h.nombre;
    }

    // ---------- Oportunidad ----------
    function oportunidad(o) {
        const d = o.detalle || {};
        const esCurso = o.categoria === "Cursos";
        const singular = SINGULAR[o.categoria] || o.categoria;
        const fechas = o.permanente
            ? "Disponible todo el año"
            : o.fechaLimite ? `Postula hasta el ${formatearFecha(o.fechaLimite)}` : "Consulta las fechas en el sitio oficial";

        campo("etiqueta", esCurso ? `Curso ${o.modalidad === "Online" ? "en línea" : o.modalidad.toLowerCase()}` : singular);
        campo("titulo", o.titulo);
        campo("descripcion", o.descripcion);
        campo("sobre", `Sobre ${esCurso ? "el curso" : "la oportunidad"}`);
        campo("detalleDescripcion", d.descripcion || o.descripcion);
        campo("indicePorQue", esCurso ? "¿Por qué tomarlo?" : "¿Por qué participar?");
        campo("tituloPorQue", esCurso ? "¿Por qué tomar este curso?" : `¿Por qué participar en ${o.titulo}?`);
        campo("subtituloPorQue", "Estos son algunos beneficios que puedes aprovechar.");
        campo("tituloRequisitos", esCurso ? "Antes de inscribirte" : "Antes de postular");
        enlace("enlace", o.enlace);
        imagen("hero", o.banner || "imagenes/banners/recursos.svg", `Ilustración de ${o.titulo}`);

        const datos = [o.modalidad, esCurso ? o.costo : o.organizacion, esCurso ? o.duracion : fechas].filter(Boolean);
        lista("datos", datos.map(t => `<li>${escapar(t)}</li>`).join(""));

        const ficha = [
            { icono: "imagenes/icons/celular.svg", titulo: "Modalidad", texto: [o.modalidad, o.ubicacion].filter(Boolean).join(" · ") },
            esCurso
                ? { icono: "imagenes/icons/reloj.svg", titulo: "Duración", texto: o.duracion || "Consulta en el sitio oficial" }
                : { icono: "imagenes/icons/reloj.svg", titulo: "Fechas", texto: [o.fechaInicio && `Inicia el ${formatearFecha(o.fechaInicio)}`, fechas].filter(Boolean).join(" · ") },
            esCurso
                ? { icono: "imagenes/icons/birrete.svg", titulo: "Certificación", texto: o.certificacion || "Consulta las condiciones en el sitio oficial." }
                : { icono: "imagenes/icons/empresas.svg", titulo: "Organiza", texto: o.organizacion },
            o.publico && { icono: "imagenes/icons/comunidades.svg", titulo: "Dirigido a", texto: o.publico }
        ].filter(Boolean);
        lista("ficha", ficha.map(f => `
            <div class="ficha-dato">
                <img src="${f.icono}" alt="">
                <h4>${escapar(f.titulo)}</h4>
                <p>${escapar(f.texto)}</p>
            </div>`).join(""));
        lista("beneficios", tarjetasSimples(d.beneficios || []));
        lista("requisitos", puntos(d.requisitos || []));
        return o.titulo;
    }

    const RENDER = { carrera, historia, oportunidad };

    function error(texto) {
        mensaje.innerHTML = `${escapar(texto)} <a class="tarjeta-enlace" href="${LISTADO}">Ver todo el listado →</a>`;
    }

    const id = parametro("id");
    if (!id) return error("No elegiste ningún contenido.");

    api(`${COLECCION}/${encodeURIComponent(id)}`)
        .then(registro => {
            if (registro.estado !== "publicada") return error("Este contenido estará disponible próximamente.");
            const titulo = RENDER[tipo](registro);
            document.title = `${titulo} | Tu Lugar en STEM`;
            mensaje.hidden = true;
            contenido.hidden = false;
            // Si la dirección incluye un #ancla, se baja hasta esa sección ya cargada
            if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
        })
        .catch(e => error(e.estado === 404 ? "No encontramos este contenido. Es posible que se haya eliminado." : e.message));
})();
