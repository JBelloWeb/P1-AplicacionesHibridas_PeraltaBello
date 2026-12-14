import "dotenv/config"
import { db } from "../services/db.js"

const desdeElId = [{ $set: { creadoEn: { $toDate: "$_id" } } }]

for (const nombre of ["barrios", "clientes", "usuarios"]) {
    const result = await db.collection(nombre).updateMany({ creadoEn: { $exists: false } }, desdeElId)
    console.log(`${nombre}: ${result.modifiedCount} documentos con creadoEn completado`)
}
process.exit(0)
