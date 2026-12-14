import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "react-router"
import SessionProvider from "./context/SessionProvider.jsx"
import { router } from "./router.jsx"
import "./index.css"

// Si hubo un deploy mientras la pestaña estaba abierta, las páginas lazy viejas ya no
// existen en el servidor y su import falla. Vite avisa con este evento: se recarga una
// vez para traer la versión nueva (la marca en sessionStorage evita un bucle de recargas).
window.addEventListener("vite:preloadError", (evento) => {
    const ultima = Number(sessionStorage.getItem("recarga-por-deploy") ?? 0)
    if (Date.now() - ultima < 10_000) return
    evento.preventDefault()
    sessionStorage.setItem("recarga-por-deploy", String(Date.now()))
    window.location.reload()
})

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <SessionProvider>
            <RouterProvider router={router} />
        </SessionProvider>
    </StrictMode>
)
