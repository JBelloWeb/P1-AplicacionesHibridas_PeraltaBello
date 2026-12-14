import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { ObjectId } from "mongodb"
import { db } from "./db.js"
import { HttpError, noEncontrado } from "./errors.js"

const usuarios = db.collection("usuarios")
const SIN_PASSWORD = { projection: { password: 0 } }

function sinPassword({ password, ...usuario }) {
    return usuario
}

export async function registrar({ nombre, email, password }, rol = "user") {
    const existe = await usuarios.findOne({ email })
    if (existe) throw new HttpError(409, "Ya existe una cuenta con ese email")

    const usuario = {
        nombre,
        email,
        password: await bcrypt.hash(password, 10),
        rol,
        creadoEn: new Date()
    }
    const result = await usuarios.insertOne(usuario)
    return sinPassword({ ...usuario, _id: result.insertedId })
}

export async function login({ email, password }) {
    const usuario = await usuarios.findOne({ email })
    const valido = usuario && (await bcrypt.compare(password, usuario.password))
    if (!valido) throw new HttpError(401, "Email o contraseña incorrectos")

    const datos = {
        _id: usuario._id.toString(),
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol
    }
    const token = jwt.sign(datos, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES ?? "2h"
    })
    return { ...datos, token }
}

export async function getUsuarios() {
    return usuarios.find({}, SIN_PASSWORD).sort({ creadoEn: -1 }).toArray()
}

export async function getUsuarioById(id) {
    const usuario = await usuarios.findOne({ _id: new ObjectId(id) }, SIN_PASSWORD)
    if (!usuario) throw noEncontrado("Usuario")
    return usuario
}

export async function getSesion(id) {
    if (!ObjectId.isValid(id)) return null
    return usuarios.findOne({ _id: new ObjectId(id) }, { projection: { nombre: 1, email: 1, rol: 1 } })
}

export async function getUsuarioByEmail(email) {
    return usuarios.findOne({ email }, SIN_PASSWORD)
}

export async function setRol(email, rol) {
    await usuarios.updateOne({ email }, { $set: { rol, actualizadoEn: new Date() } })
}

export async function updatePerfil(id, { nombre }) {
    const usuario = await usuarios.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { nombre, actualizadoEn: new Date() } },
        { returnDocument: "after", ...SIN_PASSWORD }
    )
    if (!usuario) throw noEncontrado("Usuario")
    return usuario
}

export async function cambiarPassword(id, { actual, password }) {
    const _id = new ObjectId(id)
    const usuario = await usuarios.findOne({ _id })
    if (!usuario) throw noEncontrado("Usuario")

    const valido = await bcrypt.compare(actual, usuario.password)
    if (!valido) throw new HttpError(400, "La contraseña actual es incorrecta")

    await usuarios.updateOne(
        { _id },
        { $set: { password: await bcrypt.hash(password, 10), actualizadoEn: new Date() } }
    )
}

function noSobreUnoMismo(id, solicitanteId, accion) {
    if (id === solicitanteId) throw new HttpError(409, `No podés ${accion} tu propia cuenta`)
}

export async function setRolById(id, rol, solicitanteId) {
    noSobreUnoMismo(id, solicitanteId, "cambiar el rol de")
    const usuario = await usuarios.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { rol, actualizadoEn: new Date() } },
        { returnDocument: "after", ...SIN_PASSWORD }
    )
    if (!usuario) throw noEncontrado("Usuario")
    return usuario
}

export async function deleteUsuario(id, solicitanteId) {
    noSobreUnoMismo(id, solicitanteId, "borrar")
    const usuario = await usuarios.findOneAndDelete({ _id: new ObjectId(id) }, SIN_PASSWORD)
    if (!usuario) throw noEncontrado("Usuario")
    return usuario
}

export async function contarPorRol() {
    const grupos = await usuarios.aggregate([{ $group: { _id: "$rol", cantidad: { $sum: 1 } } }]).toArray()
    const porRol = Object.fromEntries(grupos.map((g) => [g._id, g.cantidad]))
    return {
        total: grupos.reduce((suma, g) => suma + g.cantidad, 0),
        admin: porRol.admin ?? 0,
        user: porRol.user ?? 0
    }
}
