import { MongoClient } from "mongodb"

const { MONGO_URI, DB_NAME = "barriopoli" } = process.env

if (!MONGO_URI) throw new Error("Falta la variable de entorno MONGO_URI (en local, en back/.env)")

const client = new MongoClient(MONGO_URI)

export const db = client.db(DB_NAME)
