# YUGEN — progreso de renovación

Última actualización: 2026-12-26  
Rama: `redesign/edition-con-faja`  
Punto de partida: `10399744113182abfd48f85a6486bd4ff5c09844`

## Estado por fase

### Fase 1 — Arquitectura
- [x] Entrada única de estilos con orden de capas `reset`, `tokens`, `base`, `components` y `pages`.
- [x] Reglas heredadas trasladadas desde `global.css` a `legacy-components.css`; `global.css` eliminado.
- [x] Hojas exploratorias `night-transmission.css` y `neo-tokyo-system.css` eliminadas.
- [x] Tokens semánticos `--bg`, `--fg`, `--fg-muted`, `--link`, `--border` y `--focus` para las cuatro salas.
- [x] La ruta activa selecciona la sala visual.
- [x] `useApi` incorpora caché de 30 s, revalidación de datos caducados y cancelación de lecturas.
- [ ] Migrar progresivamente reglas heredadas a CSS Modules por componente.
- [x] Crear primitivas compartidas Button, Field, Select, Drawer, Sheet, Dialog, Toast, Tabs, Skeleton, EmptyState y ErrorState; ConfirmDialog usa showModal.
- [ ] Revisar todos los usos heredados de colores directos y migrar reglas restantes a CSS Modules.
- [ ] Verificar instalación limpia y build.

### Fase 2 — Regresiones
- [x] Montar el formulario de contacto en Inicio y conservar el endpoint existente.
- [x] El sistema de tokens por sala proporciona texto oscuro y superficies claras para las rutas de cuenta y administración; pendiente de inspección visual AA.
- [x] Mostrar piezas, cantidad, disponibilidad y precio revalidado antes de enviar la solicitud; conservar el resumen de confirmación.
- [x] Unificar etiquetas Carrito y Favoritos; retirar 'Guardar pieza' y reemplazar flechas/cierres tipográficos usados como iconos por SVG.
- [x] Header móvil mantiene Menú a la izquierda, marca centrada y Buscar a la derecha; el aviso de administración se mantiene fuera del flujo de compra.
- [ ] Revisar contraste visual y accesibilidad del header y aviso en capturas.

### Fase 3 — Dirección de arte
- [x] Definir atmósferas y tokens por sala; Inicio usa sala nocturna, Recién llegadas activa sala Showa y las rutas de catálogo, obras y cuenta seleccionan su sala.
- [ ] Revisar visualmente las cuatro salas y ajustar cada ruta; no hay capturas de navegador disponibles sin una integración externa autorizada.
- [x] Incorporar atmósferas diferenciadas: gradientes lunares y luz difusa en noche, papel y contraste de tinta en ukiyo-e, trama halftone decorativa en Showa y superficies lisas en Ma.
- [ ] Revisar estas atmósferas en capturas reales y corregir cualquier conflicto de contraste.
- [x] Añadir barrido de tinta y niebla animada por capas entre cambios de superficie, con respeto a prefers-reduced-motion.
- [ ] Completar fondos y recursos editoriales específicos de cada sala.
- [ ] Revisar tipografía, fajas, lomos, fondos y estados por superficie.

### Fase 4 — Navegación, carrito y favoritos
- [x] Menú con estados skeleton, loaded, error y vacío, cierre Escape, foco atrapado, restauración de foco y bloqueo de scroll.
- [x] Carrito con cantidades limitadas 1–10, sincronización al iniciar sesión, revalidación de precios/disponibilidad y vaciado al cerrar sesión.
- [x] Favoritos optimistas con rollback ante error, contador, aviso, acceso a Favoritos y deshacer al quitar.

### Fase 5 — Páginas
- [x] Catálogo con vistas Por obra y Lista; el panel de filtros móvil ahora atrapa y restaura el foco.
- [x] En Inicio, seleccionar una obra carga sus piezas reales desde `/products?work=slug` y muestra precio y acción de carrito en el carril.
- [x] Añadir vista rápida de producto en Drawer y galería con miniaturas, swipe y lightbox nativo.
- [x] Añadir transición de ruta con View Transitions cuando el navegador las soporta y fallback CSS con movimiento reducido.
- [ ] Revisar la vista rápida, lightbox y transiciones en capturas reales; completar agrupación de obras por categoría.
- [x] Crear indicador compartido de pasos Carrito, Datos y Confirmación; conservar PriceBlock existente.
- [x] Guardar el borrador de contacto y entrega en sessionStorage durante la sesión y limpiarlo al enviar correctamente.
- [x] Organizar Cuenta en tabs Solicitudes, Datos, Seguridad y Privacidad, conservando perfil, correo, contraseña, exportación y eliminación de cuenta.
- [x] La pantalla Datos muestra la revisión de piezas, disponibilidad y precio, permite reintentar y revalida antes del envío.
- [x] Hacer sticky el resumen de piezas en escritorio y convertir la entrega en opciones seleccionables por fila; el flujo sigue sin cobro en línea.
- [ ] Completar estados visuales de solicitud y vista de privacidad.

### Fase 6 — Administración
- [x] Separar StoreLayout y AdminLayout; el área administrativa ya no monta el header, footer ni drawers comerciales.
- [x] Topbar separada, breadcrumbs por sección y navegación lateral sticky en escritorio; móvil conserva navegación desplazable.
- [x] Solicitudes mantiene el detalle seleccionado en `?id=` y usa ConfirmDialog para borrar; el filtro por estado usa controles accesibles.
- [x] Editor de piezas en Drawer con vista previa principal, indicador de cambios sin guardar y confirmación antes de descartar.
- [ ] Convertir la cola de trabajo en una vista priorizada por urgencia y tiempo pendiente.
- [x] Añadir ConfirmDialog nativo con showModal y sustituir window.confirm en retención, piezas, obras, categorías, mensajes y solicitudes; la eliminación de cuentas ofrece elección explícita para anonimizar o eliminar el historial.

## Supuestos y límites
- No se modifica backend, endpoints, payloads, cookies, autenticación ni `vercel.json`.
- Se conserva el flujo de solicitud sin cobro en línea.
- No se añaden servicios de pago ni automatizaciones externas.
- Los datos de obras, productos, categorías, solicitudes y clientes siguen procediendo de la API existente.
- La revisión visual no se considera aprobada por el mero estado READY de Vercel.
- TinyFish y cualquier navegador o integración externa no solicitada quedan fuera del flujo.

## Verificación pendiente
- `npm ci` y `npm run build` ejecutados en un entorno reproducible.
- axe-core y contraste AA por ruta.
- Playwright con API simulada, capturas 390 px y 1366 px y revisión visual de cada captura.
- LCP menor a 2.5 s, CLS menor a 0.1 y controles táctiles de al menos 44 px.
- Capturas reales de la app. El preview puede estar protegido por autenticación de Vercel; no se declarará verificado hasta poder inspeccionarlo visualmente.
