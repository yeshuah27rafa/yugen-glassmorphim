# Criterios de operación — Yūgen Renovación

## Operación del negocio reflejada en el sistema

- El primer modelo operativo parte de inventario físico y compras a proveedores/mayoristas, con preferencia por abastecimiento local.
- Yappy se manejará inicialmente con verificación manual. El sistema registra la referencia y el envío de comprobante; el pago solo se confirma cuando una persona autorizada lo verifica.
- La entrega puede ser retiro, entrega local o envío nacional. El sistema no presupone DHL ni una integración internacional.
- Los precios y totales se calculan en el servidor y se copian al pedido como snapshots.
- La disponibilidad se descuenta mediante reservas verificables para evitar vender dos veces la última unidad.
- Las compras a proveedores, recepciones parciales, ajustes y daños deben generar movimientos de inventario auditables.

## Aislamiento

- El API nuevo se ejecuta como otro servicio y usa el nombre de base `yugen_renovacion_*`.
- Tokens, cookies, credenciales, almacenamiento y datos de este entorno son exclusivos.
- No hay copia automática ni lectura cruzada desde la base productiva.
- La implementación no despliega servicios ni crea bases externas por su cuenta.

## Orden de desarrollo

1. Contratos y reglas de datos del catálogo, stock, proveedores y pedidos.
2. Acceso administrativo y de clientes con sesiones separadas.
3. Catálogo y edición de productos, obras y colecciones.
4. Inventario, compras y proveedores.
5. Creación de pedidos, pago pendiente/verificado y transición de entrega.
6. Adaptar el frontend a estos contratos y revisar los flujos con las referencias visuales.
7. Conectar el servicio a una base de pruebas separada y desplegar cuando la configuración esté disponible.
