import "dotenv/config"
import { execSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { db } from "../services/db.js"

const carpetaBack = join(dirname(fileURLToPath(import.meta.url)), "..")
const API = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 3333}/api`
const marca = Date.now()
const ID_INEXISTENTE = "000000000000000000000000"

const resultados = []
async function caso(nombre, fn) {
    try {
        await fn()
        resultados.push(true)
        console.log(`  ✔ ${nombre}`)
    } catch (err) {
        resultados.push(false)
        console.log(`  ✘ ${nombre}\n      ${err.message}`)
    }
}

function afirmar(condicion, mensaje) {
    if (!condicion) throw new Error(mensaje)
}

async function pedir(metodo, uri, { token, body } = {}) {
    const headers = { "Content-Type": "application/json" }
    if (token) headers.Authorization = `Bearer ${token}`
    const res = await fetch(`${API}${uri}`, {
        method: metodo,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    })
    return { status: res.status, datos: await res.json().catch(() => null) }
}

function esperarStatus(respuesta, esperado) {
    afirmar(
        respuesta.status === esperado,
        `esperaba ${esperado}, llegó ${respuesta.status}: ${JSON.stringify(respuesta.datos)?.slice(0, 160)}`
    )
}

const login = async (email, password) => (await pedir("POST", "/auth/login", { body: { email, password } })).datos?.token

const usuario = { nombre: "E2E Api", email: `e2e+api${marca}@barriopoli.test`, password: "Prueba123!" }
const NUEVA_PASSWORD = "Cambiada456#"
let tokenUser
let tokenAdmin
let idUser
let idAdmin
let idBarrio
let idCliente

try {
    console.log(`\nPruebas de la API (${API})\n`)

    console.log("Perfil propio (/usuarios/yo)")
    await caso("GET /usuarios/yo sin token → 401", async () => {
        esperarStatus(await pedir("GET", "/usuarios/yo"), 401)
    })
    await caso("Registro + login de un user", async () => {
        esperarStatus(await pedir("POST", "/auth/registro", { body: { ...usuario, confirmPassword: usuario.password } }), 201)
        tokenUser = await login(usuario.email, usuario.password)
        afirmar(tokenUser, "no devolvió token")
    })
    await caso("GET /usuarios/yo → 200 sin password", async () => {
        const r = await pedir("GET", "/usuarios/yo", { token: tokenUser })
        esperarStatus(r, 200)
        idUser = r.datos._id
        afirmar(r.datos.email === usuario.email && r.datos.rol === "user", "datos incorrectos")
        afirmar(!("password" in r.datos), "devuelve el hash de la contraseña")
    })
    await caso("PATCH /usuarios/yo con nombre corto → 400 con errores por campo", async () => {
        const r = await pedir("PATCH", "/usuarios/yo", { token: tokenUser, body: { nombre: "ab" } })
        esperarStatus(r, 400)
        afirmar(r.datos.errores?.[0]?.campo === "nombre", "no indica el campo")
    })
    await caso("PATCH /usuarios/yo cambia el nombre e ignora un rol en el body", async () => {
        const r = await pedir("PATCH", "/usuarios/yo", { token: tokenUser, body: { nombre: "E2E Api Editado", rol: "admin" } })
        esperarStatus(r, 200)
        afirmar(r.datos.nombre === "E2E Api Editado", "no cambió el nombre")
        afirmar(r.datos.rol === "user", "se pudo autoasignar admin")
        afirmar(r.datos.actualizadoEn, "falta actualizadoEn")
    })
    await caso("PATCH /usuarios/yo/password con la actual incorrecta → 400", async () => {
        const r = await pedir("PATCH", "/usuarios/yo/password", {
            token: tokenUser,
            body: { actual: "Incorrecta1!", password: NUEVA_PASSWORD, confirmPassword: NUEVA_PASSWORD }
        })
        esperarStatus(r, 400)
    })
    await caso("PATCH /usuarios/yo/password con una nueva débil → 400", async () => {
        const r = await pedir("PATCH", "/usuarios/yo/password", {
            token: tokenUser,
            body: { actual: usuario.password, password: "debil", confirmPassword: "debil" }
        })
        esperarStatus(r, 400)
    })
    await caso("PATCH /usuarios/yo/password igual a la actual → 400", async () => {
        const r = await pedir("PATCH", "/usuarios/yo/password", {
            token: tokenUser,
            body: { actual: usuario.password, password: usuario.password, confirmPassword: usuario.password }
        })
        esperarStatus(r, 400)
    })
    await caso("Cambio de contraseña OK: la vieja deja de servir, la nueva entra", async () => {
        const r = await pedir("PATCH", "/usuarios/yo/password", {
            token: tokenUser,
            body: { actual: usuario.password, password: NUEVA_PASSWORD, confirmPassword: NUEVA_PASSWORD }
        })
        esperarStatus(r, 200)
        afirmar(!(await login(usuario.email, usuario.password)), "la contraseña vieja sigue entrando")
        tokenUser = await login(usuario.email, NUEVA_PASSWORD)
        afirmar(tokenUser, "la contraseña nueva no entra")
    })

    console.log("\nPermisos")
    await caso("User en GET /usuarios/:id → 403", async () => {
        esperarStatus(await pedir("GET", `/usuarios/${idUser}`, { token: tokenUser }), 403)
    })
    await caso("User en GET /resumen → 403", async () => {
        esperarStatus(await pedir("GET", "/resumen", { token: tokenUser }), 403)
    })

    console.log("\nAdministración de usuarios")
    await caso("Login admin", async () => {
        tokenAdmin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD)
        afirmar(tokenAdmin, "no entra el admin del .env")
        idAdmin = (await pedir("GET", "/usuarios/yo", { token: tokenAdmin })).datos._id
    })
    await caso("GET /usuarios/:id → 200 sin password", async () => {
        const r = await pedir("GET", `/usuarios/${idUser}`, { token: tokenAdmin })
        esperarStatus(r, 200)
        afirmar(!("password" in r.datos), "devuelve el hash")
    })
    await caso("GET /usuarios/123 → 400 · id inexistente → 404", async () => {
        esperarStatus(await pedir("GET", "/usuarios/123", { token: tokenAdmin }), 400)
        esperarStatus(await pedir("GET", `/usuarios/${ID_INEXISTENTE}`, { token: tokenAdmin }), 404)
    })
    await caso("PATCH /usuarios/:id con rol inexistente → 400", async () => {
        esperarStatus(await pedir("PATCH", `/usuarios/${idUser}`, { token: tokenAdmin, body: { rol: "superadmin" } }), 400)
    })
    await caso("Ascender a admin: el token que ya tenía el usuario obtiene permisos al instante", async () => {
        const r = await pedir("PATCH", `/usuarios/${idUser}`, { token: tokenAdmin, body: { rol: "admin" } })
        esperarStatus(r, 200)
        afirmar(r.datos.rol === "admin", "no cambió el rol")
        esperarStatus(await pedir("GET", "/resumen", { token: tokenUser }), 200)
    })
    await caso("Bajar a user: el mismo token pierde los permisos al instante", async () => {
        esperarStatus(await pedir("PATCH", `/usuarios/${idUser}`, { token: tokenAdmin, body: { rol: "user" } }), 200)
        esperarStatus(await pedir("GET", "/resumen", { token: tokenUser }), 403)
    })
    await caso("El admin no puede cambiarse el rol ni borrarse a sí mismo → 409", async () => {
        esperarStatus(await pedir("PATCH", `/usuarios/${idAdmin}`, { token: tokenAdmin, body: { rol: "user" } }), 409)
        esperarStatus(await pedir("DELETE", `/usuarios/${idAdmin}`, { token: tokenAdmin }), 409)
    })

    console.log("\nResumen")
    await caso("GET /resumen → conteos coherentes", async () => {
        const r = await pedir("GET", "/resumen", { token: tokenAdmin })
        esperarStatus(r, 200)
        const { barrios, clientes, usuarios } = r.datos
        afirmar(barrios.total === barrios.activos + barrios.desactivados, "barrios no suman")
        afirmar(clientes.conBarrios <= clientes.total, "clientes con barrios > total")
        afirmar(usuarios.total === usuarios.admin + usuarios.user && usuarios.admin >= 1, "usuarios no suman")
    })

    console.log("\nFechas de alta y edición")
    await caso("POST /barrios agrega creadoEn (y no acepta uno del body)", async () => {
        const r = await pedir("POST", "/barrios", {
            token: tokenAdmin,
            body: { nombre: `E2E Fechas ${marca}`, comuna: 5, creadoEn: "1999-01-01" }
        })
        esperarStatus(r, 201)
        idBarrio = r.datos._id
        afirmar(new Date(r.datos.creadoEn).getFullYear() === new Date().getFullYear(), "creadoEn viene del body")
    })
    await caso("PATCH /barrios/:id agrega actualizadoEn", async () => {
        const r = await pedir("PATCH", `/barrios/${idBarrio}`, { token: tokenAdmin, body: { cantidad_habitantes: 10 } })
        esperarStatus(r, 200)
        afirmar(r.datos.actualizadoEn, "falta actualizadoEn")
    })
    await caso("PUT /barrios/:id conserva creadoEn", async () => {
        const antes = (await pedir("GET", `/barrios/${idBarrio}`)).datos.creadoEn
        esperarStatus(await pedir("PUT", `/barrios/${idBarrio}`, { token: tokenAdmin, body: { nombre: `E2E Fechas ${marca}`, comuna: 6 } }), 200)
        const despues = (await pedir("GET", `/barrios/${idBarrio}`)).datos
        afirmar(despues.creadoEn === antes && despues.comuna === 6, "el PUT perdió creadoEn")
    })
    await caso("Clientes: POST agrega creadoEn y PUT lo conserva", async () => {
        const r = await pedir("POST", "/clientes", { token: tokenAdmin, body: { nombre: `E2E Cliente Fechas ${marca}` } })
        esperarStatus(r, 201)
        idCliente = r.datos._id
        afirmar(r.datos.creadoEn, "falta creadoEn")
        const put = await pedir("PUT", `/clientes/${idCliente}`, { token: tokenAdmin, body: { nombre: `E2E Cliente Fechas ${marca}` } })
        esperarStatus(put, 200)
        afirmar(put.datos.creadoEn === r.datos.creadoEn && put.datos.actualizadoEn, "el PUT perdió creadoEn")
    })

    console.log("\nModelado")
    await caso("Índices de barrios en comuna y clienteId", async () => {
        const nombres = (await db.collection("barrios").indexes()).map((i) => i.name)
        afirmar(nombres.includes("comuna_1") && nombres.includes("clienteId_1"), `índices: ${nombres.join(", ")}`)
    })
    await caso("Filtro por comuna usa el índice (IXSCAN)", async () => {
        const plan = await db.collection("barrios").find({ comuna: 1, eliminado: { $ne: true } }).explain()
        afirmar(JSON.stringify(plan.queryPlanner.winningPlan).includes("IXSCAN"), "hace COLLSCAN")
    })

    console.log("\nListado público: orden y búsqueda")
    const ordenado = (lista, campo, sentido) => {
        const conDato = lista.findLastIndex((b) => typeof b[campo] === "number")
        const valores = lista.slice(0, conDato + 1).map((b) => b[campo])
        return (
            valores.every((v) => typeof v === "number") &&
            valores.every((v, i) => i === 0 || (sentido === 1 ? valores[i - 1] <= v : valores[i - 1] >= v))
        )
    }
    await caso("?orden=antiguedad → del más antiguo al más nuevo, sin dato al final", async () => {
        const r = await pedir("GET", "/barrios?orden=antiguedad")
        esperarStatus(r, 200)
        afirmar(ordenado(r.datos, "antiguedad_anio", 1), "no está en orden ascendente o hay barrios sin año en el medio")
    })
    await caso("?orden=habitantes → de mayor a menor, sin dato al final", async () => {
        const r = await pedir("GET", "/barrios?orden=habitantes")
        esperarStatus(r, 200)
        afirmar(ordenado(r.datos, "cantidad_habitantes", -1), "no está en orden descendente")
    })
    await caso("?q= ignora acentos y mayúsculas (nunez → Núñez, CONSTITUCION → Constitución)", async () => {
        const nunez = await pedir("GET", "/barrios?q=nunez")
        afirmar(nunez.datos?.some((b) => b.nombre === "Núñez"), `nunez → ${nunez.datos?.map((b) => b.nombre)}`)
        const cons = await pedir("GET", "/barrios?q=CONSTITUCION")
        afirmar(cons.datos?.some((b) => b.nombre === "Constitución"), `CONSTITUCION → ${cons.datos?.map((b) => b.nombre)}`)
    })
    await caso("?q= con caracteres de regex no rompe (400/500): a.b*( → 200 vacío", async () => {
        const r = await pedir("GET", `/barrios?q=${encodeURIComponent("a.b*(")}`)
        esperarStatus(r, 200)
        afirmar(Array.isArray(r.datos) && r.datos.length === 0, `devolvió ${r.datos?.length}`)
    })

    console.log("\nBorrado de usuario")
    await caso("DELETE /usuarios/:id → 200, y su token deja de servir (401)", async () => {
        esperarStatus(await pedir("DELETE", `/usuarios/${idUser}`, { token: tokenAdmin }), 200)
        esperarStatus(await pedir("GET", "/usuarios/yo", { token: tokenUser }), 401)
    })
    await caso("Borrar de nuevo → 404", async () => {
        esperarStatus(await pedir("DELETE", `/usuarios/${idUser}`, { token: tokenAdmin }), 404)
    })
} finally {
    try {
        console.log("\n" + execSync("pnpm limpiar-e2e", { cwd: carpetaBack, encoding: "utf8" }).trim().split("\n").pop())
    } catch (err) {
        console.log(`\nNo se pudieron borrar los datos de prueba: ${err.message}`)
    }
}

const fallidos = resultados.filter((ok) => !ok).length
console.log(`\n${resultados.length - fallidos}/${resultados.length} casos OK`)
process.exit(fallidos ? 1 : 0)
