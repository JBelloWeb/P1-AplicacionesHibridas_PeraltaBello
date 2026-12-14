import { Router } from "express"
import * as resumenController from "../controllers/resumen.controller.js"
import { validateToken, validateRol } from "../../middlewares/auth.validate.js"

const router = Router()

router.get("/api/resumen", validateToken, validateRol(["admin"]), resumenController.getResumen)

export default router
