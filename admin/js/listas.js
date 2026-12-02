// Listas del panel (carreras, historias y oportunidades): búsqueda, filtros y eliminación.
(() => {
    const { escapar, api, iniciales, formatearFecha } = TLES;
    const { datos, avisar, manejarError, confirmar, etiquetaEstado, estaVencida, ICONO, SECCIONES } = Panel;

    const coleccion = document.body.dataset.coleccion;
    const seccion = SECCIONES[coleccion];
    const contenedor = document.querySelector("[data-lista-admin]");
    const buscador = document.querySelector(".buscador input");
    const botonesFiltro = [...document.querySelectorAll(".filtro[data-filtro]")];
    const pestanas = [...document.querySelectorAll(".pestanas a[data-categoria]")];
    const conteo = document.querySelector("[data-conteo]");

    let registros = [];
    let filtro = "";
    let categoria = new URLSearchParams(location.search).get("categoria") || "";

    // ---------- Acciones de cada registro ----------
    function acciones(r) {
        const nombre = escapar(seccion.nombre(r));
        const ver = r.estado === "publicada"
            ? `<a class="boton-icono" href="${seccion.publica}?id=${encodeURIComponent(r.id)}" target="_blank" rel="noopener" title="Ver en el sitio" aria-label="Ver ${nombre} en el sitio">${ICONO.ver}</a>`
            : "";
        return `<div class="acciones">${ver}
            <a class="boton-icono" href="${seccion.formulario}?id=${encodeURIComponent(r.id)}" title="Editar" aria-label="Editar ${nombre}">${ICONO.editar}</a>
            <button class="boton-icono eliminar" type="button" data-eliminar="${escapar(r.id)}" title="Eliminar" aria-label="Eliminar ${nombre}">${ICONO.eliminar}</button>
        </div>`;
    }

    // ---------- Cómo se muestra cada colección ----------
    const VISTAS = {
        carreras: {
            etiqueta: "carreras",
            campoFiltro: r => r.area,
            texto: r => [r.nombre, r.area, r.descripcion].join(" "),
            tarjeta: c => `
                <article class="historia-admin carrera-admin">
                    <div class="carrera-imagen">
                        <img src="../${escapar(c.imagen)}" alt="">
                        ${etiquetaEstado(c.estado)}
                    </div>
                    <p class="historia-especialidad">${escapar(c.area)}</p>
                    <h3>${escapar(c.nombre)}</h3>
                    <p class="historia-resumen">${escapar(c.descripcion)}</p>
                    <div class="historia-inferior">
                        <span class="ayuda">${c.detalle && c.detalle.queEs ? "Página lista" : "Sin página aún"}</span>
                        ${acciones(c)}
                    </div>
                </article>`
        },
        historias: {
            etiqueta: "historias",
            campoFiltro: h => h.tipo,
            texto: h => [h.nombre, h.especialidad, h.area, h.pais].join(" "),
            tarjeta: h => `
                <article class="historia-admin">
                    <div class="historia-superior">
                        ${h.imagen
                            ? `<img class="historia-retrato" src="../${escapar(h.imagen)}" alt="">`
                            : `<span class="historia-retrato retrato-iniciales" aria-hidden="true">${escapar(iniciales(h.nombre))}</span>`}
                        ${etiquetaEstado(h.estado)}
                    </div>
                    <h3>${escapar(h.nombre)}</h3>
                    <p class="historia-especialidad">${escapar(h.especialidad)}</p>
                    <p class="historia-resumen">${escapar(h.resumen)}</p>
                    <div class="historia-inferior">
                        ${h.tipo === "actual" ? '<span class="chip chip-azul">Referente actual</span>' : '<span class="chip">Histórica</span>'}
                        ${acciones(h)}
                    </div>
                </article>`
        },
        oportunidades: {
            etiqueta: "oportunidades",
            campoFiltro: o => (o.estado === "publicada" && estaVencida(o) ? "vencida" : o.estado),
            texto: o => [o.titulo, o.organizacion, o.categoria].join(" "),
            tarjeta: o => {
                const sinDato = '<span class="sin-dato">Sin definir</span>';
                const fecha = o.categoria === "Cursos" && o.duracion ? escapar(o.duracion)
                    : o.permanente ? "Todo el año"
                    : o.fechaLimite ? escapar(formatearFecha(o.fechaLimite)) : sinDato;
                const estado = o.estado === "publicada" && estaVencida(o) ? "vencida" : o.estado;
                return `
                    <tr>
                        <td>
                            <div class="celda-principal">
                                <img src="../${escapar(o.icono)}" alt="">
                                <div>
                                    <strong>${escapar(o.titulo)}</strong>
                                    <span>${escapar([o.organizacion, o.costo].filter(Boolean).join(" · "))}</span>
                                </div>
                            </div>
                        </td>
                        <td data-etiqueta="Categoría"><span class="chip">${escapar(o.categoria)}</span></td>
                        <td data-etiqueta="Modalidad">${escapar(o.modalidad) || sinDato}</td>
                        <td data-etiqueta="Fecha">${fecha}</td>
                        <td data-etiqueta="Estado">${etiquetaEstado(estado)}</td>
                        <td class="columna-acciones">${acciones(o)}</td>
                    </tr>`;
            }
        }
    };
    const vista = VISTAS[coleccion];
    const esTabla = contenedor.tagName === "TBODY";
    // En carreras e historias, la primera tarjeta («Agregar…») se conserva siempre
    const tarjetaNueva = esTabla ? "" : contenedor.querySelector(".historia-nueva").outerHTML;

    const sinAcentos = t => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

    function mostrar() {
        const busqueda = sinAcentos(buscador.value.trim());
        const enCategoria = registros.filter(r => !categoria || r.categoria === categoria);
        const visibles = enCategoria.filter(r =>
            (!filtro || vista.campoFiltro(r) === filtro) && (!busqueda || sinAcentos(vista.texto(r)).includes(busqueda)));

        const vacio = registros.length
            ? "No hay resultados con esa búsqueda o filtro."
            : `Todavía no hay ${vista.etiqueta}. ¡Agrega la primera!`;
        contenedor.innerHTML = esTabla
            ? (visibles.map(vista.tarjeta).join("") || `<tr><td colspan="6" class="celda-mensaje">${vacio}</td></tr>`)
            : tarjetaNueva + (visibles.map(vista.tarjeta).join("") || `<p class="mensaje-vacio">${vacio}</p>`);

        conteo.textContent = `Mostrando ${visibles.length} de ${registros.length} ${vista.etiqueta}`;
        botonesFiltro.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filtro === filtro)));
        pestanas.forEach(p => {
            p.toggleAttribute("aria-current", p.dataset.categoria === categoria);
            if (p.dataset.categoria === categoria) p.setAttribute("aria-current", "true");
            const contador = p.querySelector("[data-conteo-categoria]");
            contador.textContent = registros.filter(r => !p.dataset.categoria || r.categoria === p.dataset.categoria).length;
        });
    }

    buscador.addEventListener("input", mostrar);
    botonesFiltro.forEach(b => b.addEventListener("click", () => { filtro = b.dataset.filtro; mostrar(); }));
    pestanas.forEach(p => p.addEventListener("click", evento => {
        evento.preventDefault();
        categoria = p.dataset.categoria;
        history.replaceState(null, "", p.href);
        mostrar();
    }));

    // ---------- Eliminar ----------
    contenedor.addEventListener("click", async evento => {
        const boton = evento.target.closest("[data-eliminar]");
        if (!boton) return;
        const registro = registros.find(r => r.id === boton.dataset.eliminar);
        if (!registro) return;
        const nombre = seccion.nombre(registro);
        if (!(await confirmar(`¿Eliminar «${nombre}»?`))) return;
        try {
            await api(`${coleccion}/${encodeURIComponent(registro.id)}`, { metodo: "DELETE" });
            registros = registros.filter(r => r.id !== registro.id);
            mostrar();
            document.querySelectorAll(`[data-contador="${coleccion}"]`).forEach(el => { el.textContent = registros.length; });
            avisar(`Se eliminó «${nombre}».`);
        } catch (error) {
            manejarError(error);
        }
    });

    datos(coleccion)
        .then(lista => { registros = lista; mostrar(); })
        .catch(error => {
            manejarError(error);
            contenedor.innerHTML = esTabla
                ? `<tr><td colspan="6" class="celda-mensaje">${escapar(error.message)}</td></tr>`
                : `${tarjetaNueva}<p class="mensaje-vacio">${escapar(error.message)}</p>`;
        });
})();
