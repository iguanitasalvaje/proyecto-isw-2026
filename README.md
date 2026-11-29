# Six Seven Transmisiones – Sistema de Gestión Operativa

Sistema integral de gestión de transmisiones en vivo, eventos, inventario técnico, liquidaciones financieras y control de acceso basado en roles para la productora **Six Seven Transmisiones**.

---

## 1\. Descripción General

El sistema automatiza la operación logística y financiera de la productora, permitiendo coordinar la planificación de eventos en terreno, la asignación de personal técnico con cálculo atómico de liquidaciones, la gestión de inventario y mermas con control de valor de reposición, el registro de auspicios y canjes, y la visualización consolidada de utilidad neta en tiempo real.

---

## 2\. Arquitectura y Tecnologías

### Frontend

* **Core**: React 19, React Router 7, Vite 8.
* **Estilos**: TailwindCSS y diseño adaptativo en modo oscuro.
* **Cliente API**: Servicio desacoplado en `client/src/services/api.js` con manejo de tokens JWT.

### Backend

* **Entorno**: Node.js 20+ (CommonJS) y Express 5.
* **Persistencia**: PostgreSQL 14+ mediante el cliente nativo `pg` con pool de conexiones administrado.
* **Migraciones**: Sistema transaccional DDL personalizado en `server/db/migrate.js` con verificación de checksum SHA-256 e impresiones de auditoría.
* **Seguridad &amp; RBAC**: JSON Web Tokens (`jsonwebtoken`) y cifrado de contraseñas mediante `bcryptjs` con un costo de trabajo de 12 rondas.

### Infraestructura y Producción

* **Gestor de Procesos**: PM2 para ejecución ininterrumpida y persistencia ante reinicios.
* **Entornos**: Compatible con PostgreSQL local, contenedores Docker y servicios en la nube (Neon / AWS RDS).

---

## 3\. Estructura del Repositorio

```
proyecto-isw-2026/
├── client/                     # Aplicación Frontend (React + Vite)
│   ├── src/
│   │   ├── components/         # Componentes reutilizables (Sidebar, UI, Modales)
│   │   ├── config/             # Configuración de roles y matriz de permisos RBAC
│   │   ├── pages/              # Vistas principales (Dashboard, Eventos, Inventario, etc.)
│   │   └── services/           # Cliente HTTP y utilidades de comunicación
│   ├── package.json
│   └── vite.config.js
│
└── server/                     # Aplicación Backend (Node.js + Express)
    ├── config/                 # Roles y constantes del sistema
    ├── db/                     # Script de conexión, pool, check y migraciones SQL
    │   └── migrations/         # Archivos DDL ordenados cronológicamente (001 a 005)
    ├── domain/                 # Reglas de negocio puras (Liquidación, Recargo Premium)
    ├── middleware/             # Autenticación JWT y autorización por roles
    ├── repositories/           # Capa de persistencia SQL desacoplada
    ├── routes/                 # Rutas de la API REST (/api/auth, /api/inventario, etc.)
    ├── scripts/                # Asistentes interactivos (crearDueno.js)
    ├── tests/                  # Suite de pruebas automáticas con node --test
    ├── app.js                  # Configuración de Express, middlewares y rutas
    ├── index.js                # Punto de entrada del servidor backend
    └── package.json

```

---

## 4\. Cobertura de Requerimientos Funcionales (RF)

