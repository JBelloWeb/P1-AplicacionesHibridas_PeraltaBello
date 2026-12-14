import jwt from "jsonwebtoken"
import { getSesion } from "../services/usuarios.service.js"

export async function validateToken(req, res, next) {
    const [tipo, token] = (req.headers.authorization ?? "").split(" ")
    if (tipo !== "Bearer" || !token) {
        return res.status(401).json({ message: "Falta el token de acceso" })
    }

    let payload
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
        return res.status(401).json({ message: "Token inválido o vencido" })
    }

    try {
        const usuario = await getSesion(payload._id)
        if (!usuario) return res.status(401).json({ message: "La cuenta ya no existe" })
        req.usuario = { ...usuario, _id: usuario._id.toString() }
        next()
    } catch (error) {
        next(error)
    }
}

export function validateRol(roles) {
    return (req, res, next) => {
        if (roles.includes(req.usuario?.rol)) return next()
        res.status(403).json({ message: "No tenés permisos para esta acción" })
    }
}
