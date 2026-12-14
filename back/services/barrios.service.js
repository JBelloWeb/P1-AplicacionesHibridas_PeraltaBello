import { ObjectId } from "mongodb"
import { db } from "./db.js"
import { noEncontrado } from "./errors.js"

const barrios = db.collection("barrios")
const clientes = db.collection("clientes")

const ACTIVO = { eliminado: { $ne: true } }

const ORDEN_MAP = {
    antiguedad: "antiguedad_anio",
    habitantes: "cantidad_habitantes",
    superficie: "superficie_km2"
}

function escapeRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export async function getBarrios(filtros = {}) {
    const filter = filtros.eliminado === "true" ? { eliminado: true } : { ...ACTIVO }

    if (filtros.comuna) filter.comuna = filtros.comuna
    if (filtros.q) filter.nombre = { $regex: escapeRegex(filtros.q), $options: "i" }
    if (filtros.linea) {
        filter.$or = [
            { "transporte_publico.subtes": filtros.linea },
            { "transporte_publico.trenes": filtros.linea },
            { "transporte_publico.colectivos_principales": filtros.linea }
        ]
    }

    const campoOrden = ORDEN_MAP[filtros.orden]
    const sort = campoOrden ? { [campoOrden]: -1 } : { nombre: 1 }

    return barrios.find(filter).sort(sort).toArray()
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
