import { chromium } from "playwright"
import { readFileSync } from "node:fs"
import { execSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const aqui = dirname(fileURLToPath(import.meta.url))
const carpetaBack = join(aqui, "..", "..", "back")

function leerEnvBack() {
    const texto = readFileSync(join(carpetaBack, ".env"), "utf8")
    return Object.fromEntries(
        texto
            .split(/\r?\n/)
            .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
            .map((l) => {
                const i = l.indexOf("=")
                return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")]
            })
    )
}

const env = leerEnvBack()
const FRONT = process.env.FRONT_URL ?? "http://localhost:5173"
const API = process.env.API_URL ?? `http://localhost:${env.PORT ?? 3333}/api`
const ADMIN = { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }

const marca = Date.now()
const USUARIO = {
    nombre: "E2E Usuario",
    email: `e2e+${marca}@barriopoli.test`,
    password: "Prueba123!"
}
const NOMBRE_BARRIO = `E2E Barrio ${marca}`
const NOMBRE_CLIENTE = `E2E Cliente ${marca}`

const resultados = []
async function paso(nombre, fn) {
    try {
        await fn()
        resultados.push({ nombre, ok: true })
        console.log(`  ✔ ${nombre}`)
    } catch (err) {
        resultados.push({ nombre, ok: false, error: err.message.split("\n")[0] })
        console.log(`  ✘ ${nombre}\n      ${err.message.split("\n")[0]}`)
    }
}

function afirmar(condicion, mensaje) {
    if (!condicion) throw new Error(mensaje)
}

const navegador = await chromium.launch()
const contexto = await navegador.newContext()
const page = await contexto.newPage()
page.setDefaultTimeout(15000)

const erroresConsola = []
page.on("pageerror", (err) => erroresConsola.push(err.message))

const token = () => page.evaluate(() => sessionStorage.getItem("token"))

async function pedirApi(metodo, uri, body, conToken = true) {
    const headers = { "Content-Type": "application/json" }
    if (conToken) headers.Authorization = `Bearer ${await token()}`
    const res = await fetch(`${API}${uri}`, {
        method: metodo,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    })
    return { status: res.status, datos: await res.json().catch(() => null) }
}

async function ingresar({ email, password }) {
    await page.goto(`${FRONT}/login`)
    await page.getByLabel("Email").fill(email)
    await page.getByLabel("Contraseña").fill(password)
    await page.getByRole("button", { name: "Ingresar" }).click()
    await page.waitForURL(`${FRONT}/`)
}

async function salir() {
    await page.getByRole("button", { name: /Salir/ }).click()
    await page.getByRole("link", { name: "Ingresar" }).waitFor()
}

let idBarrio
let idCliente

try {
    console.log(`\nRecorrido E2E contra ${FRONT} (API ${API})\n`)

    console.log("Visitante anónimo")
    await paso("Home muestra el título y el mapa de comunas", async () => {
        await page.goto(FRONT)
        await page.getByRole("heading", { name: "Barriopoli", level: 1 }).waitFor()
        await page.locator("svg path").first().waitFor()
    })
    await paso("Listado de barrios y filtro por comuna en la URL", async () => {
        await page.goto(`${FRONT}/barrios`)
        await page.getByRole("link", { name: "Ver detalle" }).first().waitFor()
        const todos = await page.getByRole("link", { name: "Ver detalle" }).count()
        await page.goto(`${FRONT}/barrios?comuna=1`)
        await page.getByRole("link", { name: "Ver detalle" }).first().waitFor()
        const filtrados = await page.getByRole("link", { name: "Ver detalle" }).count()
        afirmar(filtrados > 0 && filtrados < todos, `comuna 1: ${filtrados} de ${todos}`)
    })
    await paso("Detalle de barrio sin botones de administración", async () => {
        await page.getByRole("link", { name: "Ver detalle" }).first().click()
        await page.getByRole("heading", { name: "Transporte público" }).waitFor()
        afirmar((await page.getByRole("link", { name: "Editar" }).count()) === 0, "un anónimo ve Editar")
    })
    await paso("/clientes sin sesión redirige a /login", async () => {
        await page.goto(`${FRONT}/clientes`)
        await page.waitForURL(`${FRONT}/login`)
    })
    await paso("/barrios/nuevo sin sesión redirige a /login", async () => {
        await page.goto(`${FRONT}/barrios/nuevo`)
        await page.waitForURL(`${FRONT}/login`)
    })
    await paso("Ruta inexistente muestra la página 404", async () => {
        await page.goto(`${FRONT}/no-existe`)
        await page.getByRole("link", { name: "Volver al inicio" }).waitFor()
    })

    console.log("\nRegistro y usuario común")
    await paso("Registro con contraseña débil: error de Zod en el form, sin pedir a la API", async () => {
        await page.goto(`${FRONT}/registro`)
        await page.getByLabel("Nombre").fill(USUARIO.nombre)
        await page.getByLabel("Email").fill(USUARIO.email)
        await page.getByLabel("Contraseña", { exact: true }).fill("debil")
        await page.getByLabel("Confirmar contraseña").fill("debil")
        await page.getByRole("button", { name: "Registrarse" }).click()
        await page.locator('[aria-invalid="true"]').first().waitFor()
        afirmar(page.url() === `${FRONT}/registro`, "salió del registro")
    })
    await paso("Registro válido lleva al login", async () => {
        await page.getByLabel("Contraseña", { exact: true }).fill(USUARIO.password)
        await page.getByLabel("Confirmar contraseña").fill(USUARIO.password)
        await page.getByRole("button", { name: "Registrarse" }).click()
        await page.waitForURL(`${FRONT}/login`)
    })
    await paso("Login con contraseña incorrecta muestra error y no entra", async () => {
        await page.getByLabel("Email").fill(USUARIO.email)
        await page.getByLabel("Contraseña").fill("Incorrecta123!")
        await page.getByRole("button", { name: "Ingresar" }).click()
        await page.locator(".Toastify__toast--error").first().waitFor()
        afirmar(page.url() === `${FRONT}/login`, "entró con contraseña incorrecta")
    })
    await paso("Login como user: la Nav muestra su nombre", async () => {
        await ingresar(USUARIO)
        await page.getByRole("button", { name: `Salir · ${USUARIO.nombre}` }).waitFor()
    })
    await paso("Recargar mantiene la sesión", async () => {
        await page.reload()
        await page.getByRole("button", { name: /Salir/ }).waitFor()
    })
    await paso("User ve clientes pero no el botón de alta", async () => {
        await page.goto(`${FRONT}/clientes`)
        await page.getByRole("heading", { name: "Clientes" }).waitFor()
        afirmar((await page.getByRole("link", { name: "+ Nuevo cliente" }).count()) === 0, "user ve + Nuevo cliente")
    })
    await paso("User en /barrios/nuevo es redirigido al inicio", async () => {
        await page.goto(`${FRONT}/barrios/nuevo`)
        await page.waitForURL(`${FRONT}/`)
    })
    await paso("API: POST /barrios con token de user → 403", async () => {
        const { status } = await pedirApi("POST", "/barrios", { nombre: "No debería", comuna: 1 })
        afirmar(status === 403, `status ${status}`)
    })
    await paso("Salir limpia la sesión", async () => {
        await salir()
        afirmar((await token()) === null, "el token sigue en sessionStorage")
    })

    console.log("\nAdministrador")
    await paso("Login como admin", async () => {
        await ingresar(ADMIN)
        await page.goto(`${FRONT}/barrios`)
        await page.getByRole("link", { name: "+ Nuevo barrio" }).waitFor()
    })
    await paso("Nuevo barrio con comuna 20: error de validación en el form", async () => {
        await page.getByRole("link", { name: "+ Nuevo barrio" }).click()
        await page.getByLabel("Nombre *").fill(NOMBRE_BARRIO)
        await page.getByLabel("Comuna (1–15) *").fill("20")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.locator('[aria-invalid="true"]').first().waitFor()
    })
    await paso("Nuevo barrio válido lleva a su detalle", async () => {
        await page.getByLabel("Comuna (1–15) *").fill("3")
        await page.getByLabel("Habitantes").fill("1000")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.getByRole("heading", { name: NOMBRE_BARRIO, exact: true }).waitFor()
        idBarrio = page.url().split("/barrios/")[1]
        afirmar(/^[a-f\d]{24}$/.test(idBarrio), `id raro: ${idBarrio}`)
    })
    await paso("Editar barrio: el cambio persiste en la API", async () => {
        await page.getByRole("link", { name: "Editar" }).click()
        await page.getByLabel("Habitantes").fill("2000")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.getByText("Barrio actualizado.").waitFor()
        await page.waitForURL(`${FRONT}/barrios/${idBarrio}`)
        const { datos } = await pedirApi("GET", `/barrios/${idBarrio}`, undefined, false)
        afirmar(datos?.cantidad_habitantes === 2000, `habitantes = ${datos?.cantidad_habitantes}`)
    })
    await paso("Nuevo cliente lleva a su detalle", async () => {
        await page.goto(`${FRONT}/clientes/nuevo`)
        await page.getByLabel("Nombre *").fill(NOMBRE_CLIENTE)
        await page.getByLabel("Descripción").fill("Cliente creado por el recorrido E2E")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.getByRole("heading", { name: NOMBRE_CLIENTE, exact: true }).waitFor()
        idCliente = page.url().split("/clientes/")[1]
    })
    await paso("Asociar el barrio al cliente", async () => {
        await page.getByLabel("Barrio para asociar al cliente").selectOption({ label: `${NOMBRE_BARRIO} (C3)` })
        await page.getByRole("button", { name: "Asociar" }).click()
        await page.getByRole("link", { name: new RegExp(NOMBRE_BARRIO) }).waitFor()
    })
    await paso("El detalle del barrio muestra el cliente asociado", async () => {
        await page.goto(`${FRONT}/barrios/${idBarrio}`)
        await page.getByRole("heading", { name: "Cliente asociado" }).waitFor()
        await page.getByText(NOMBRE_CLIENTE).waitFor()
    })
    await paso("Quitar el barrio del cliente", async () => {
        await page.goto(`${FRONT}/clientes/${idCliente}`)
        await page.getByRole("link", { name: new RegExp(NOMBRE_BARRIO) }).waitFor()
        await page.getByRole("listitem").filter({ hasText: NOMBRE_BARRIO }).getByRole("button", { name: "Quitar" }).click()
        await page.getByText("Este cliente todavía no tiene barrios asociados.").waitFor()
    })
    await paso("Desactivar barrio (baja lógica): sale del listado público", async () => {
        await page.goto(`${FRONT}/barrios/${idBarrio}/borrar`)
        await page.getByRole("button", { name: "Sí, desactivar" }).click()
        await page.waitForURL(`${FRONT}/barrios`)
        const { datos } = await pedirApi("GET", `/barrios?q=${encodeURIComponent(NOMBRE_BARRIO)}`, undefined, false)
        afirmar(Array.isArray(datos) && datos.length === 0, "el barrio desactivado sigue en el listado")
    })
    await paso("Reactivar desde Desactivados", async () => {
        await page.goto(`${FRONT}/barrios/desactivados`)
        await page.locator("div").filter({ hasText: NOMBRE_BARRIO }).getByRole("button", { name: "Reactivar" }).last().click()
        await page.getByText(`"${NOMBRE_BARRIO}" reactivado.`).waitFor()
    })
    await paso("Borrar cliente", async () => {
        await page.goto(`${FRONT}/clientes/${idCliente}/borrar`)
        await page.getByRole("button", { name: "Sí, eliminar" }).click()
        await page.waitForURL(`${FRONT}/clientes`)
        const { status } = await pedirApi("GET", `/clientes/${idCliente}`)
        afirmar(status === 404, `status ${status}`)
    })
    await paso("Usuarios: la tabla incluye al usuario registrado", async () => {
        await page.goto(`${FRONT}/usuarios`)
        await page.getByText(USUARIO.email).waitFor()
    })
    await paso("API sin pasar por el front: body inválido → 400 con errores por campo", async () => {
        const { status, datos } = await pedirApi("POST", "/barrios", { nombre: "x", comuna: 99 })
        afirmar(status === 400 && datos?.errores?.length > 0, `status ${status}`)
    })
    await paso("Salir como admin", salir)

    await paso("Sin errores de JavaScript en la página", async () => {
        afirmar(erroresConsola.length === 0, erroresConsola.join(" | "))
    })
} finally {
    await navegador.close()
    try {
        console.log("\n" + execSync("pnpm limpiar-e2e", { cwd: carpetaBack, encoding: "utf8" }).trim().split("\n").pop())
    } catch (err) {
        console.log(`\nNo se pudieron borrar los datos de prueba: ${err.message}`)
    }
}

const fallidos = resultados.filter((r) => !r.ok)
console.log(`\n${resultados.length - fallidos.length}/${resultados.length} pasos OK`)
process.exit(fallidos.length ? 1 : 0)
