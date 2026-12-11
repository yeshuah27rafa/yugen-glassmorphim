# Yugen Platforming

Nueva línea de experimentación para la renovación integral de Yugen. Este repositorio contiene exclusivamente el frontend React/Vite; no replica el backend ni modifica la instalación original.

## Dirección del rediseño

- Identidad editorial de Yugen: piezas curadas, relación con las obras y narrativa propia.
- Glassmorphism selectivo: navegación, capas flotantes, paneles y superficies de trabajo.
- Nueva distribución de tienda y administración, con jerarquía, ritmo y navegación responsive.
- Conservación de rutas, contratos de API, autenticación, CSRF, cookies y flujos funcionales existentes.

## Desarrollo

```bash
npm ci
cp .env.example .env
npm run dev
```

Configura `VITE_API_URL` cuando conectes el backend existente. No se incluyen secretos ni credenciales privadas.

## Referencia de origen

La base funcional proviene del frontend de Yugen en `fase12-v1.2.8`. El backend sigue siendo un servicio independiente. Los cambios aquí no se propagan al repositorio ni al despliegue original.
