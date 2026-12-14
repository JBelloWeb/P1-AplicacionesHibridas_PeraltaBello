import { useSyncExternalStore } from "react"

// Render (plan gratuito) apaga la API después de ~15 minutos sin uso y el primer
// pedido tarda hasta un minuto en despertarla. Este módulo registra si hay algún
// pedido "lento" en curso; la vista (AvisoServidor) se suscribe y muestra el aviso.
// Así el servicio de API no sabe nada de la interfaz.

const DEMORA_AVISO_MS = 3000

let lentos = 0
const oyentes = new Set()

function avisar() {
    oyentes.forEach((oyente) => oyente())
}

function suscribir(oyente) {
    oyentes.add(oyente)
    return () => oyentes.delete(oyente)
}

const hayLentos = () => lentos > 0

export async function medirPedido(promesa) {
    let marcado = false
    const timer = setTimeout(() => {
        marcado = true
        lentos++
        avisar()
    }, DEMORA_AVISO_MS)
    try {
        return await promesa
    } finally {
        clearTimeout(timer)
        if (marcado) {
            lentos--
            avisar()
        }
    }
}

export function useServidorLento() {
    return useSyncExternalStore(suscribir, hayLentos)
}
