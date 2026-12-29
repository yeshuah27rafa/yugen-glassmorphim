# Backend de Yūgen Renovación

Este servicio es la API de la nueva versión. Tendrá su propio servicio, variables de entorno, secretos, sesiones y base de datos. No reutilizará credenciales ni datos de producción.

## Estado

La base del servicio, las reglas de inventario/pedidos y el esquema inicial se están construyendo en la rama `renovacion-integral-redesign`. El API de producción permanece en el repositorio `Yugen`, bajo `yugen-proyecto/backend`; se revisa únicamente como referencia de comportamiento y contratos.

## Dominio inicial

- Productos, obras y colecciones editoriales.
- Existencias, reservas y movimientos de inventario con historial.
- Proveedores y órdenes de compra/recepción de mercancía.
- Pedidos con snapshots de precio y estados de pago/entrega.
- Verificación manual de pago Yappy, con estado pendiente y registro de quién lo verifica.
- Comprobantes guardados fuera de rutas públicas y accesibles solo desde el detalle administrativo de un pedido.
- Clientes, cuentas administrativas y auditoría.

Los importes se guardan como enteros en centavos para evitar errores de redondeo. El API nunca debe confiar en el precio enviado por el navegador. Un comprobante no equivale a pago confirmado: solo una acción administrativa explícita cambia el estado de pago.

## Desarrollo local

1. En Windows, ejecuta `./scripts/start-local-db.ps1`. Esto inicia otra instancia en el puerto 27018 con una base propia de renovación; no cambia el servicio MongoDB que ya use el puerto 27017.
2. Copia `.env.example` a `.env` y conserva `MONGODB_DB_NAME=yugen_renovacion_dev`.
3. Ejecuta `npm ci`, `npm run admin:create` para crear la primera cuenta propietaria y luego `npm run dev`.
4. Desde la raíz del sitio, ejecuta `npm run dev`. Vite envía `/api` a `http://127.0.0.1:4000`, nunca al backend de producción.

MongoDB local usa un replica set de un solo nodo para que las reservas, recepciones y cambios de estado se confirmen con transacciones.

El despliegue de prueba requerirá un servicio y una base de datos separados en Render/MongoDB Atlas. No se configura desde este archivo y no se apunta a producción.

En el entorno local los comprobantes se guardan en `backend/.private/payment-proofs`. Antes de desplegar un entorno compartido se debe configurar almacenamiento privado persistente para esos archivos; el almacenamiento del disco local no se publica ni se sirve como contenido estático.


