import { db } from "./db.js"
import { contarPorRol } from "./usuarios.service.js"

const barrios = db.collection("barrios")
const clientes = db.collection("clientes")

export async function getResumen() {
    const [activos, desactivados, totalClientes, clientesConBarrios, usuarios] = await Promise.all([
        barrios.countDocuments({ eliminado: { $ne: true } }),
        barrios.countDocuments({ eliminado: true }),
        clientes.countDocuments(),
        barrios.distinct("clienteId", { eliminado: { $ne: true }, clienteId: { $exists: true } }),
        contarPorRol()
    ])

    return {
        barrios: { activos, desactivados, total: activos + desactivados },
        clientes: { total: totalClientes, conBarrios: clientesConBarrios.length },
        usuarios
    }
}
