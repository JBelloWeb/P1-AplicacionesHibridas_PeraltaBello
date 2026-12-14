import "dotenv/config"
import { db } from "../services/db.js"

const prefijo = /^E2E /
const emailPrueba = /^e2e\+.*@barriopoli\.test$/

const clientes = await db.collection("clientes").find({ nombre: prefijo }, { projection: { _id: 1 } }).toArray()
const idsClientes = clientes.map((c) => c._id)

const liberados = await db.collection("barrios").updateMany(
    { clienteId: { $in: idsClientes } },
    { $unset: { clienteId: "" } }
)
const barrios = await db.collection("barrios").deleteMany({ nombre: prefijo })
const borradosClientes = await db.collection("clientes").deleteMany({ _id: { $in: idsClientes } })
const usuarios = await db.collection("usuarios").deleteMany({ email: emailPrueba })

console.log(
    `Datos de prueba borrados: ${barrios.deletedCount} barrios, ${borradosClientes.deletedCount} clientes, ` +
    `${usuarios.deletedCount} usuarios (${liberados.modifiedCount} barrios liberados).`
)
process.exit(0)
