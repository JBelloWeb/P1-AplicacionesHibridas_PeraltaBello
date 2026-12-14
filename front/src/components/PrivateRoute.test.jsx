import { describe, it, expect } from "vitest"
import { screen } from "@testing-library/react"
import { useLocation } from "react-router"
import PrivateRoute from "./PrivateRoute.jsx"
import { ADMIN, USER, iniciarSesion, renderConRutas } from "../test/utils.js"

function PaginaLogin() {
    const location = useLocation()
    return <p>Página de login · desde: {location.state?.desde?.pathname ?? "ninguna"}</p>
}

const RUTAS = [
    { path: "/", element: <p>Inicio</p> },
    { path: "/login", element: <PaginaLogin /> },
    { path: "/admin", element: <PrivateRoute element={<p>Panel de admin</p>} roles={["admin"]} /> },
    { path: "/clientes", element: <PrivateRoute element={<p>Clientes</p>} roles={["user", "admin"]} /> }
]

describe("PrivateRoute", () => {
    it("sin sesión manda a /login y recuerda la página pedida", async () => {
        renderConRutas(RUTAS, { en: "/admin" })
        expect(await screen.findByText("Página de login · desde: /admin")).toBeInTheDocument()
        expect(screen.queryByText("Panel de admin")).not.toBeInTheDocument()
    })

    it("con un rol que no corresponde manda al inicio", async () => {
        iniciarSesion(USER)
        renderConRutas(RUTAS, { en: "/admin" })
        expect(await screen.findByText("Inicio")).toBeInTheDocument()
    })

    it("con el rol correcto muestra la página", async () => {
        iniciarSesion(ADMIN)
        renderConRutas(RUTAS, { en: "/admin" })
        expect(await screen.findByText("Panel de admin")).toBeInTheDocument()
    })

    it("una página para user y admin deja entrar a un user", async () => {
        iniciarSesion(USER)
        renderConRutas(RUTAS, { en: "/clientes" })
        expect(await screen.findByText("Clientes")).toBeInTheDocument()
    })

    it("un token vencido cuenta como sin sesión", async () => {
        iniciarSesion(ADMIN, -60)
        renderConRutas(RUTAS, { en: "/admin" })
        expect(await screen.findByText(/Página de login/)).toBeInTheDocument()
        expect(sessionStorage.getItem("token")).toBeNull()
    })
})
