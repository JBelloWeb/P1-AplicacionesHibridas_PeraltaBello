# Barriopoli — Final · Aplicaciones Híbridas

Los barrios de la Ciudad de Buenos Aires y los clientes que trabajan en ellos. API REST en Express + MongoDB con autenticación JWT, y un front en React con un **FrontOffice** público y un **BackOffice** de administración.

**Autores:** Peralta & Bello · Escuela Da Vinci · Aplicaciones Híbridas · 2026

## Sitio publicado

| | URL | Hosting |
|---|---|---|
| Front | https://barriopoli-ah-95d1b.web.app | Firebase Hosting |
| API | https://barriopoli-api.onrender.com/api | Render (plan gratuito) |
| Base de datos | MongoDB Atlas (M0) | — |

> La API está en el plan gratuito de Render, que la apaga después de ~15 minutos sin uso: la primera visita puede tardar hasta un minuto (el sitio muestra "Despertando el servidor…").
>
> **Usuario administrador:** las credenciales se entregan aparte junto con los `.env` (el repo es público). Cualquiera puede registrarse como usuario común desde el sitio.

---

## Stack

| Capa | Tecnología |
|---|---|
| Back | Node.js ≥ 22 · Express 5 · MongoDB Atlas (driver oficial v7) · Zod 4 · bcrypt · jsonwebtoken |
| Front | React 19 (con React Compiler) · Vite 8 · React Router · react-hook-form + Zod 4 · Tailwind CSS 4 · react-toastify |
| Tests | Vitest + Testing Library (front) · Playwright (recorrido E2E) · script de pruebas de la API |
| Deploy | Render (`render.yaml`) · Firebase Hosting (`front/firebase.json`) |

---

## Estructura

```
├── render.yaml              Servicio del back en Render (Blueprint)
├── back/                    API REST
│   ├── main.js              Express: CORS, JSON, routers, 404 y errores
│   ├── api/routes/          Routers: URI + middlewares de cada endpoint
│   ├── api/controllers/     Leen req, llaman al servicio, arman la respuesta
│   ├── services/            Lógica y acceso a MongoDB (+ índices, errores HTTP)
│   ├── middlewares/         validateToken / validateRol, validate (Zod), validateObjectId
│   ├── schemas/             Schemas Zod de cada entidad
│   ├── scripts/             crear-admin, limpiar-e2e, migrar-fechas
│   ├── e2e/api.mjs          Pruebas de la API (31 casos)
│   └── requests.http        Colección para REST Client
└── front/                   SPA React
    ├── src/router.jsx       Rutas: FrontOffice "/" y BackOffice "/admin"
    ├── src/layouts/         AppLayout · PublicLayout · AdminLayout
    ├── src/pages/public/    FrontOffice (solo lectura + login, registro, perfil)
    ├── src/pages/admin/     BackOffice (tablero y ABM)
    ├── src/components/      PrivateRoute, Tabla, Confirmar, Estado, Campo…
    ├── src/context/         Sesión (Context + sessionStorage)
    ├── src/hooks/           useFetch
    ├── src/services/        Llamadas a la API (una función por endpoint)
    ├── src/schemas/         Zod, con las mismas reglas que el back
    ├── e2e/recorrido.mjs    Recorrido E2E con Playwright (57 pasos)
    └── firebase.json        Hosting: SPA y caché
```

---

## Correr en local

Requisitos: Node.js ≥ 22, pnpm, y los `.env` (se entregan aparte; las variables están en los `.env.example`).

```bash
# Terminal 1 — API en http://localhost:3333/api
cd back
pnpm install
pnpm dev

# Terminal 2 — front en http://localhost:5173
cd front
pnpm install
pnpm dev
```

| Archivo | Variables |
|---|---|
| `back/.env` | `PORT`, `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES`, `CORS_ORIGIN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (ver `back/.env.example`) |
| `front/.env.development` | `VITE_API_URL=http://localhost:3333/api` |
| `front/.env.production` | URL pública de la API (versionado: no es secreto) |

Para crear el administrador en una base nueva: `pnpm crear-admin` en `back/` (usa `ADMIN_EMAIL` y `ADMIN_PASSWORD`).

### Scripts

