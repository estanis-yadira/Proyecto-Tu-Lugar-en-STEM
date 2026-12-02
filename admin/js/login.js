// Inicio de sesión del panel
(() => {
    const { api, parametro } = TLES;
    const form = document.getElementById("form-login");
    const alerta = form.querySelector(".alerta-form");
    const boton = form.querySelector("[data-boton-ingresar]");

    // Solo se permite volver a páginas del propio panel
    const siguiente = parametro("siguiente");
    const destino = siguiente && /^\/admin\/[\w\-./?=&%]*$/.test(siguiente) && !siguiente.startsWith("/admin/login") ? siguiente : "index.html";

    function mostrarError(texto, campo) {
        alerta.textContent = texto;
        alerta.hidden = false;
        if (campo) campo.focus();
    }

    form.addEventListener("input", () => { alerta.hidden = true; });

    form.addEventListener("submit", async evento => {
        evento.preventDefault();
        const correo = form.correo.value.trim();
        const clave = form.clave.value;
        if (!correo || !form.correo.checkValidity()) return mostrarError("Escribe un correo electrónico válido.", form.correo);
        if (!clave) return mostrarError("Escribe tu contraseña.", form.clave);

        boton.disabled = true;
        boton.textContent = "Ingresando…";
        try {
            await api("sesion", { metodo: "POST", datos: { correo, clave, recordar: form.recordar.checked } });
            location.href = destino;
        } catch (error) {
            mostrarError(error.message, form.clave);
            form.clave.select();
            boton.disabled = false;
            boton.textContent = "Ingresar";
        }
    });
})();
