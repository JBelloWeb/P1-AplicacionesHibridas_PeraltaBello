import { createContext, useContext } from "react"

export const SessionContext = createContext(null)

export const useUsuario = () => useContext(SessionContext).usuario
export const useLogin = () => useContext(SessionContext).login
export const useLogout = () => useContext(SessionContext).logout
export const useActualizarUsuario = () => useContext(SessionContext).actualizarUsuario
export const useEsAdmin = () => useContext(SessionContext).usuario?.rol === "admin"