| Dónde | Comando | Qué hace |
|---|---|---|
| back | `pnpm dev` / `pnpm start` | API con nodemon / en producción |
| back | `pnpm e2e` | 31 pruebas contra la API (`API_URL=… pnpm e2e` para otra URL) |
| back | `pnpm limpiar-e2e` | Borra los datos que dejan las pruebas |
| front | `pnpm test` | Tests de Vitest (schemas y componentes) · `pnpm test:coverage` con cobertura |
| front | `pnpm e2e` | Recorrido completo en el navegador (necesita API y front corriendo; `FRONT_URL` y `API_URL` para probar producción) |
| front | `pnpm lint` / `pnpm build` | ESLint / build de producción |
| front | `pnpm publicar` | Build + deploy a Firebase (no usar `pnpm deploy`: es un comando propio de pnpm) |

---

## Rutas del front

| Ruta | Acceso | Qué es |
|---|---|---|
| `/` | público | Inicio: presentación, cifras y mapa de comunas |
| `/barrios`, `/barrios/:id` | público | Listado con filtros en la URL (`q`, `comuna`, `linea`, `orden`) y detalle |
| `/login`, `/registro` | público | Si se llegó desde una página protegida, el login vuelve a ella |
| `/clientes`, `/clientes/:id` | con sesión | Clientes y sus barrios (solo lectura) |
| `/perfil` | con sesión | Cambiar nombre y contraseña |
| `/admin` | admin | Tablero con conteos |
| `/admin/barrios` (+ `nuevo`, `:id/editar`) | admin | Tabla con búsqueda y filtro activos/desactivados; desactivar y reactivar |
| `/admin/clientes` (+ `nuevo`, `:id`, `:id/editar`) | admin | Tabla, ficha con asociar/quitar barrios |
| `/admin/usuarios` | admin | Cambiar rol y eliminar cuentas |

---

## Endpoints

Base: `/api`. Errores: `400 { message, errores: [{ campo, mensaje }] }` (validación), `401` (sin token o token inválido), `403` (rol insuficiente), `404`, `409` (operación sobre la propia cuenta).

### Autenticación y usuarios

| Método | URI | Acceso | Notas |
|---|---|---|---|
| POST | `/auth/registro` | público | Crea un usuario con rol `user` |
| POST | `/auth/login` | público | `{ token, _id, nombre, email, rol }` |
| GET | `/usuarios/yo` | con sesión | Perfil propio |
| PATCH | `/usuarios/yo` | con sesión | Cambia el nombre (el rol no se puede tocar acá) |
| PATCH | `/usuarios/yo/password` | con sesión | `{ actual, password, confirmPassword }` |
| GET | `/usuarios` | admin | Lista sin contraseñas |
| GET | `/usuarios/:id` | admin | |
| PATCH | `/usuarios/:id` | admin | `{ rol }`; no sobre la propia cuenta (409) |
| DELETE | `/usuarios/:id` | admin | No sobre la propia cuenta (409) |

### Barrios

| Método | URI | Acceso | Notas |
|---|---|---|---|
| GET | `/barrios` | público | Filtros `q` (ignora acentos), `comuna`, `linea`, `orden` (`antiguedad`, `habitantes`, `superficie`) |
| GET | `/barrios?eliminado=true` | admin | Barrios desactivados |
| GET | `/barrios/lineas` | público | Líneas de transporte para el filtro |
| GET | `/barrios/:id` | público | Incluye el cliente asociado |
| POST | `/barrios` | admin | |
| PUT | `/barrios/:id` | admin | Reemplazo completo (conserva `creadoEn`) |
| PATCH | `/barrios/:id` | admin | Actualización parcial |
| DELETE | `/barrios/:id` | admin | Baja lógica |
| PATCH | `/barrios/:id/activar` | admin | Reactiva |

### Clientes

| Método | URI | Acceso | Notas |
|---|---|---|---|
| GET | `/clientes` | con sesión | Con `cantidad_barrios` |
| GET | `/clientes/:id` | con sesión | |
| GET | `/clientes/:id/barrios` | con sesión | Barrios del cliente |
| POST | `/clientes` | admin | |
| PUT | `/clientes/:id` | admin | |
| PATCH | `/clientes/:id` | admin | |
| DELETE | `/clientes/:id` | admin | Borra y libera sus barrios |
| PUT | `/clientes/:id/barrios/:barrioId` | admin | Asocia un barrio libre |
| DELETE | `/clientes/:id/barrios/:barrioId` | admin | Lo desasocia |

### Otros

| Método | URI | Acceso | Notas |
|---|---|---|---|
| GET | `/resumen` | admin | Conteos para el tablero |
| GET | `/salud` | público | Health check de Render (no consulta la base) |

---

## Modelo de datos (MongoDB)

