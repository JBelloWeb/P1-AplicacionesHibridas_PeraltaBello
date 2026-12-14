import { ObjectId } from "mongodb"
import { db } from "./db.js"
import { noEncontrado } from "./errors.js"

const barrios = db.collection("barrios")
const clientes = db.collection("clientes")

const ACTIVO = { eliminado: { $ne: true } }

// sentido 1 = ascendente: "antigüedad" muestra primero el barrio fundado hace más tiempo
// (el año más chico). Habitantes y superficie, de mayor a menor.
const ORDENES = {
    antiguedad: { campo: "antiguedad_anio", sentido: 1 },
    habitantes: { campo: "cantidad_habitantes", sentido: -1 },
    superficie: { campo: "superficie_km2", sentido: -1 }
}

function escapeRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

const VARIANTES = { a: "aáàä", e: "eéèë", i: "iíìï", o: "oóòö", u: "uúùü", n: "nñ" }

// "nunez" encuentra "Núñez": se le sacan los acentos a lo buscado y cada vocal (y la n)
// se convierte en una clase con todas sus variantes. Las mayúsculas las resuelve la opción "i".
function regexSinAcentos(texto) {
    const base = String(texto).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    return escapeRegex(base).replace(/[aeioun]/g, (letra) => `[${VARIANTES[letra]}]`)
}

export async function getBarrios(filtros = {}) {
    const filter = filtros.eliminado === "true" ? { eliminado: true } : { ...ACTIVO }

    if (filtros.comuna) filter.comuna = filtros.comuna
    if (filtros.q) filter.nombre = { $regex: regexSinAcentos(filtros.q), $options: "i" }
    if (filtros.linea) {
        filter.$or = [
            { "transporte_publico.subtes": filtros.linea },
            { "transporte_publico.trenes": filtros.linea },
            { "transporte_publico.colectivos_principales": filtros.linea }
        ]
    }

    const orden = ORDENES[filtros.orden]
    if (!orden) return barrios.find(filter).sort({ nombre: 1 }).toArray()

    // En orden ascendente Mongo pone primero los documentos sin el campo; con
    // _sinDato se mandan siempre al final, sea cual sea el sentido.
    return barrios
        .aggregate([
            { $match: filter },
            { $addFields: { _sinDato: { $not: [{ $isNumber: `$${orden.campo}` }] } } },
            { $sort: { _sinDato: 1, [orden.campo]: orden.sentido, nombre: 1 } },
            { $project: { _sinDato: 0 } }
        ])
        .toArray()
}

export async function getLineasTransporte() {
    const [subtes, trenes, colectivos] = await Promise.all([
        barrios.distinct("transporte_publico.subtes", ACTIVO),
        barrios.distinct("transporte_publico.trenes", ACTIVO),
        barrios.distinct("transporte_publico.colectivos_principales", ACTIVO)
    ])
    const porNumero = (a, b) => a.localeCompare(b, "es", { numeric: true })
    return {
        subtes: subtes.sort(porNumero),
        trenes: trenes.sort(porNumero),
        colectivos: colectivos.sort(porNumero)
    }
}

export async function getBarrioById(id) {
    const barrio = await barrios.findOne({ _id: new ObjectId(id) })
    if (!barrio) throw noEncontrado("Barrio")
    if (barrio.clienteId) {
        barrio.cliente = await clientes.findOne({ _id: barrio.clienteId }, { projection: { nombre: 1, foto: 1 } })
    }
    return barrio
}

export async function saveBarrio(datos) {
    const barrio = { ...datos, creadoEn: new Date() }
    const result = await barrios.insertOne(barrio)
    return { ...barrio, _id: result.insertedId }
}

export async function replaceBarrio(id, datos) {
    const _id = new ObjectId(id)
    const existente = await barrios.findOne({ _id })
    if (!existente) throw noEncontrado("Barrio")

    const reemplazo = { ...datos, actualizadoEn: new Date() }
    if (existente.creadoEn) reemplazo.creadoEn = existente.creadoEn
    if (existente.eliminado !== undefined) reemplazo.eliminado = existente.eliminado
    if (existente.clienteId) reemplazo.clienteId = existente.clienteId

    await barrios.replaceOne({ _id }, reemplazo)
    return { _id, ...reemplazo }
}

export async function updateBarrio(id, datos) {
    const { transporte_publico, ...resto } = datos
    const cambios = { ...resto, actualizadoEn: new Date() }
    for (const [clave, valor] of Object.entries(transporte_publico ?? {})) {
        cambios[`transporte_publico.${clave}`] = valor
    }

    const barrio = await barrios.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: cambios },
        { returnDocument: "after" }
    )
    if (!barrio) throw noEncontrado("Barrio")
    return barrio
}

async function setEliminado(id, eliminado) {
    const barrio = await barrios.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { eliminado, actualizadoEn: new Date() } },
        { returnDocument: "after" }
    )
    if (!barrio) throw noEncontrado("Barrio")
    return barrio
}

export const desactivarBarrio = (id) => setEliminado(id, true)
export const activarBarrio = (id) => setEliminado(id, false)
