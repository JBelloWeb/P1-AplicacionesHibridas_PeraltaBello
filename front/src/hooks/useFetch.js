import { useState, useEffect, useEffectEvent } from "react"

export function useFetch(fn, deps = []) {
    const [version, setVersion] = useState(0)
    const [resultado, setResultado] = useState({ clave: null, data: null, error: null, codigo: null })

    const clave = `${JSON.stringify(deps)}#${version}`
    const pedir = useEffectEvent(() => fn())

    useEffect(() => {
        let vigente = true
        pedir()
            .then((data) => {
                if (vigente) setResultado({ clave, data, error: null, codigo: null })
            })
            .catch((err) => {
                if (vigente) setResultado((prev) => ({ clave, data: prev.data, error: err.message, codigo: err.status ?? 0 }))
            })
        return () => {
            vigente = false
        }
    }, [clave])

    let estado = "ok"
    if (resultado.clave !== clave) estado = "cargando"
    else if (resultado.error) estado = "error"

    function recargar() {
        setVersion((v) => v + 1)
    }

    function setData(valor) {
        setResultado((prev) => ({
            ...prev,
            data: typeof valor === "function" ? valor(prev.data) : valor
        }))
    }

    return { data: resultado.data, estado, error: resultado.error, codigo: resultado.codigo, recargar, setData }
}