| Colección | Campos principales | Índices |
|---|---|---|
| `usuarios` | `nombre`, `email`, `password` (hash bcrypt), `rol` (`user`/`admin`), `creadoEn`, `actualizadoEn` | `email` único |
| `barrios` | `nombre`, `comuna`, `img`, `cantidad_habitantes`, `superficie_km2`, `antiguedad_anio`, `edificios_emblematicos[]`, `transporte_publico{subtes[], trenes[], colectivos_principales[]}`, `clienteId`, `eliminado`, fechas | `comuna`, `clienteId` |
| `clientes` | `nombre`, `foto`, `descripcion`, fechas | — |

Relación **cliente 1 — N barrios** por referencia: cada barrio guarda `clienteId` (un barrio tiene a lo sumo un cliente). Se eligió referenciar en vez de embeber porque los barrios se consultan solos (listado público) y un barrio cambia de cliente sin tocar el documento del cliente.

---

## Checklist de la consigna

| Requisito | Dónde está |
|---|---|
| Back y front separados | `back/` (API REST) y `front/` (React), cada uno con su `package.json`, su deploy y sus variables |
| JWT | Firma en `back/services/usuarios.service.js` (`login`); verificación en `back/middlewares/auth.validate.js` (`validateToken` busca al usuario en la base en cada pedido, así un cambio de rol o una baja aplican al instante); en el front, `context/SessionProvider.jsx` y el header `Authorization` en `services/api.service.js` |
| Base de datos | MongoDB Atlas, `back/services/db.js`; índices en `back/services/indices.js` |
| Usuarios + 2 entidades | `usuarios`, `barrios`, `clientes` (con relación entre barrios y clientes) |
| CRUD de cada entidad | Barrios y clientes: GET/POST/PUT/PATCH/DELETE (tablas de arriba). Usuarios: alta por registro, lectura, cambio de rol, perfil y baja |
| BackOffice | `/admin`: `front/src/layouts/AdminLayout.jsx` + `front/src/pages/admin/` |
| FrontOffice | `/`: `front/src/layouts/PublicLayout.jsx` + `front/src/pages/public/` |
| Deploy en host gratuito | Render + Firebase Hosting (URLs arriba) |
| Validación de datos | Zod en el back (`back/schemas/` + middleware `validate`/`validateQuery`/`validateObjectId`) y en el front con las mismas reglas (`front/src/schemas/` + react-hook-form); errores por campo |
| Controladores · routers · servicios · middleware · schemas | `back/api/controllers/`, `back/api/routes/`, `back/services/`, `back/middlewares/`, `back/schemas/` |
| URIs correctas | Recursos en plural, la acción la da el verbo HTTP (`DELETE /barrios/:id`, no `/barrios/borrar`); subrecursos para la relación (`/clientes/:id/barrios/:barrioId`); `/usuarios/yo` para el propio perfil |
| Modelado de la base | Sección "Modelo de datos": referencia cliente → barrios, índices, baja lógica, fechas de alta y edición |
| Componentes funcionales y hooks | Todo el front; hooks propios `useFetch` y los de sesión (`useUsuario`, `useLogin`…); `useId`, `useEffectEvent`, `useSyncExternalStore` |
| División de componentes | `layouts/`, `pages/public`, `pages/admin`, `components/` reutilizables (`Tabla`, `Confirmar`, `Estado`, `Campo`) |
| Routers | `front/src/router.jsx` (`createBrowserRouter`, páginas con `lazy`) |
| PrivateRoute | `front/src/components/PrivateRoute.jsx`: protege `/admin` entero (rol admin) y las páginas con sesión; sin sesión manda a `/login` y después vuelve |
| Vistas separadas de la lógica de API | Las páginas no usan `fetch`: llaman a `front/src/services/*.service.js`, que usan `call()` (token, errores, 401) |
| Estado de la aplicación | Sesión en Context + `sessionStorage`; datos remotos con `useFetch` (cargando/error/vacío, recarga); filtros en la URL (`useSearchParams`); formularios con react-hook-form |

---

## Pruebas

- **API** (`back/e2e/api.mjs`, 31 casos): permisos 401/403/409, validaciones 400, perfil y contraseña, roles que cambian al instante, fechas, índices, orden y búsqueda sin acentos.
- **Front, unitarias y de componente** (`pnpm test`, 38 tests): schemas Zod, `PrivateRoute`, `Login` y `Perfil` (servicios mockeados, sin red).
- **Recorrido E2E** (`front/e2e/recorrido.mjs`, 57 pasos con Playwright): visitante, usuario y administrador de punta a punta, incluidos el celular, la API caída y el arranque en frío. Corre igual contra local y contra producción.

Todas las pruebas que crean datos los marcan como `E2E …` y los borran al terminar.