| Requerimiento | Módulo             | Descripción y Funcionalidad                                                                         |
| ------------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| **RF1**       | Control de Acceso  | Autenticación JWT y control de acceso basado en roles (`DUENO`, `CONTADOR`, `JEFE_TECNICO`).        |
| **RF2**       | Eventos            | Agendamiento de transmisiones en vivo con validación de Precio Base mayor a cero.                   |
| **RF3**       | Finanzas / Eventos | Evaluación de riesgo financiero y alerta visual por falta de abono de garantía (50%).               |
| **RF4**       | Logística Humana   | Asignación de personal técnico mediante interfaz interactiva Drag &amp; Drop.                           |
| **RF5**       | Logística Física   | Asignación de Kits de equipamiento (Normales y Premium) con cálculo de recargo porcentual.          |
| **RF6**       | Rendición / Gastos | Carga de comprobantes digitales (boletas, peajes) asociados a eventos abiertos.                     |
| **RF7**       | Inventario         | Autorización excepcional de salida de kits incompletos/dañados con registro inmutable de auditoría. |
| **RF8**       | Auspicios          | Registro de aportes en especies (canjes) valorizados numéricamente en CLP.                          |
| **RF9**       | Inventario         | Registro individual de equipos, asignación a kits y seguimiento de valor de reposición.             |
| **RF10**      | Finanzas           | Cierre irreversible de jornada (*freeze* contable sobre gastos e ingresos del evento).              |
| **RF11**      | Auspicios          | Gestión de cobros pendientes y alertas de vencimiento de patrocinadores.                            |
| **RF12**      | Liquidaciones      | Cálculo atómico de liquidaciones en centésimas BigInt evitando errores de redondeo.                 |
| **RF13**      | Mermas / Auditoría | Consolidado mensual de mermas e impacto financiero por equipos dañados o perdidos.                  |
| **RF14**      | Reportes           | Dashboard ejecutivo de utilidad neta real filtrado por cliente, mes o temporada.                    |

---

## 5\. Guía de Instalación y Configuración Local

### Prerrequisitos

* **Node.js**: Versión 20.0.0 o superior.
* **PostgreSQL**: Instancia local o remota en versión 14+.

### Paso 1: Clonar el Repositorio

```
git clone https://github.com/iguanitasalvaje/proyecto-isw-2026.git
cd proyecto-isw-2026

```

### Paso 2: Configuración de Variables de Entorno del Backend

Crea el archivo `server/.env` basándote en la plantilla `.env.example`:

```
PORT=1303
DATABASE_URL="postgresql://usuario:password@localhost:5432/sixseven_db?schema=public"
JWT_SECRET="clave_secreta_super_segura_sixseven_2026_jwt"

```

### Paso 3: Instalación de Dependencias del Servidor

```
cd server
npm install

```

### Paso 4: Diagnóstico y Migración de la Base de Datos

Verifica la conectividad con PostgreSQL y ejecuta la suite de migraciones SQL:

```
# Diagnosticar conexión a la BD
npm run db:check

# Aplicar migraciones SQL transaccionales (001 a 005)
npm run db:migrate

```

### Paso 5: Registrar la Cuenta Inicial del Administrador (Dueño)

Ejecuta el asistente interactivo para crear el primer usuario con rol `DUENO`:

```
npm run db:crear-dueno

```

### Paso 6: Iniciar el Servidor Backend

```
npm run dev

```

*El backend quedará escuchando en `http://localhost:1303/api`.*

### Paso 7: Configuración e Inicio del Frontend

En una segunda terminal, navega a la carpeta `client`:

```
cd client
npm install
npm run dev

```

*Vite iniciará la interfaz gráfica en `http://localhost:5173`.*

---

## 6\. Despliegue en Servidor de Producción (SSH &amp; PM2)

Para actualizar el servidor de producción con los cambios más recientes de la rama `main`:

```
# 1. Conectarse al servidor vía SSH (como usuario35)
ssh usuario35@146.83.198.35 -p 1302

# 2. Navegar al repositorio y descargar el código
cd /home/usuario35/proyecto-isw-2026
git pull origin main

# 3. Aplicar migraciones de base de datos
cd server
npm run db:migrate

# 4. Reconstruir los archivos estáticos del frontend
cd ../client
npm run build

# 5. Reiniciar el proceso backend en PM2
cd ../server
pm2 restart backend --update-env
pm2 save

```

---

## 7\. Pruebas Automatizadas

El proyecto utiliza el ejecutor nativo de Node.js (`node --test`) para la ejecución de pruebas unitarias, de integración y de endpoints HTTP:

```
cd server

# Ejecutar suite de pruebas unitarias
npm test

# Ejecutar pruebas de integración con PostgreSQL temporal
npm run test:integration

# Ejecutar pruebas de integración HTTP / API REST
npm run test:http

```

---

## 8\. Licencia y Créditos

Desarrollado para la asignatura de **Ingeniería de Software** de la Universidad del Bío-Bío (UBB) por el equipo de **Six Seven Transmisiones**.
