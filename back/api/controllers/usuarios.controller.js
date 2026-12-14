import * as usuarioService from "../../services/usuarios.service.js"
import { responderError } from "./responder.js"

export async function registro(req, res) {
    try {
        const usuario = await usuarioService.registrar(req.body)
        res.status(201).json(usuario)
    } catch (error) {
        responderError(res, error)
    }
}

export async function login(req, res) {
    try {
        const sesion = await usuarioService.login(req.body)
        res.status(200).json(sesion)
    } catch (error) {
        responderError(res, error)
    }
}

export async function getUsuarios(req, res) {
    try {
        const usuarios = await usuarioService.getUsuarios()
        res.status(200).json(usuarios)
    } catch (error) {
        responderError(res, error)
    }
}

export async function getUsuarioById(req, res) {
    try {
        const usuario = await usuarioService.getUsuarioById(req.params.id)
        res.status(200).json(usuario)
    } catch (error) {
        responderError(res, error)
    }
}

export async function setRol(req, res) {
    try {
        const usuario = await usuarioService.setRolById(req.params.id, req.body.rol, req.usuario._id)
        res.status(200).json(usuario)
    } catch (error) {
        responderError(res, error)
    }
}

export async function deleteUsuario(req, res) {
    try {
        const usuario = await usuarioService.deleteUsuario(req.params.id, req.usuario._id)
        res.status(200).json(usuario)
    } catch (error) {
        responderError(res, error)
    }
}

export async function getPerfil(req, res) {
    try {
        const usuario = await usuarioService.getUsuarioById(req.usuario._id)
        res.status(200).json(usuario)
    } catch (error) {
        responderError(res, error)
    }
}

export async function updatePerfil(req, res) {
    try {
        const usuario = await usuarioService.updatePerfil(req.usuario._id, req.body)
        res.status(200).json(usuario)
    } catch (error) {
        responderError(res, error)
    }
}

export async function cambiarPassword(req, res) {
    try {
        await usuarioService.cambiarPassword(req.usuario._id, req.body)
        res.status(200).json({ message: "Contraseña actualizada" })
    } catch (error) {
        responderError(res, error)
    }
}
