// Lectura y escritura de los archivos JSON de la carpeta /data.
// Las escrituras se hacen en cola y de forma atómica (archivo temporal + renombrar)
// para que un fallo a mitad de camino nunca deje un JSON corrupto.
const fs = require("fs/promises");
const path = require("path");

const CARPETA_DATOS = path.join(__dirname, "..", "data");

// Cada colección vive en su propio archivo y bajo una clave con su mismo nombre
const COLECCIONES = ["carreras", "historias", "oportunidades"];

const colas = new Map();

function rutaDe(coleccion) {
    return path.join(CARPETA_DATOS, `${coleccion}.json`);
}

async function leerArchivo(coleccion) {
    const texto = await fs.readFile(rutaDe(coleccion), "utf8");
    return JSON.parse(texto);
}

async function leer(coleccion) {
    const contenido = await leerArchivo(coleccion);
    return contenido[coleccion] || [];
}

// Ejecuta las modificaciones de una misma colección una detrás de otra
function enCola(coleccion, tarea) {
    const anterior = colas.get(coleccion) || Promise.resolve();
    const siguiente = anterior.catch(() => {}).then(tarea);
    colas.set(coleccion, siguiente);
    return siguiente;
}

// Recibe una función que modifica la lista y guarda el resultado
function modificar(coleccion, cambio) {
    return enCola(coleccion, async () => {
        const contenido = await leerArchivo(coleccion);
        const lista = contenido[coleccion] || [];
        const resultado = await cambio(lista);
        contenido[coleccion] = lista;
        const destino = rutaDe(coleccion);
        const temporal = `${destino}.${process.pid}.tmp`;
        await fs.writeFile(temporal, JSON.stringify(contenido, null, 2) + "\n", "utf8");
        await fs.rename(temporal, destino);
        return resultado;
    });
}

module.exports = { COLECCIONES, leer, modificar };
