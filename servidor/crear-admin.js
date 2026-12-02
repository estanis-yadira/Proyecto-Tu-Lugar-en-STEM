// Crea una cuenta de administradora o cambia su contraseña.
// Uso: npm run crear-admin -- correo@ejemplo.com "NuevaClave" "Nombre opcional"
const { guardarUsuaria } = require("./sesiones");

const [correo, clave, nombre] = process.argv.slice(2);

if (!correo || !clave) {
    console.log('Uso: npm run crear-admin -- correo@ejemplo.com "NuevaClave" "Nombre opcional"');
    process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    console.log("El correo no es válido.");
    process.exit(1);
}
if (clave.length < 8) {
    console.log("La contraseña debe tener al menos 8 caracteres.");
    process.exit(1);
}

guardarUsuaria({ correo, clave, nombre });
console.log(`Cuenta guardada para ${correo.toLowerCase()}. Ya puede iniciar sesión en /admin/login.html`);
