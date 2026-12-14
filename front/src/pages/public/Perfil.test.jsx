import { describe, it, expect, vi, beforeEach } from "vitest"
import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { toast } from "react-toastify"
import Perfil from "./Perfil.jsx"
import { useUsuario } from "../../context/session.context.js"
import { USER, iniciarSesion, renderConRutas } from "../../test/utils.js"

const api = vi.hoisted(() => ({
    getPerfil: vi.fn(),
    actualizarPerfil: vi.fn(),
    cambiarPassword: vi.fn()
}))
vi.mock("../../services/usuarios.service.js", () => ({ useApiUsuarios: () => api }))
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

// Hace de Nav: muestra el nombre que tiene el Context de sesión.
function NombreEnLaNav() {
    return <p data-testid="nav">{useUsuario()?.nombre}</p>
}

function montar() {
    iniciarSesion(USER)
    return renderConRutas(
        [
            {
                path: "/perfil",
                element: (
                    <>
                        <NombreEnLaNav />
                        <Perfil />
                    </>
                )
            }
        ],
        { en: "/perfil" }
    )
}

const campo = (nombre) => screen.getByLabelText(nombre, { exact: true })

async function cambiarPassword(user, actual, nueva) {
    await user.clear(campo("Contraseña actual"))
    await user.type(campo("Contraseña actual"), actual)
    await user.clear(campo("Contraseña nueva"))
    await user.type(campo("Contraseña nueva"), nueva)
    await user.clear(campo("Repetir contraseña nueva"))
    await user.type(campo("Repetir contraseña nueva"), nueva)
    await user.click(screen.getByRole("button", { name: "Cambiar contraseña" }))
}

describe("Perfil", () => {
    beforeEach(() => {
        vi.clearAllMocks()
        api.getPerfil.mockResolvedValue({ ...USER, creadoEn: "2026-03-01T12:00:00.000Z" })
    })

    it("muestra los datos de la cuenta que devuelve la API", async () => {
        montar()
        expect(await screen.findByText(USER.email)).toBeInTheDocument()
        expect(screen.getByText("Usuario")).toBeInTheDocument()
    })

    it("cambiar el nombre actualiza la sesión (la Nav) sin volver a ingresar", async () => {
        api.actualizarPerfil.mockResolvedValue({ ...USER, nombre: "Vecina Renombrada" })
        const user = userEvent.setup()
        montar()
        const guardar = await screen.findByRole("button", { name: "Guardar nombre" })
        expect(guardar).toBeDisabled()

        await user.clear(campo("Nombre"))
        await user.type(campo("Nombre"), "Vecina Renombrada")
        await user.click(guardar)

        expect(await screen.findByTestId("nav")).toHaveTextContent("Vecina Renombrada")
        expect(api.actualizarPerfil).toHaveBeenCalledWith({ nombre: "Vecina Renombrada" })
        expect(JSON.parse(sessionStorage.getItem("usuario")).nombre).toBe("Vecina Renombrada")
        await vi.waitFor(() => expect(guardar).toBeDisabled())
    })

    it("la contraseña actual incorrecta (400 del back) se muestra en ese campo", async () => {
        api.cambiarPassword.mockRejectedValue(
            Object.assign(new Error("La contraseña actual es incorrecta"), { status: 400, mensajes: [] })
        )
        const user = userEvent.setup()
        montar()
        await screen.findByText(USER.email)

        await cambiarPassword(user, "Incorrecta1!", "Nueva456#x")

        expect(await screen.findByText("La contraseña actual es incorrecta")).toBeInTheDocument()
        expect(campo("Contraseña actual")).toHaveAttribute("aria-invalid", "true")
    })

    it("una contraseña nueva débil no llega a la API", async () => {
        const user = userEvent.setup()
        montar()
        await screen.findByText(USER.email)

        await cambiarPassword(user, "Prueba123!", "debil")

        expect(await screen.findByText("La contraseña debe tener al menos 8 caracteres")).toBeInTheDocument()
        expect(api.cambiarPassword).not.toHaveBeenCalled()
    })

    // Regresión de la Etapa 4: con el React Compiler, reset() sin keepFieldsRef no vaciaba
    // los inputs y los dejaba desconectados del form (el segundo envío fallaba).
    it("después de un cambio exitoso vacía el form, y el form sigue funcionando", async () => {
        api.cambiarPassword.mockResolvedValue({ message: "Contraseña actualizada" })
        const user = userEvent.setup()
        montar()
        await screen.findByText(USER.email)

        await cambiarPassword(user, "Prueba123!", "Nueva456#x")
        await vi.waitFor(() => expect(campo("Contraseña actual")).toHaveValue(""))
        expect(campo("Contraseña nueva")).toHaveValue("")
        expect(toast.success).toHaveBeenCalledWith("Contraseña actualizada.")

        await cambiarPassword(user, "Nueva456#x", "Otra789$xy")
        await vi.waitFor(() => expect(api.cambiarPassword).toHaveBeenCalledTimes(2))
        expect(api.cambiarPassword).toHaveBeenLastCalledWith({
            actual: "Nueva456#x",
            password: "Otra789$xy",
            confirmPassword: "Otra789$xy"
        })
    })
})
