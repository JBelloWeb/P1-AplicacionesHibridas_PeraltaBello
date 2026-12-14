import "dotenv/config"
import express from "express"
import cors from "cors"
import barriosApiRoutes from "./api/routes/barrios.routes.js"
import clientesApiRoutes from "./api/routes/clientes.routes.js"
import usuariosApiRoutes from "./api/routes/usuarios.routes.js"
import resumenApiRoutes from "./api/routes/resumen.routes.js"
import { crearIndices } from "./services/indices.js"

for (const variable of ["MONGO_URI", "JWT_SECRET"]) {
    if (!process.env[variable]) throw new Error(`Falta la variable de entorno ${variable}`)
}

const app = express()
const PORT = process.env.PORT ?? 3333

// Solo el front propio puede llamar a la API desde un navegador. En producción
// CORS_ORIGIN lista los dominios de Firebase separados por coma.
const ORIGENES = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((origen) => origen.trim())
    .filter(Boolean)

app.use(cors({ origin: ORIGENES }))
app.use(express.json())

// Health check de Render: no toca la base, responde aunque Atlas tarde.
app.get("/api/salud", (req, res) => {
    res.status(200).json({ estado: "ok" })
})

app.use(barriosApiRoutes)
app.use(clientesApiRoutes)
app.use(usuariosApiRoutes)
app.use(resumenApiRoutes)

app.use((req, res) => {
    res.status(404).json({ message: "Recurso no encontrado" })
})

app.use((error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ message: "El cuerpo de la petición no es un JSON válido" })
    }
    console.error(error)
    res.status(500).json({ message: "Error interno del servidor" })
})

app.listen(PORT, () => {
    console.log(`API Barriopoli escuchando en el puerto ${PORT} (/api)`)
    console.log(`CORS permitido para: ${ORIGENES.join(", ")}`)
})

crearIndices()
