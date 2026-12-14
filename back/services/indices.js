import { db } from "./db.js"

const INDICES = [
    { coleccion: "usuarios", clave: { email: 1 }, opciones: { unique: true } },
    { coleccion: "barrios", clave: { comuna: 1 } },
    { coleccion: "barrios", clave: { clienteId: 1 } }
]

export async function crearIndices() {
    for (const { coleccion, clave, opciones } of INDICES) {
        try {
            await db.collection(coleccion).createIndex(clave, opciones)
        } catch (error) {
            console.error(`No se pudo crear el índice ${JSON.stringify(clave)} en ${coleccion}:`, error.message)
        }
    }
}
