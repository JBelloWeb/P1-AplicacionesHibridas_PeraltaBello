import { Router } from "express"
import * as usuarioController from "../controllers/usuarios.controller.js"
import { validate } from "../../middlewares/validate.js"
import { validateObjectId } from "../../middlewares/objectId.validate.js"
import { validateToken, validateRol } from "../../middlewares/auth.validate.js"
import {
    registroSchema,
    loginSchema,
    perfilSchema,
    cambioPasswordSchema,
    rolSchema
} from "../../schemas/usuarios.js"

const router = Router()

const conSesion = [validateToken, validateRol(["user", "admin"])]
const soloAdmin = [validateToken, validateRol(["admin"])]
const idUsuario = validateObjectId("id")

router.post("/api/auth/registro", validate(registroSchema), usuarioController.registro)
router.post("/api/auth/login", validate(loginSchema), usuarioController.login)

router.get("/api/usuarios/yo", conSesion, usuarioController.getPerfil)
router.patch("/api/usuarios/yo", conSesion, validate(perfilSchema), usuarioController.updatePerfil)
router.patch("/api/usuarios/yo/password", conSesion, validate(cambioPasswordSchema), usuarioController.cambiarPassword)

router.get("/api/usuarios", soloAdmin, usuarioController.getUsuarios)
router.get("/api/usuarios/:id", soloAdmin, idUsuario, usuarioController.getUsuarioById)
router.patch("/api/usuarios/:id", soloAdmin, idUsuario, validate(rolSchema), usuarioController.setRol)
router.delete("/api/usuarios/:id", soloAdmin, idUsuario, usuarioController.deleteUsuario)

export default router
