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
    await paso("Home muestra el título, las cifras reales y el mapa de comunas", async () => {
        await page.goto(FRONT)
        await page.getByRole("heading", { name: "Barriopoli", level: 1 }).waitFor()
        await page.locator("svg path").first().waitFor()
        const { datos } = await pedirApi("GET", "/barrios", undefined, false)
        await page.getByRole("region", { name: "Barriopoli en números" }).getByText(String(datos.length), { exact: true }).waitFor()
    })
    await paso("El mapa lleva al listado filtrado por comuna", async () => {
        await page.locator("svg path").first().click()
        await page.waitForURL(/\/barrios\?comuna=\d+/)
        await page.getByRole("link", { name: "Ver detalle" }).first().waitFor()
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
    await paso("Filtro sin resultados: mensaje y 'Limpiar filtros' vuelve al listado completo", async () => {
        await page.goto(`${FRONT}/barrios?q=zzzz-no-existe`)
        await page.getByText("No hay barrios que coincidan con esos filtros.").waitFor()
        await page.getByRole("button", { name: "Limpiar filtros" }).click()
        await page.waitForURL(`${FRONT}/barrios`)
        await page.getByRole("link", { name: "Ver detalle" }).first().waitFor()
    })
    await paso("Búsqueda sin acentos: 'nunez' encuentra Núñez", async () => {
        await page.getByLabel("Buscar barrio por nombre").fill("nunez")
        await page.getByRole("heading", { name: "Núñez" }).waitFor()
    })
    await paso("Barrio inexistente: mensaje claro y vuelta al listado (sin Reintentar)", async () => {
        await page.goto(`${FRONT}/barrios/${"0".repeat(24)}`)
        const alerta = page.getByRole("alert")
        await alerta.getByText("No encontramos lo que buscabas.").waitFor()
        afirmar((await alerta.getByRole("button", { name: "Reintentar" }).count()) === 0, "ofrece Reintentar en un 404")
        await alerta.getByRole("link", { name: "Ver todos los barrios" }).click()
        await page.waitForURL(`${FRONT}/barrios`)
    })
    await paso("API caída: aviso con 'Reintentar', que carga al volver la API", async () => {
        await page.route(`${API}/barrios*`, (ruta) => ruta.abort())
        await page.goto(`${FRONT}/barrios`)
        await page.getByRole("alert").getByText(/No se pudo conectar con el servidor/).waitFor()
        await page.unroute(`${API}/barrios*`)
        await page.getByRole("button", { name: "Reintentar" }).click()
        await page.getByRole("link", { name: "Ver detalle" }).first().waitFor()
    })
    await paso("API lenta (arranque en frío): aviso 'Despertando el servidor…' que se va al responder", async () => {
        const demorar = async (ruta) => {
            await new Promise((listo) => setTimeout(listo, 4500))
            await ruta.continue()
        }
        await page.route(`${API}/barrios*`, demorar)
        try {
            await page.goto(`${FRONT}/barrios`)
            const aviso = page.getByText("Despertando el servidor…")
            await aviso.waitFor()
            await page.getByRole("link", { name: "Ver detalle" }).first().waitFor()
            await aviso.waitFor({ state: "hidden" })
        } finally {
            await page.unroute(`${API}/barrios*`, demorar)
        }
    })
    await paso("Nav en el celular: el menú se abre, navega y se cierra", async () => {
        await page.setViewportSize({ width: 390, height: 800 })
        try {
            await page.goto(FRONT)
            const enlaceBarrios = page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Barrios", exact: true })
            await page.getByRole("heading", { name: "Barriopoli", level: 1 }).waitFor()
            afirmar(!(await enlaceBarrios.isVisible()), "el menú arranca abierto")
            await page.getByRole("button", { name: "Menú" }).click()
            await enlaceBarrios.click()
            await page.waitForURL(`${FRONT}/barrios`)
            await enlaceBarrios.waitFor({ state: "hidden" })
        } finally {
            await page.setViewportSize({ width: 1280, height: 720 })
        }
    })
    await paso("/perfil sin sesión redirige a /login", async () => {
        await page.goto(`${FRONT}/perfil`)
        await page.waitForURL(`${FRONT}/login`)
    })
    await paso("/clientes sin sesión redirige a /login", async () => {
        await page.goto(`${FRONT}/clientes`)
        await page.waitForURL(`${FRONT}/login`)
    })
    await paso("BackOffice: /admin sin sesión redirige a /login", async () => {
        await page.goto(`${FRONT}/admin`)
        await page.waitForURL(`${FRONT}/login`)
    })
    await paso("URL vieja /barrios/nuevo sin sesión también termina en /login", async () => {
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
        await page.getByRole("heading", { name: "Ingresar", level: 1 }).waitFor()
    })
    await paso("Login con contraseña incorrecta muestra error y no entra", async () => {
        await page.getByLabel("Email").fill(USUARIO.email)
        await page.getByLabel("Contraseña").fill("Incorrecta123!")
        await page.getByRole("button", { name: "Ingresar" }).click()
        await page.locator(".Toastify__toast--error").first().waitFor()
        afirmar(page.url() === `${FRONT}/login`, "entró con contraseña incorrecta")
    })
    await paso("Login como user: la Nav muestra su nombre (link al perfil)", async () => {
        await ingresar(USUARIO)
        await page.getByRole("link", { name: USUARIO.nombre, exact: true }).waitFor()
    })
    await paso("Perfil: muestra email y rol", async () => {
        await page.getByRole("link", { name: USUARIO.nombre, exact: true }).click()
        await page.waitForURL(`${FRONT}/perfil`)
        await page.getByText(USUARIO.email).waitFor()
        await page.getByText("Usuario", { exact: true }).waitFor()
    })
    await paso("Perfil: nombre de 2 letras → error de Zod, sin pedir a la API", async () => {
        await page.getByLabel("Nombre").fill("Ab")
        await page.getByRole("button", { name: "Guardar nombre" }).click()
        await page.getByText("El nombre debe tener al menos 3 caracteres").waitFor()
    })
    await paso("Perfil: cambiar el nombre actualiza la Nav sin volver a ingresar", async () => {
        USUARIO.nombre = "E2E Renombrado"
        await page.getByLabel("Nombre").fill(USUARIO.nombre)
        await page.getByRole("button", { name: "Guardar nombre" }).click()
        await page.getByText("Nombre actualizado.").waitFor()
        afirmar(await page.getByRole("button", { name: "Guardar nombre" }).isDisabled(), "el form sigue 'con cambios' después de guardar")
        await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: USUARIO.nombre }).waitFor()
        await page.reload()
        await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: USUARIO.nombre }).waitFor()
    })
    await paso("Perfil: contraseña actual incorrecta → error en ese campo, la sesión sigue", async () => {
        await page.getByLabel("Contraseña actual").fill("Incorrecta123!")
        await page.getByLabel("Contraseña nueva", { exact: true }).fill("Cambiada456#")
        await page.getByLabel("Repetir contraseña nueva").fill("Cambiada456#")
        await page.getByRole("button", { name: "Cambiar contraseña" }).click()
        await page.getByText("La contraseña actual es incorrecta").waitFor()
        afirmar(page.url() === `${FRONT}/perfil` && (await token()) !== null, "perdió la sesión")
    })
    await paso("Perfil: cambiar la contraseña; la nueva sirve para ingresar", async () => {
        await page.getByLabel("Contraseña actual").fill(USUARIO.password)
        await page.getByRole("button", { name: "Cambiar contraseña" }).click()
        await page.getByText("Contraseña actualizada.").waitFor()
        afirmar((await page.getByLabel("Contraseña actual").inputValue()) === "", "el form no se vació")
        USUARIO.password = "Cambiada456#"
        const { status } = await pedirApi("POST", "/auth/login", { email: USUARIO.email, password: USUARIO.password }, false)
        afirmar(status === 200, `login con la nueva: ${status}`)
    })
    await paso("Perfil: el form vaciado sigue funcionando (segundo cambio seguido)", async () => {
        await page.getByLabel("Contraseña actual").fill(USUARIO.password)
        await page.getByLabel("Contraseña nueva", { exact: true }).fill("Otra789$x")
        await page.getByLabel("Repetir contraseña nueva").fill("Otra789$x")
        await page.getByRole("button", { name: "Cambiar contraseña" }).click()
        await page.waitForFunction(() => document.querySelector('input[name="actual"]')?.value === "")
        USUARIO.password = "Otra789$x"
        const { status } = await pedirApi("POST", "/auth/login", { email: USUARIO.email, password: USUARIO.password }, false)
        afirmar(status === 200, `login con la segunda: ${status}`)
    })
    await paso("Recargar mantiene la sesión", async () => {
        await page.reload()
        await page.getByRole("button", { name: /Salir/ }).waitFor()
    })
    await paso("User ve clientes sin accesos de administración ni link al Panel", async () => {
        await page.goto(`${FRONT}/clientes`)
        await page.getByRole("heading", { name: "Clientes" }).waitFor()
        afirmar((await page.getByRole("link", { name: /Administrar clientes/ }).count()) === 0, "user ve Administrar clientes")
        afirmar((await page.getByRole("link", { name: "Panel" }).count()) === 0, "user ve el link al Panel")
    })
    await paso("User en /admin es redirigido al inicio", async () => {
        await page.goto(`${FRONT}/admin`)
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

    console.log("\nAdministrador (BackOffice)")
    await paso("Ir a /admin sin sesión → login → vuelve al panel", async () => {
        await page.goto(`${FRONT}/admin`)
        await page.waitForURL(`${FRONT}/login`)
        await page.getByRole("heading", { name: "Ingresar", level: 1 }).waitFor()
        await page.getByLabel("Email").fill(ADMIN.email)
        await page.getByLabel("Contraseña").fill(ADMIN.password)
        await page.getByRole("button", { name: "Ingresar" }).click()
        await page.waitForURL(`${FRONT}/admin`)
        await page.getByRole("heading", { name: "Tablero" }).waitFor()
    })
    await paso("El tablero muestra los mismos conteos que /api/resumen", async () => {
        const { datos } = await pedirApi("GET", "/resumen")
        const tarjeta = (titulo) => page.getByRole("link").filter({ has: page.getByRole("heading", { name: titulo }) })
        await tarjeta("Barrios activos").getByText(String(datos.barrios.activos), { exact: true }).waitFor()
        await tarjeta("Clientes").getByText(String(datos.clientes.total), { exact: true }).waitFor()
        await tarjeta("Usuarios").getByText(String(datos.usuarios.total), { exact: true }).waitFor()
    })
    await paso("La Nav pública del admin muestra el link al Panel", async () => {
        await page.getByRole("link", { name: /Ver sitio/ }).click()
        await page.waitForURL(`${FRONT}/`)
        await page.getByRole("link", { name: "Panel" }).click()
        await page.waitForURL(`${FRONT}/admin`)
    })
    await paso("Nuevo barrio con comuna 20: error de validación en el form", async () => {
        await page.getByRole("navigation", { name: "Panel de administración" }).getByRole("link", { name: "Barrios" }).click()
        await page.getByRole("link", { name: "+ Nuevo barrio" }).click()
        await page.getByLabel("Nombre *").fill(NOMBRE_BARRIO)
        await page.getByLabel("Comuna (1–15) *").fill("20")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.locator('[aria-invalid="true"]').first().waitFor()
    })
    await paso("Nuevo barrio válido vuelve a la tabla del panel", async () => {
        await page.getByLabel("Comuna (1–15) *").fill("3")
        await page.getByLabel("Habitantes").fill("1000")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.getByText("Barrio creado.").waitFor()
        await page.waitForURL(`${FRONT}/admin/barrios`)
        await page.getByRole("cell", { name: NOMBRE_BARRIO, exact: true }).waitFor()
        const { datos } = await pedirApi("GET", `/barrios?q=${encodeURIComponent(NOMBRE_BARRIO)}`, undefined, false)
        idBarrio = datos?.[0]?._id
        afirmar(/^[a-f\d]{24}$/.test(idBarrio ?? ""), `id raro: ${idBarrio}`)
    })
    await paso("Detalle público: el admin solo ve 'Editar en el panel'", async () => {
        await page.goto(`${FRONT}/barrios/${idBarrio}`)
        await page.getByRole("heading", { name: NOMBRE_BARRIO, exact: true }).waitFor()
        afirmar((await page.getByRole("link", { name: "Borrar" }).count()) === 0, "el detalle público tiene Borrar")
        await page.getByRole("link", { name: /Editar en el panel/ }).click()
        await page.waitForURL(`${FRONT}/admin/barrios/${idBarrio}/editar`)
    })
    await paso("Editar barrio en el panel: el cambio persiste en la API", async () => {
        await page.getByLabel("Habitantes").fill("2000")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.getByText("Barrio actualizado.").waitFor()
        await page.waitForURL(`${FRONT}/admin/barrios`)
        const { datos } = await pedirApi("GET", `/barrios/${idBarrio}`, undefined, false)
        afirmar(datos?.cantidad_habitantes === 2000, `habitantes = ${datos?.cantidad_habitantes}`)
    })
    await paso("URL vieja /barrios/:id/editar redirige al panel", async () => {
        await page.goto(`${FRONT}/barrios/${idBarrio}/editar`)
        await page.waitForURL(`${FRONT}/admin/barrios/${idBarrio}/editar`)
        await page.getByLabel("Nombre *").waitFor()
    })
    await paso("Nuevo cliente lleva a su ficha en el panel", async () => {
        await page.goto(`${FRONT}/admin/clientes/nuevo`)
        await page.getByLabel("Nombre *").fill(NOMBRE_CLIENTE)
        await page.getByLabel("Descripción").fill("Cliente creado por el recorrido E2E")
        await page.getByRole("button", { name: "Guardar" }).click()
        await page.getByRole("heading", { name: NOMBRE_CLIENTE, exact: true }).waitFor()
        idCliente = page.url().split("/admin/clientes/")[1]
        afirmar(/^[a-f\d]{24}$/.test(idCliente ?? ""), `id raro: ${idCliente}`)
    })
    await paso("Asociar el barrio al cliente desde el panel", async () => {
        await page.getByLabel("Barrio para asociar al cliente").selectOption({ label: `${NOMBRE_BARRIO} (C3)` })
        await page.getByRole("button", { name: "Asociar" }).click()
        await page.getByRole("listitem").filter({ hasText: NOMBRE_BARRIO }).waitFor()
    })
    await paso("El detalle público del barrio muestra el cliente asociado", async () => {
        await page.goto(`${FRONT}/barrios/${idBarrio}`)
        await page.getByRole("heading", { name: "Cliente asociado" }).waitFor()
        await page.getByText(NOMBRE_CLIENTE).waitFor()
    })
    await paso("Detalle público del cliente: solo lectura, sin Quitar ni Asociar", async () => {
        await page.goto(`${FRONT}/clientes/${idCliente}`)
        await page.getByRole("link", { name: new RegExp(NOMBRE_BARRIO) }).waitFor()
        afirmar((await page.getByRole("button", { name: "Quitar" }).count()) === 0, "hay Quitar en el sitio público")
        afirmar((await page.getByRole("button", { name: "Asociar" }).count()) === 0, "hay Asociar en el sitio público")
    })
    await paso("Quitar el barrio del cliente desde el panel", async () => {
        await page.goto(`${FRONT}/admin/clientes/${idCliente}`)
        await page.getByRole("listitem").filter({ hasText: NOMBRE_BARRIO }).getByRole("button", { name: "Quitar" }).click()
        await page.getByText("Este cliente todavía no tiene barrios asociados.").waitFor()
    })
    await paso("Buscar en la tabla de barrios filtra y queda en la URL", async () => {
        await page.goto(`${FRONT}/admin/barrios`)
        await page.getByLabel("Buscar barrio por nombre").fill(NOMBRE_BARRIO)
        await page.waitForURL(/\?q=E2E/)
        await page.getByRole("cell", { name: NOMBRE_BARRIO, exact: true }).waitFor()
        afirmar((await page.getByRole("row").count()) === 2, "la búsqueda no filtró (encabezado + 1 fila)")
    })
    await paso("Diálogo de confirmación: Escape cancela sin desactivar", async () => {
        await page.getByRole("button", { name: `Desactivar ${NOMBRE_BARRIO}` }).click()
        await page.getByRole("dialog", { name: "¿Desactivar barrio?" }).waitFor()
        await page.keyboard.press("Escape")
        await page.getByRole("dialog").waitFor({ state: "hidden" })
        const { status } = await pedirApi("GET", `/barrios/${idBarrio}`, undefined, false)
        afirmar(status === 200, `el barrio se desactivó igual (status ${status})`)
    })
    await paso("Desactivar barrio con el diálogo: sale del listado público", async () => {
        await page.getByRole("button", { name: `Desactivar ${NOMBRE_BARRIO}` }).click()
        await page.getByRole("button", { name: "Sí, desactivar" }).click()
        await page.getByText(`"${NOMBRE_BARRIO}" fue desactivado.`).waitFor()
        await page.getByRole("cell", { name: NOMBRE_BARRIO, exact: true }).waitFor({ state: "detached" })
        const { datos } = await pedirApi("GET", `/barrios?q=${encodeURIComponent(NOMBRE_BARRIO)}`, undefined, false)
        afirmar(Array.isArray(datos) && datos.length === 0, "el barrio desactivado sigue en el listado")
    })
    await paso("Reactivar con el filtro 'Desactivados' (y la URL vieja redirige ahí)", async () => {
        await page.goto(`${FRONT}/barrios/desactivados`)
        await page.waitForURL(`${FRONT}/admin/barrios?estado=desactivados`)
        await page.getByLabel("Buscar barrio por nombre").fill(NOMBRE_BARRIO)
        await page.getByRole("button", { name: `Reactivar ${NOMBRE_BARRIO}` }).click()
        await page.getByText(`"${NOMBRE_BARRIO}" reactivado.`).waitFor()
        const { status } = await pedirApi("GET", `/barrios/${idBarrio}`, undefined, false)
        afirmar(status === 200, `status ${status}`)
    })
    await paso("Borrar cliente con el diálogo desde la tabla del panel", async () => {
        await page.goto(`${FRONT}/admin/clientes`)
        await page.getByRole("button", { name: `Borrar ${NOMBRE_CLIENTE}` }).click()
        await page.getByRole("button", { name: "Sí, eliminar" }).click()
        await page.getByText(`"${NOMBRE_CLIENTE}" fue eliminado.`).waitFor()
        const { status } = await pedirApi("GET", `/clientes/${idCliente}`)
        afirmar(status === 404, `status ${status}`)
    })
    await paso("Usuarios en el panel (y /usuarios viejo redirige)", async () => {
        await page.goto(`${FRONT}/usuarios`)
        await page.waitForURL(`${FRONT}/admin/usuarios`)
        await page.getByRole("cell", { name: USUARIO.email, exact: true }).waitFor()
    })
    await paso("El admin no puede cambiar su propio rol ni borrarse", async () => {
        await page.getByLabel("Buscar usuario por nombre o email").fill(ADMIN.email)
        const fila = page.getByRole("row").filter({ hasText: "(vos)" })
        await fila.waitFor()
        afirmar(await fila.getByRole("combobox").isDisabled(), "el select de rol propio está habilitado")
        afirmar((await fila.getByRole("button", { name: /Eliminar/ }).count()) === 0, "puede borrarse a sí mismo")
    })
    await paso("Cambiar el rol de un usuario persiste en la API", async () => {
        await page.getByLabel("Buscar usuario por nombre o email").fill(USUARIO.email)
        await page.getByLabel(`Rol de ${USUARIO.nombre}`).selectOption("admin")
        await page.getByText(`${USUARIO.nombre} ahora es admin.`).waitFor()
        const { datos } = await pedirApi("GET", "/usuarios")
        afirmar(datos?.find((u) => u.email === USUARIO.email)?.rol === "admin", "el rol no cambió en la API")
    })
    await paso("Eliminar la cuenta de un usuario con el diálogo", async () => {
        await page.getByRole("button", { name: `Eliminar cuenta de ${USUARIO.nombre}` }).click()
        await page.getByRole("button", { name: "Sí, eliminar" }).click()
        await page.getByText(`La cuenta de ${USUARIO.nombre} fue eliminada.`).waitFor()
        const { datos } = await pedirApi("GET", "/usuarios")
        afirmar(!datos?.some((u) => u.email === USUARIO.email), "el usuario sigue en la API")
    })
    await paso("La cuenta eliminada ya no puede ingresar", async () => {
        const { status } = await pedirApi("POST", "/auth/login", { email: USUARIO.email, password: USUARIO.password }, false)
        afirmar(status === 401, `status ${status}`)
    })
    await paso("Panel en el celular: el menú se abre, navega y se cierra", async () => {
        await page.setViewportSize({ width: 390, height: 800 })
        try {
            await page.goto(`${FRONT}/admin`)
            const menu = page.getByRole("navigation", { name: "Panel de administración" })
            await page.getByRole("heading", { name: "Tablero" }).waitFor()
            afirmar(!(await menu.isVisible()), "el menú arranca abierto en el celular")
            await page.getByRole("button", { name: "Menú" }).click()
            await menu.getByRole("link", { name: "Clientes" }).click()
            await page.waitForURL(`${FRONT}/admin/clientes`)
            await menu.waitFor({ state: "hidden" })
        } finally {
            await page.setViewportSize({ width: 1280, height: 720 })
        }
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
