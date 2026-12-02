// Página de resumen: cifras generales y contenido que necesita atención.
(() => {
    const { escapar } = TLES;
    const { datos, manejarError, etiquetaEstado, estaVencida, ICONO, SECCIONES } = Panel;

    const lista = document.querySelector("[data-pendientes]");
    const poner = (clave, numero, detalle) => {
        document.querySelector(`[data-estadistica="${clave}"]`).textContent = numero;
        document.querySelector(`[data-estadistica-detalle="${clave}"]`).textContent = detalle;
    };
    const cuantos = (registros, condicion) => registros.filter(condicion).length;
    const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

    const ICONOS = { carreras: "birrete.svg", historias: "librp.svg", oportunidades: "trofeo.svg" };
    const TIPO = { carreras: "Carrera", historias: "Historia", oportunidades: "Oportunidad" };
    const MOTIVO = {
        borrador: "Es un borrador: todavía no se muestra en el sitio",
        proximamente: "Se muestra como «Próximamente»: falta su página de detalle",
        vencida: "La fecha límite ya pasó: actualízala o cámbiala de estado"
    };

    Promise.all(["carreras", "historias", "oportunidades"].map(datos))
        .then(([carreras, historias, oportunidades]) => {
            poner("carreras", carreras.length,
                `${plural(cuantos(carreras, c => c.estado === "publicada"), "publicada", "publicadas")} · ${cuantos(carreras, c => c.estado !== "publicada")} por completar`);
            poner("historias", historias.length,
                `${plural(cuantos(historias, h => h.tipo === "historica"), "histórica", "históricas")} · ${plural(cuantos(historias, h => h.tipo === "actual"), "actual", "actuales")}`);
            poner("oportunidades", oportunidades.length,
                `Incluye ${plural(cuantos(oportunidades, o => o.categoria === "Cursos"), "curso", "cursos")} · ${plural(cuantos(oportunidades, o => o.estado === "publicada"), "publicada", "publicadas")}`);

            const pendientes = [
                ...carreras.map(r => ({ r, coleccion: "carreras" })),
                ...historias.map(r => ({ r, coleccion: "historias" })),
                ...oportunidades.map(r => ({ r, coleccion: "oportunidades" }))
            ]
                .map(p => ({ ...p, motivo: p.r.estado !== "publicada" ? p.r.estado : (p.coleccion === "oportunidades" && estaVencida(p.r) ? "vencida" : null) }))
                .filter(p => p.motivo);

            poner("pendientes", pendientes.length, pendientes.length ? "Borradores, próximamente o vencidas" : "¡Todo está al día!");

            lista.innerHTML = pendientes.length
                ? pendientes.slice(0, 6).map(({ r, coleccion, motivo }) => {
                    const nombre = escapar(SECCIONES[coleccion].nombre(r));
                    return `
                        <li>
                            <img src="../imagenes/icons/${ICONOS[coleccion]}" alt="" width="36" height="36">
                            <div class="pendiente-texto">
                                <strong>${nombre}</strong>
                                <span>${TIPO[coleccion]} · ${MOTIVO[motivo]}</span>
                            </div>
                            ${etiquetaEstado(motivo)}
                            <a class="boton-icono" href="${SECCIONES[coleccion].formulario}?id=${encodeURIComponent(r.id)}" title="Editar" aria-label="Editar ${nombre}">${ICONO.editar}</a>
                        </li>`;
                }).join("")
                : `<li><div class="pendiente-texto"><strong>¡Todo está al día!</strong><span>No hay contenido pendiente por completar.</span></div></li>`;
        })
        .catch(error => {
            manejarError(error);
            lista.innerHTML = `<li><div class="pendiente-texto"><span>${escapar(error.message)}</span></div></li>`;
        });
})();
