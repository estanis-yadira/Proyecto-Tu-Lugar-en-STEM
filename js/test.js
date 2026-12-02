// Test vocacional «Descubre tu camino».
// Cada respuesta suma un punto a un área STEM; las áreas con más puntos se recomiendan
// junto con las carreras de esas áreas que están publicadas.
(() => {
    const { escapar, api } = TLES;
    const formulario = document.getElementById("form-test");
    const error = formulario.querySelector(".test-error");
    const resultado = document.getElementById("resultado");
    const titulo = resultado.querySelector("[data-resultado-titulo]");
    const texto = resultado.querySelector("[data-resultado-texto]");
    const tarjetas = resultado.querySelector("[data-resultado-carreras]");
    const extra = resultado.querySelector("[data-resultado-extra]");

    const PREGUNTAS = ["pregunta1", "pregunta2", "pregunta3"];
    const AREAS = {
        "Ciencia": { icono: "imagenes/icons/planta.svg", texto: "Te atrae investigar cómo funciona el mundo y descubrir nuevas respuestas." },
        "Tecnología": { icono: "imagenes/icons/pc.svg", texto: "Te motiva diseñar herramientas digitales y crear soluciones con tecnología." },
        "Ingeniería": { icono: "imagenes/icons/cuaderno.svg", texto: "Disfrutas construir, diseñar y mejorar sistemas, productos y procesos." },
        "Matemáticas": { icono: "imagenes/icons/matematicas.svg", texto: "Te gusta usar el razonamiento y los datos para resolver problemas." }
    };

    // Las carreras se piden una sola vez y se reutilizan en cada intento
    let carreras = null;
    const obtenerCarreras = async () => (carreras ??= (await api("carreras")).filter(c => c.estado === "publicada"));

    const unirConY = lista => lista.length > 1 ? `${lista.slice(0, -1).join(", ")} y ${lista.at(-1)}` : lista[0];

    function validar() {
        const faltan = PREGUNTAS.filter(p => !formulario.querySelector(`input[name="${p}"]:checked`));
        if (!faltan.length) {
            error.hidden = true;
            return true;
        }
        const numeros = faltan.map(p => p.replace("pregunta", ""));
        error.textContent = faltan.length === 1
            ? `Te falta responder la pregunta ${numeros[0]}.`
            : `Te faltan responder las preguntas ${unirConY(numeros)}.`;
        error.hidden = false;
        formulario.querySelector(`input[name="${faltan[0]}"]`).focus();
        return false;
    }

    function calcularPuntajes() {
        const puntajes = Object.fromEntries(Object.keys(AREAS).map(a => [a, 0]));
        PREGUNTAS.forEach(p => { puntajes[formulario.querySelector(`input[name="${p}"]:checked`).value]++; });
        return Object.entries(puntajes).sort((a, b) => b[1] - a[1]);
    }

    function tarjetaCarrera(c) {
        return `
            <article class="tarjeta">
                <img class="tarjeta-icono" src="${AREAS[c.area].icono}" alt="">
                <p class="etiqueta">${escapar(c.area.toUpperCase())}</p>
                <h3>${escapar(c.nombre)}</h3>
                <p>${escapar(c.descripcion)}</p>
                <a class="tarjeta-enlace" href="carrera.html?id=${encodeURIComponent(c.id)}">Conocer carrera →</a>
            </article>`;
    }

    async function mostrarResultado() {
        const ordenados = calcularPuntajes();
        const maximo = ordenados[0][1];
        const principales = ordenados.filter(([, p]) => p === maximo).map(([a]) => a);
        const secundarias = ordenados.filter(([a, p]) => p > 0 && !principales.includes(a)).map(([a]) => a);

        titulo.textContent = principales.length === 1
            ? `Tu área con más afinidad es ${principales[0]}`
            : `Tus intereses se reparten entre ${unirConY(principales)}`;
        texto.textContent = principales.length === 1
            ? `${AREAS[principales[0]].texto} Elegiste opciones de esta área en ${maximo} de ${PREGUNTAS.length} preguntas.`
            : "Tienes intereses variados, ¡y eso también es una fortaleza! Estas carreras combinan lo que más te gusta.";
        tarjetas.innerHTML = `<p class="test-resultado-extra">Buscando carreras para ti…</p>`;
        resultado.hidden = false;
        resultado.focus();
        resultado.scrollIntoView({ behavior: "smooth", block: "start" });

        try {
            const lista = await obtenerCarreras();
            let recomendadas = lista.filter(c => principales.includes(c.area));
            // Si hay pocas carreras del área principal, se suman las del área que le sigue
            if (recomendadas.length < 3) recomendadas = recomendadas.concat(lista.filter(c => secundarias.includes(c.area)));
            recomendadas = recomendadas.slice(0, 6);
            tarjetas.innerHTML = recomendadas.length
                ? recomendadas.map(tarjetaCarrera).join("")
                : `<p class="test-resultado-extra">Pronto agregaremos carreras de esta área. Mientras tanto, <a class="tarjeta-enlace" href="carreras.html">explora todas las carreras</a>.</p>`;
        } catch (e) {
            tarjetas.innerHTML = `<p class="test-resultado-extra">${escapar(e.message)}</p>`;
        }

        const otras = secundarias.length ? secundarias : Object.keys(AREAS).filter(a => !principales.includes(a));
        extra.innerHTML = `También podrías explorar ${otras.map(a => `<a class="tarjeta-enlace" href="carreras.html?filtro=${encodeURIComponent(a)}">${a}</a>`).join(", ")}. ` +
            `Y para dar tus primeros pasos, revisa las <a class="tarjeta-enlace" href="explora-comienza.html">becas, cursos y concursos</a> disponibles.`;
    }

    formulario.addEventListener("submit", evento => {
        evento.preventDefault();
        if (validar()) mostrarResultado();
    });

    // Al responder, desaparece el aviso de preguntas pendientes
    formulario.addEventListener("change", () => { if (!error.hidden) validar(); });

    formulario.addEventListener("reset", () => {
        error.hidden = true;
        resultado.hidden = true;
    });
})();
