import * as resumenService from "../../services/resumen.service.js"
import { responderError } from "./responder.js"

export async function getResumen(req, res) {
    try {
        const resumen = await resumenService.getResumen()
        res.status(200).json(resumen)
    } catch (error) {
        responderError(res, error)
    }
}
