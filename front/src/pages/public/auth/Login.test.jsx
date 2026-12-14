import { describe, it, expect, vi, beforeEach } from "vitest"
import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { toast } from "react-toastify"
import Login from "./Login.jsx"
import { useUsuario } from "../../../context/session.context.js"
import { ADMIN, crearToken, renderConRutas } from "../../../test/utils.js"

const api = vi.hoisted(() => ({ login: vi.fn() }))
vi.mock("../../../services/usuarios.service.js", () => ({ useApiUsuarios: () => api }))
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function Destino({ texto }) {
    const usuario = useUsuario()
    return (
        <p>
            {texto} · sesión de {usuario?.nombre ?? "nadie"}
        </p>
    )
}

const RUTAS = [
    { path: "/", element: <Destino texto="Inicio" /> },
    { path: "/login", element: <Login /> },
    { path: "/admin", element: <Destino texto="Panel" /> }
]

async function completar(user, email, password) {
    await user.type(screen.getByLabelText("Email"), email)
    await user.type(screen.getByLabelText("Contraseña"), password)
    await user.click(screen.getByRole("button", { name: "Ingresar" }))
}

describe("Login", () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it("muestra los campos y el botón", async () => {
        renderConRutas(RUTAS, { en: "/login" })
        expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument()
        expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email")
        expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password")
    })

    it("enviar vacío muestra los errores de Zod en cada campo y no llama a la API", async () => {
        const user = userEvent.setup()
        renderConRutas(RUTAS, { en: "/login" })
        await user.click(await screen.findByRole("button", { name: "Ingresar" }))

        expect(await screen.findByText("El email es obligatorio")).toBeInTheDocument()
        expect(screen.getByText("La contraseña es obligatoria")).toBeInTheDocument()
        expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true")
        expect(api.login).not.toHaveBeenCalled()
    })

    it("un login correcto guarda la sesión y lleva al inicio", async () => {
        api.login.mockResolvedValue({ ...ADMIN, token: crearToken(ADMIN) })
        const user = userEvent.setup()
        renderConRutas(RUTAS, { en: "/login" })

        await completar(user, "  Admin@Barriopoli.TEST ", "Admin123!")

        expect(await screen.findByText("Inicio · sesión de Admin Prueba")).toBeInTheDocument()
        expect(api.login).toHaveBeenCalledWith({ email: "admin@barriopoli.test", password: "Admin123!" })
        expect(sessionStorage.getItem("token")).toBeTruthy()
        expect(JSON.parse(sessionStorage.getItem("usuario"))).not.toHaveProperty("token")
    })

    it("si venía de una página protegida, vuelve a esa página", async () => {
        api.login.mockResolvedValue({ ...ADMIN, token: crearToken(ADMIN) })
        const user = userEvent.setup()
        renderConRutas(RUTAS, { en: "/login", state: { desde: { pathname: "/admin", search: "" } } })

        await completar(user, ADMIN.email, "Admin123!")

        expect(await screen.findByText("Panel · sesión de Admin Prueba")).toBeInTheDocument()
    })

    it("con credenciales incorrectas muestra el error de la API y no inicia sesión", async () => {
        api.login.mockRejectedValue(Object.assign(new Error("Email o contraseña incorrectos"), { status: 401 }))
        const user = userEvent.setup()
        renderConRutas(RUTAS, { en: "/login" })

        await completar(user, ADMIN.email, "Incorrecta1!")

        await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("Email o contraseña incorrectos"))
        expect(screen.getByRole("heading", { name: "Ingresar" })).toBeInTheDocument()
        expect(sessionStorage.getItem("token")).toBeNull()
    })
})
