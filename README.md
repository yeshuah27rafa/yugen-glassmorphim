# Yugen — Redesign

Frontend independiente para la renovación visual de Yugen. Este repositorio contiene únicamente la aplicación React/Vite; no incluye ni replica el backend.

## Desarrollo

```bash
npm install
cp .env.example .env
npm run dev
```

Configura `VITE_API_URL` cuando conectes el backend existente. Las credenciales y variables privadas no se almacenan en este repositorio.

## Base funcional

Derivado del frontend de Yugen `fase12-v1.2.8` (`d01b799`). La API client y los flujos existentes se conservan como puntos de integración; el backend debe conectarse por separado.
