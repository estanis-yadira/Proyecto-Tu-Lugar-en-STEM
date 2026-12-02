// Formularios del panel: crear y editar carreras, historias y oportunidades.
// El mismo formulario sirve para ambos casos: si la dirección trae ?id=, se carga ese registro.
(() => {
    const { api, parametro, iniciales } = TLES;
    const { manejarError, avisarAlLlegar, SECCIONES, irAlLogin } = Panel;

    const coleccion = document.body.dataset.coleccion;
    const form = document.querySelector("[data-formulario]");
    const alerta = form.querySelector(".alerta-form");
    const botonGuardar = form.querySelector("[data-boton-guardar]");

    // Relación entre los campos del formulario (name) y el JSON (ruta)
    const CONFIG = {
        carreras: {
            singular: "carrera", nueva: "Nueva carrera", editar: "Editar carrera", lista: "carreras.html",
            campos: { area: "area", nombre: "nombre", descripcion: "descripcion", altImagen: "altImagen", resumen: "detalle.resumen", queEs: "detalle.queEs", estado: "estado" },
            imagenes: { imagen: "imagen" },
            pares: [["habilidadTitulo", "habilidadDescripcion", "detalle.habilidades"], ["tareaTitulo", "tareaDescripcion", "detalle.queHace"], ["campoTitulo", "campoDescripcion", "detalle.campoLaboral"]],
            textos: {}
        },
        historias: {
            singular: "historia", nueva: "Nueva historia", editar: "Editar historia", lista: "historias.html",
            campos: {
                tipo: "tipo", nombre: "nombre", area: "area", especialidad: "especialidad", pais: "pais", epoca: "epoca",
                cargoActual: "cargoActual", perfil: "perfil", consejo: "consejo", autorizacion: "autorizacion", resumen: "resumen",
                introduccion: "detalle.introduccion", tituloHistoria: "detalle.titulo", historia: "detalle.historia", desafios: "detalle.desafios",
                video: "detalle.video.url", creditos: "detalle.video.creditos", estado: "estado"
            },
            imagenes: { imagen: "imagen" },
            pares: [],
            textos: { aportes: "detalle.aportes" }
        },
        oportunidades: {
            singular: "oportunidad", nueva: "Nueva oportunidad", editar: "Editar oportunidad", lista: "oportunidades.html",
            campos: {
                categoria: "categoria", titulo: "titulo", organizacion: "organizacion", area: "area", descripcion: "descripcion", publico: "publico",
                nivel: "nivel", duracion: "duracion", costo: "costo", certificacion: "certificacion", detalleDescripcion: "detalle.descripcion",
                modalidad: "modalidad", ubicacion: "ubicacion", fechaInicio: "fechaInicio", fechaLimite: "fechaLimite", permanente: "permanente",
                enlace: "enlace", estado: "estado"
            },
            imagenes: { banner: "banner" },
            pares: [["beneficioTitulo", "beneficioDescripcion", "detalle.beneficios"]],
            textos: { requisitos: "detalle.requisitos" }
        }
    };
    const cfg = CONFIG[coleccion];
    const id = parametro("id");
    let original = null;

    // ---------- Rutas tipo "detalle.video.url" ----------
    const leerRuta = (obj, ruta) => ruta.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
    function escribirRuta(obj, ruta, valor) {
        const claves = ruta.split(".");
        const ultima = claves.pop();
        const destino = claves.reduce((o, k) => (o[k] = o[k] && typeof o[k] === "object" ? o[k] : {}), obj);
        destino[ultima] = valor;
    }

    // ---------- Leer y escribir campos ----------
    const elementos = nombre => [...form.querySelectorAll(`[name="${nombre}"]`)];

    function valorDe(nombre) {
        const [primero] = elementos(nombre);
        if (!primero) return undefined;
        if (primero.type === "radio") return (form.querySelector(`[name="${nombre}"]:checked`) || {}).value || "";
        if (primero.type === "checkbox") return primero.checked;
        return primero.value.trim();
    }

    function asignar(nombre, valor) {
        const lista = elementos(nombre);
        if (!lista.length) return;
        const primero = lista[0];
        if (primero.type === "radio") {
            if (valor) lista.forEach(r => { r.checked = r.value === valor; });
        } else if (primero.type === "checkbox") {
            primero.checked = Boolean(valor);
        } else if (primero.tagName === "SELECT") {
            if ([...primero.options].some(o => (o.value || o.text) === valor)) primero.value = valor;
        } else {
            primero.value = valor ?? "";
        }
    }

    // ---------- Listas que se pueden ampliar (aportes, requisitos…) ----------
    const MAX_FILAS = 10;
    function botonAgregarDe(lista) {
        const siguiente = lista.nextElementSibling;
        return siguiente && siguiente.classList.contains("boton-agregar") ? siguiente : null;
    }

    function agregarFila(lista) {
        const filas = lista.querySelectorAll(":scope > li");
        if (filas.length >= MAX_FILAS) return null;
        const nueva = filas[filas.length - 1].cloneNode(true);
        const n = filas.length + 1;
        nueva.querySelectorAll("input").forEach(input => {
            input.value = "";
            const idNuevo = input.id.replace(/-\d+(-desc)?$/, `-${n}$1`);
            const etiqueta = nueva.querySelector(`label[for="${input.id}"]`);
            if (etiqueta) {
                etiqueta.htmlFor = idNuevo;
                etiqueta.textContent = etiqueta.textContent.replace(/\d+/, n);
            }
            input.id = idNuevo;
        });
        const numero = nueva.querySelector(".numero");
        if (numero && /\d/.test(numero.textContent)) numero.textContent = n;
        lista.appendChild(nueva);
        const boton = botonAgregarDe(lista);
        if (boton) boton.disabled = n >= MAX_FILAS;
        return nueva;
    }

    form.querySelectorAll(".boton-agregar").forEach(boton => boton.addEventListener("click", () => {
        const lista = boton.previousElementSibling;
        const fila = agregarFila(lista);
        if (fila) fila.querySelector("input").focus();
    }));

    // Asegura que existan suficientes filas para los datos guardados
    function asegurarFilas(nombre, cantidad) {
        const [input] = elementos(nombre);
        if (!input) return;
        const lista = input.closest(".lista-campos");
        while (lista && botonAgregarDe(lista) && elementos(nombre).length < cantidad && agregarFila(lista));
    }

    // ---------- Imágenes ----------
    const TIPOS = ["image/svg+xml", "image/png", "image/jpeg", "image/webp"];
    const archivosNuevos = {};

    function mostrarArchivo(input, texto) {
        const etiqueta = input.closest(".zona-archivo").querySelector("[data-archivo-actual]");
        etiqueta.textContent = texto;
        etiqueta.hidden = !texto;
    }

    Object.keys(cfg.imagenes).forEach(nombre => {
        const [input] = elementos(nombre);
        if (!input) return;
        const zona = input.closest(".zona-archivo");
        input.addEventListener("change", () => {
            const archivo = input.files[0];
            if (!archivo) return;
            if (!TIPOS.includes(archivo.type)) {
                input.value = "";
                return mostrarError("Elige una imagen SVG, PNG, JPG o WEBP.");
            }
            if (archivo.size > 3 * 1024 * 1024) {
                input.value = "";
                return mostrarError("La imagen pesa más de 3 MB. Elige una más liviana.");
            }
            archivosNuevos[nombre] = archivo;
            mostrarArchivo(input, `Imagen elegida: ${archivo.name}`);
            actualizarVistaPrevia();
        });
        // Arrastrar y soltar sobre la zona
        ["dragenter", "dragover"].forEach(tipo => zona.addEventListener(tipo, evento => {
            evento.preventDefault();
            zona.classList.add("arrastrando");
        }));
        ["dragleave", "drop"].forEach(tipo => zona.addEventListener(tipo, () => zona.classList.remove("arrastrando")));
        zona.addEventListener("drop", evento => {
            evento.preventDefault();
            if (!evento.dataTransfer.files.length) return;
            input.files = evento.dataTransfer.files;
            input.dispatchEvent(new Event("change"));
        });
    });

    const leerComoDataURL = archivo => new Promise((resolver, rechazar) => {
        const lector = new FileReader();
        lector.onload = () => resolver(lector.result);
        lector.onerror = () => rechazar(new Error("No se pudo leer la imagen."));
        lector.readAsDataURL(archivo);
    });

    async function subirImagenes(datos) {
        for (const [nombre, ruta] of Object.entries(cfg.imagenes)) {
            const archivo = archivosNuevos[nombre];
            if (!archivo) continue;
            const respuesta = await api("imagenes", { metodo: "POST", datos: { nombre: archivo.name, datos: await leerComoDataURL(archivo) } });
            escribirRuta(datos, ruta, respuesta.ruta);
        }
    }

    // ---------- Vista previa ----------
    const previa = document.querySelector(".tarjeta-previa");
    const textosIniciales = previa && {
        titulo: previa.querySelector("h3").textContent,
        etiqueta: previa.querySelector(".etiqueta-previa").textContent,
        texto: previa.querySelector("p:not(.etiqueta-previa)").textContent
    };
    const ICONOS_CATEGORIA = {
        Becas: "beca.svg", Cursos: "curso.svg", Concursos: "trofeo.svg", Eventos: "eventos.svg", Comunidades: "comunidades.svg"
    };
    const urlsTemporales = {};
    function imagenParaPrevia(nombre) {
        if (archivosNuevos[nombre]) {
            URL.revokeObjectURL(urlsTemporales[nombre]);
            urlsTemporales[nombre] = URL.createObjectURL(archivosNuevos[nombre]);
            return urlsTemporales[nombre];
        }
        const guardada = original && leerRuta(original, cfg.imagenes[nombre]);
        return guardada ? `../${guardada}` : "";
    }

    function actualizarVistaPrevia() {
        if (!previa) return;
        const texto = (valor, inicial) => valor || inicial;
        const titulo = previa.querySelector("h3");
        const etiqueta = previa.querySelector(".etiqueta-previa");
        const parrafo = previa.querySelector("p:not(.etiqueta-previa)");
        if (coleccion === "carreras") {
            titulo.textContent = texto(valorDe("nombre"), textosIniciales.titulo);
            etiqueta.textContent = texto(valorDe("area"), textosIniciales.etiqueta);
            parrafo.textContent = texto(valorDe("descripcion"), textosIniciales.texto);
            const img = imagenParaPrevia("imagen");
            if (img) previa.querySelector("img").src = img;
        } else if (coleccion === "historias") {
            titulo.textContent = texto(valorDe("nombre"), textosIniciales.titulo);
            etiqueta.textContent = texto(valorDe("especialidad"), textosIniciales.etiqueta);
            parrafo.textContent = texto(valorDe("resumen"), textosIniciales.texto);
            const retrato = previa.querySelector(".historia-retrato");
            const img = imagenParaPrevia("imagen");
            retrato.textContent = img ? "" : (valorDe("nombre") ? iniciales(valorDe("nombre")) : "?");
            retrato.style.background = img ? `center / cover no-repeat url("${img}")` : "";
        } else {
            titulo.textContent = texto(valorDe("titulo"), textosIniciales.titulo);
            etiqueta.textContent = texto(valorDe("categoria"), textosIniciales.etiqueta);
            parrafo.textContent = texto(valorDe("descripcion"), textosIniciales.texto);
            const categoria = valorDe("categoria");
            if (categoria) previa.querySelector("img").src = `../imagenes/icons/${ICONOS_CATEGORIA[categoria]}`;
        }
    }
    form.addEventListener("input", actualizarVistaPrevia);
    form.addEventListener("change", actualizarVistaPrevia);

    // ---------- Cargar un registro para editarlo ----------
    function llenar(registro) {
        for (const [nombre, ruta] of Object.entries(cfg.campos)) asignar(nombre, leerRuta(registro, ruta));
        for (const [nombreTitulo, nombreDesc, ruta] of cfg.pares) {
            const items = leerRuta(registro, ruta) || [];
            asegurarFilas(nombreTitulo, items.length);
            const titulos = elementos(nombreTitulo), descripciones = elementos(nombreDesc);
            titulos.forEach((input, i) => { input.value = (items[i] || {}).titulo || ""; });
            descripciones.forEach((input, i) => { input.value = (items[i] || {}).descripcion || ""; });
        }
        for (const [nombre, ruta] of Object.entries(cfg.textos)) {
            const items = leerRuta(registro, ruta) || [];
            asegurarFilas(nombre, items.length);
            elementos(nombre).forEach((input, i) => { input.value = items[i] || ""; });
        }
        for (const [nombre, ruta] of Object.entries(cfg.imagenes)) {
            const [input] = elementos(nombre);
            const actual = leerRuta(registro, ruta);
            if (input && actual) mostrarArchivo(input, `Imagen actual: ${actual.split("/").pop()}`);
        }
        actualizarVistaPrevia();
    }

    // ---------- Reunir los datos del formulario ----------
    function reunir() {
        const datos = original ? structuredClone(original) : {};
        delete datos.id;
        delete datos.actualizado;
        for (const [nombre, ruta] of Object.entries(cfg.campos)) {
            const valor = valorDe(nombre);
            if (valor !== undefined) escribirRuta(datos, ruta, valor);
        }
        for (const [nombreTitulo, nombreDesc, ruta] of cfg.pares) {
            const anteriores = leerRuta(datos, ruta) || [];
            const titulos = elementos(nombreTitulo), descripciones = elementos(nombreDesc);
            // Se conservan datos extra de cada elemento (por ejemplo, el ícono de una habilidad)
            const nuevos = titulos.map((input, i) => ({ ...(anteriores[i] || {}), titulo: input.value.trim(), descripcion: (descripciones[i] || {}).value?.trim() || "" }));
            escribirRuta(datos, ruta, nuevos.concat(anteriores.slice(titulos.length)).filter(p => p.titulo));
        }
        for (const [nombre, ruta] of Object.entries(cfg.textos)) {
            escribirRuta(datos, ruta, elementos(nombre).map(i => i.value.trim()).filter(Boolean));
        }
        return datos;
    }

    // ---------- Mensajes de error ----------
    function mostrarError(texto) {
        alerta.textContent = texto;
        alerta.hidden = false;
        alerta.focus();
        alerta.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // ---------- Guardar ----------
    form.addEventListener("submit", async evento => {
        evento.preventDefault();
        alerta.hidden = true;
        if (!form.reportValidity()) return;
        const textoBoton = botonGuardar.textContent;
        botonGuardar.disabled = true;
        botonGuardar.textContent = "Guardando…";
        try {
            const datos = reunir();
            await subirImagenes(datos);
            const guardado = id
                ? await api(`${coleccion}/${encodeURIComponent(id)}`, { metodo: "PUT", datos })
                : await api(coleccion, { metodo: "POST", datos });
            avisarAlLlegar(`Se guardó «${SECCIONES[coleccion].nombre(guardado)}».`);
            location.href = cfg.lista;
        } catch (error) {
            if (error.estado === 401) return irAlLogin();
            mostrarError(error.message);
            botonGuardar.disabled = false;
            botonGuardar.textContent = textoBoton;
        }
    });

    // ---------- Inicio ----------
    if (id) {
        document.querySelectorAll("[data-titulo-form]").forEach(el => { el.textContent = cfg.editar; });
        document.title = `${cfg.editar} · Administración · Tu Lugar en STEM`;
        botonGuardar.textContent = "Guardar cambios";
        botonGuardar.disabled = true;
        api(`${coleccion}/${encodeURIComponent(id)}`)
            .then(registro => {
                original = registro;
                llenar(registro);
                botonGuardar.disabled = false;
            })
            .catch(error => {
                if (error.estado === 401) return irAlLogin();
                mostrarError(error.estado === 404 ? `No encontramos esta ${cfg.singular}. Es posible que se haya eliminado.` : error.message);
                manejarError(error);
            });
    } else {
        actualizarVistaPrevia();
    }
})();
