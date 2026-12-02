// Listados públicos (Carreras, Historias y Explora y comienza) con sus filtros.
// La página indica qué mostrar con data-listado y data-campo-filtro en el contenedor de tarjetas.
(() => {
    const { escapar, api, iniciales } = TLES;
    const contenedor = document.querySelector("[data-listado]");
    if (!contenedor) return;

    const coleccion = contenedor.dataset.listado;
    const campoFiltro = contenedor.dataset.campoFiltro;
    const botones = [...document.querySelectorAll(".filtro[data-filtro]")];

    // Lo que está «Próximamente» se muestra sin enlace a su página
    const enlaceOProximamente = (registro, href, texto) =>
        registro.estado === "publicada"
            ? `<a class="tarjeta-enlace" href="${href}">${texto} →</a>`
            : `<span class="proximamente">Próximamente</span>`;

    const tarjetas = {
        carreras: c => `
            <article class="tarjeta">
                <img class="tarjeta-imagen" src="${escapar(c.imagen)}" alt="${escapar(c.altImagen || c.nombre)}">
                <p class="etiqueta">${escapar(c.area.toUpperCase())}</p>
                <h3>${escapar(c.nombre)}</h3>
                <p>${escapar(c.descripcion)}</p>
                ${enlaceOProximamente(c, `carrera.html?id=${encodeURIComponent(c.id)}`, "Conocer carrera")}
            </article>`,
        historias: h => `
            <article class="tarjeta">
                ${h.imagen
                    ? `<img class="tarjeta-retrato" src="${escapar(h.imagen)}" alt="${escapar(h.nombre)}">`
                    : `<span class="tarjeta-retrato retrato-iniciales" aria-hidden="true">${escapar(iniciales(h.nombre))}</span>`}
                <h3>${escapar(h.nombre)}</h3>
                <p class="etiqueta">${escapar(h.especialidad.toUpperCase())}</p>
                <p>${escapar(h.resumen)}</p>
                ${enlaceOProximamente(h, `historia.html?id=${encodeURIComponent(h.id)}`, "Leer historia")}
            </article>`,
        oportunidades: o => `
            <article class="tarjeta">
                <img class="tarjeta-icono" src="${escapar(o.icono)}" alt="">
                <p class="etiqueta">${escapar(o.categoria)}</p>
                <h3>${escapar(o.titulo)}</h3>
                <p>${escapar(o.descripcion)}</p>
                ${enlaceOProximamente(o, `oportunidad.html?id=${encodeURIComponent(o.id)}`, "Ver detalles")}
            </article>`
    };

    let registros = [];

    function mostrar(filtro) {
        const visibles = filtro ? registros.filter(r => r[campoFiltro] === filtro) : registros;
        contenedor.innerHTML = visibles.length
            ? visibles.map(tarjetas[coleccion]).join("")
            : `<p class="mensaje-listado">Todavía no hay contenido en esta categoría. ¡Vuelve pronto!</p>`;
        botones.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filtro === filtro)));
    }

    botones.forEach(boton => boton.addEventListener("click", () => {
        mostrar(boton.dataset.filtro);
        // Recordar el filtro en la dirección permite compartirlo o volver a él
        const url = new URL(location.href);
        if (boton.dataset.filtro) url.searchParams.set("filtro", boton.dataset.filtro); else url.searchParams.delete("filtro");
        history.replaceState(null, "", url);
    }));

    api(coleccion)
        .then(lista => {
            registros = lista;
            const inicial = new URLSearchParams(location.search).get("filtro") || "";
            mostrar(botones.some(b => b.dataset.filtro === inicial) ? inicial : "");
        })
        .catch(error => {
            contenedor.innerHTML = `<p class="mensaje-listado">${escapar(error.message)}</p>`;
        });
})();
