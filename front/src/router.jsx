import { createBrowserRouter, Navigate } from "react-router"
import AppLayout from "./layouts/AppLayout.jsx"
import PublicLayout from "./layouts/PublicLayout.jsx"
import PrivateRoute from "./components/PrivateRoute.jsx"
import AlPanel from "./components/AlPanel.jsx"
import NotFound from "./pages/public/NotFound.jsx"
import {
    Home, Login, Registro, Logout, Perfil, Barrios, DetalleBarrio, Clientes, DetalleCliente,
    AdminLayout, Tablero, BarriosAdmin, NuevoBarrio, EditarBarrio,
    ClientesAdmin, DetalleClienteAdmin, NuevoCliente, EditarCliente, Usuarios
} from "./pages/index.js"

const conSesion = (pagina) => <PrivateRoute element={pagina} roles={["user", "admin"]} />

const frontOffice = {
    path: "/",
    element: <PublicLayout />,
    children: [
        { index: true, element: <Home /> },
        { path: "login", element: <Login /> },
        { path: "registro", element: <Registro /> },
        { path: "salir", element: <Logout /> },
        { path: "barrios", element: <Barrios /> },
        { path: "barrios/:id", element: <DetalleBarrio /> },
        { path: "clientes", element: conSesion(<Clientes />) },
        { path: "clientes/:id", element: conSesion(<DetalleCliente />) },
        { path: "perfil", element: conSesion(<Perfil />) },
        ...[
            "barrios/nuevo",
            "barrios/desactivados",
            "barrios/:id/editar",
            "barrios/:id/borrar",
            "clientes/nuevo",
            "clientes/:id/editar",
            "clientes/:id/borrar",
            "usuarios"
        ].map((path) => ({ path, element: <AlPanel /> })),
        { path: "*", element: <NotFound /> }
    ]
}

const backOffice = {
    path: "/admin",
    element: <PrivateRoute element={<AdminLayout />} roles={["admin"]} />,
    children: [
        { index: true, element: <Tablero /> },
        { path: "barrios", element: <BarriosAdmin /> },
        { path: "barrios/nuevo", element: <NuevoBarrio /> },
        { path: "barrios/desactivados", element: <Navigate to="/admin/barrios?estado=desactivados" replace /> },
        { path: "barrios/:id/editar", element: <EditarBarrio /> },
        { path: "barrios/:id/borrar", element: <Navigate to="/admin/barrios" replace /> },
        { path: "clientes", element: <ClientesAdmin /> },
        { path: "clientes/nuevo", element: <NuevoCliente /> },
        { path: "clientes/:id", element: <DetalleClienteAdmin /> },
        { path: "clientes/:id/editar", element: <EditarCliente /> },
        { path: "clientes/:id/borrar", element: <Navigate to="/admin/clientes" replace /> },
        { path: "usuarios", element: <Usuarios /> },
        { path: "*", element: <NotFound /> }
    ]
}

export const router = createBrowserRouter([
    {
        element: <AppLayout />,
        errorElement: <NotFound />,
        children: [frontOffice, backOffice]
    }
])
