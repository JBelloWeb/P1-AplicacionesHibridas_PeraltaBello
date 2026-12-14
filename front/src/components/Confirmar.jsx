import { useEffect, useRef, useState } from "react"

export default function Confirmar({ abierto, titulo, children, textoConfirmar = "Confirmar", onConfirmar, onCancelar }) {
    const dialogo = useRef(null)
    const [enviando, setEnviando] = useState(false)

    useEffect(() => {
        const d = dialogo.current
        if (abierto && !d.open) d.showModal()
        if (!abierto && d.open) d.close()
    }, [abierto])

    async function confirmar() {
        setEnviando(true)
        try {
            await onConfirmar()
        } finally {
            setEnviando(false)
        }
    }

    return (
        <dialog
            ref={dialogo}
            onCancel={(e) => {
                e.preventDefault()
                if (!enviando) onCancelar()
            }}
            aria-labelledby="confirmar-titulo"
            className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-3xl border border-lila/40 bg-white p-0 text-tinta backdrop:bg-tinta/50"
        >
            <div className="flex flex-col gap-4 p-7">
                <h2 id="confirmar-titulo" className="text-xl font-bold text-violeta-oscuro">
                    {titulo}
                </h2>
                <div className="text-tinta/75">{children}</div>
                <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={onCancelar} disabled={enviando} className="btn-sec">
                        Cancelar
                    </button>
                    <button type="button" onClick={confirmar} disabled={enviando} className="btn-peligro disabled:opacity-50">
                        {enviando ? "Procesando…" : textoConfirmar}
                    </button>
                </div>
            </div>
        </dialog>
    )
}
