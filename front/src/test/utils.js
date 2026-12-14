import { createElement } from "react"
import { createMemoryRouter, RouterProvider } from "react-router"
import { render } from "@testing-library/react"
import SessionProvider from "../context/SessionProvider.jsx"

// JWT de mentira: SessionProvider solo decodifica el payload para ver si venció,
// la firma no se verifica en el front (eso lo hace el back).
export function crearToken(payload = {}, segundosDeVida = 3600) {
    const base64url = (objeto) =>
        btoa(JSON.stringify(objeto)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
    const exp = Math.floor(Date.now() / 1000) + segundosDeVida
    return `${base64url({ alg: "HS256", typ: "JWT" })}.${base64url({ ...payload, exp })}.firma`
}

export function iniciarSesion(usuario, segundosDeVida = 3600) {
    sessionStorage.setItem("token", crearToken(usuario, segundosDeVida))
    sessionStorage.setItem("usuario", JSON.stringify(usuario))
}

export const USER = { _id: "u1", nombre: "Vecina Prueba", email: "vecina@barriopoli.test", rol: "user" }
export const ADMIN = { _id: "a1", nombre: "Admin Prueba", email: "admin@barriopoli.test", rol: "admin" }

// Monta las rutas dadas dentro de la sesión real (SessionProvider) y un router en memoria.
export function renderConRutas(rutas, { en = "/", state } = {}) {
    const router = createMemoryRouter(rutas, { initialEntries: [{ pathname: en, state }] })
    const resultado = render(createElement(SessionProvider, null, createElement(RouterProvider, { router })))
    return { ...resultado, router }
}
