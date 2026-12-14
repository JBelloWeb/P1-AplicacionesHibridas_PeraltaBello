import { useId } from "react"

export default function Campo({ label, registro, error, ...props }) {
    const id = useId()
    const idError = `${id}-error`

    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id} className="text-sm font-semibold text-violeta-oscuro">{label}</label>
            <input
                id={id}
                className={`campo ${error ? "border-red-400 focus:outline-red-400" : ""}`}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? idError : undefined}
                {...registro}
                {...props}
            />
            {error && <span id={idError} className="text-xs text-red-500">{error}</span>}
        </div>
    )
}
