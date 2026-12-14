export default function Tabla({ columnas, children }) {
    return (
        <div className="overflow-x-auto rounded-2xl border border-lila/30 bg-white">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-lila/20 text-left text-xs uppercase tracking-wide text-violeta/60">
                        {columnas.map(({ texto, className = "" }) => (
                            <th key={texto} scope="col" className={`px-4 py-3 sm:px-5 ${className}`}>
                                {texto}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>{children}</tbody>
            </table>
        </div>
    )
}

export function Fila({ children }) {
    return <tr className="border-b border-lila/10 last:border-0 hover:bg-papel/60">{children}</tr>
}

export function Celda({ children, className = "" }) {
    return <td className={`px-4 py-3 sm:px-5 ${className}`}>{children}</td>
}
