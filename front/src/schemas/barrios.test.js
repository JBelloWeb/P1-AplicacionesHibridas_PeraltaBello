import { describe, it, expect } from "vitest"
import { barrioParcialSchema, barrioSchema } from "./barrios.js"
import { clienteSchema } from "./clientes.js"

const mensajes = (resultado) => resultado.error.issues.map((issue) => issue.message)

describe("barrioSchema", () => {
    it("convierte lo que llega del formulario: números desde texto y listas separadas por coma", () => {
        const barrio = barrioSchema.parse({
            nombre: " Boedo ",
            comuna: "5",
            cantidad_habitantes: "47306",
            superficie_km2: "",
            edificios_emblematicos: "Esquina Homero Manzi,  Café Margot , ",
            transporte_publico: { subtes: "Línea E", trenes: "", colectivos_principales: "" }
        })
        expect(barrio).toMatchObject({
            nombre: "Boedo",
            comuna: 5,
            cantidad_habitantes: 47306,
            edificios_emblematicos: ["Esquina Homero Manzi", "Café Margot"],
            transporte_publico: { subtes: ["Línea E"] }
        })
        expect(barrio.superficie_km2).toBeUndefined()
    })

    it.each([0, 16, "2.5"])("rechaza la comuna %s (van de 1 a 15, enteras)", (comuna) => {
        expect(barrioSchema.safeParse({ nombre: "Boedo", comuna }).success).toBe(false)
    })

    it("no acepta un año de fundación anterior a 1536 ni futuro", () => {
        const viejo = barrioSchema.safeParse({ nombre: "Boedo", comuna: 5, antiguedad_anio: 1500 })
        const futuro = barrioSchema.safeParse({ nombre: "Boedo", comuna: 5, antiguedad_anio: new Date().getFullYear() + 1 })
        expect(mensajes(viejo)).toContain("El año no puede ser anterior a la fundación de Buenos Aires (1536)")
        expect(futuro.success).toBe(false)
    })

    it("valida la imagen como URL, pero un campo vacío es válido (es opcional)", () => {
        expect(mensajes(barrioSchema.safeParse({ nombre: "Boedo", comuna: 5, img: "no-es-url" }))).toContain(
            "La imagen debe ser una URL válida"
        )
        expect(barrioSchema.safeParse({ nombre: "Boedo", comuna: 5, img: "" }).success).toBe(true)
    })
})

describe("barrioParcialSchema (PATCH)", () => {
    it("rechaza un PATCH sin ningún campo", () => {
        expect(mensajes(barrioParcialSchema.safeParse({}))).toContain("No se envió ningún campo para actualizar")
    })

    it("acepta un PATCH con un solo campo", () => {
        expect(barrioParcialSchema.parse({ cantidad_habitantes: "2000" })).toEqual({ cantidad_habitantes: 2000 })
    })
})

describe("clienteSchema", () => {
    it("limita la descripción a 500 caracteres", () => {
        const resultado = clienteSchema.safeParse({ nombre: "Cliente", descripcion: "x".repeat(501) })
        expect(mensajes(resultado)).toContain("La descripción puede tener hasta 500 caracteres")
    })
})
