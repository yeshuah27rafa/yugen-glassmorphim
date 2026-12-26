# YUGEN — progreso de renovación

**Leyenda:** `[x]` verificación técnica confirmada; `[~]` implementación realizada, pendiente de revisión visual; `[ ]` pendiente de implementación.

Última actualización: 2026-12-26  
Rama: `redesign/edition-con-faja`  
Punto de partida: `10399744113182abfd48f85a6486bd4ff5c09844`

## Estado por fase

### Fase 1 — Arquitectura
- [~] Entrada única de estilos con orden de capas `reset`, `tokens`, `base`, `components` y `pages`.
- [~] Reglas heredadas trasladadas desde `global.css` a `legacy-components.css`; `global.css` eliminado.
- [~] Hojas exploratorias `night-transmission.css` y `neo-tokyo-system.css` eliminadas.
- [~] Tokens semánticos `--bg`, `--fg`, `--fg-muted`, `--link`, `--border` y `--focus` para las cuatro salas.
- [~] La ruta activa selecciona la sala visual.
- [~] `useApi` incorpora caché de 30 s, revalidación de datos caducados y cancelación de lecturas.
- [~] Migrar progresivamente reglas heredadas a CSS Modules por componente; el kit y componentes nuevos ya usan módulos.
- [~] Crear primitivas compartidas Button, Field, Select, Drawer, Sheet, Dialog, Toast, Tabs, Skeleton, EmptyState y ErrorState; ConfirmDialog usa showModal.
- [~] Los tokens semánticos ahora incluyen los tonos atmosféricos por sala; las nuevas reglas de atmósfera consumen variables. Revisar y migrar colores crudos que permanecen en CSS heredado a CSS Modules.
- [ ] Ejecutar `npm ci` en entorno local/reproducible; el entorno de ejecución no permitió preparar un clon local para ejecutarlo.
- [x] Build de producción Vercel confirmado en el commit `6b930c2`: `npm run build`, 1763 módulos transformados, 3.31 s; preview alias responde HTTP 200.

### Fase 2 — Regresiones
- [~] Montar el formulario de contacto en Inicio y conservar el endpoint existente.
- [~] El sistema de tokens por sala proporciona texto oscuro y superficies claras para las rutas de cuenta y administración; pendiente de inspección visual AA.
- [~] Mostrar piezas, cantidad, disponibilidad y precio revalidado antes de enviar la solicitud; conservar el resumen de confirmación.
- [~] Unificar etiquetas Carrito y Favoritos; retirar 'Guardar pieza' y reemplazar flechas/cierres tipográficos usados como iconos por Lucide.
- [~] Header móvil mantiene Menú a la izquierda, marca centrada y Buscar a la derecha; el aviso de administración se mantiene fuera del flujo de compra.
- [ ] Revisar contraste visual y accesibilidad del header y aviso en capturas.

### Fase 3 — Dirección de arte
- [~] Definir atmósferas y tokens por sala; Inicio usa sala nocturna, Recién llegadas activa sala Showa y las rutas de catálogo, obras y cuenta seleccionan su sala.
- [ ] Revisar visualmente las cuatro salas y ajustar cada ruta; no hay capturas de navegador disponibles sin una integración externa autorizada.
- [~] Incorporar atmósferas diferenciadas: gradientes lunares y luz difusa en noche, papel y contraste de tinta en ukiyo-e, trama halftone decorativa en Showa y superficies lisas en Ma.
- [ ] Revisar estas atmósferas en capturas reales y corregir cualquier conflicto de contraste.
- [~] Añadir barrido de tinta y niebla animada por capas entre cambios de superficie, con respeto a prefers-reduced-motion.
- [ ] Completar fondos y recursos editoriales específicos de cada sala.
- [ ] Revisar tipografía, fajas, lomos, fondos y estados por superficie.

### Fase 4 — Navegación, carrito y favoritos
- [~] Menú con estados skeleton, loaded, error y vacío, cierre Escape, foco atrapado, restauración de foco y bloqueo de scroll.
- [~] Búsqueda global usa Dialog nativo; la vista previa de solicitud conserva y restaura el foco con navegación contenida.
- [~] Carrito con cantidades limitadas 1–10, revalidación de precios/disponibilidad y vaciado al cerrar sesión. El contenido persiste en el navegador; la sincronización con una cuenta requiere confirmar un endpoint de backend existente, sin modificarlo.
- [~] Favoritos optimistas con rollback ante error, contador y Toast compartido con acceso a Favoritos y acción Deshacer al quitar.

### Fase 5 — Páginas
- [~] Catálogo con vistas Por obra y Lista; el panel de filtros móvil ahora atrapa y restaura el foco.
- [~] En Inicio, seleccionar una obra carga sus piezas reales desde `/products?work=slug` y muestra precio y acción de carrito en el carril.
- [~] Añadir vista rápida de producto en Drawer y galería con miniaturas, swipe y lightbox nativo.
- [~] Añadir transición de ruta con View Transitions cuando el navegador las soporta y fallback CSS con movimiento reducido.
- [ ] Revisar la vista rápida, lightbox y transiciones en capturas reales; completar agrupación de obras por categoría.
- [~] Crear indicador compartido de pasos Carrito, Datos y Confirmación; unificar PriceBlock en tarjetas, vista rápida y detalle.
- [~] Guardar el borrador de contacto y entrega en sessionStorage durante la sesión y limpiarlo al enviar correctamente.
- [~] Organizar Cuenta en tabs Solicitudes, Datos, Seguridad y Privacidad, conservando perfil, correo, contraseña, exportación y eliminación de cuenta.
- [~] La pantalla Datos muestra la revisión de piezas, disponibilidad y precio, permite reintentar y revalida antes del envío.
- [~] Hacer sticky el resumen de piezas en escritorio y convertir la entrega en opciones seleccionables por fila; el flujo sigue sin cobro en línea.
- [ ] Completar estados visuales de solicitud y vista de privacidad.

### Fase 6 — Administración
- [~] Separar StoreLayout y AdminLayout; el área administrativa ya no monta el header, footer ni drawers comerciales.
- [~] Topbar separada, breadcrumbs por sección, sidebar sticky en escritorio y drawer de módulos con showModal en móvil.
- [~] Solicitudes mantiene el detalle seleccionado en `?id=` y usa ConfirmDialog para borrar; el filtro por estado usa controles accesibles.
- [~] Editor de piezas en Drawer con vista previa principal, indicador de cambios sin guardar y confirmación antes de descartar.
- [~] Indicadores del resumen abren Solicitudes, Clientes, Piezas y Mensajes con filtros iniciales por estado, verificación, disponibilidad o stock.
- [~] Resumen incorpora cola de trabajo con las cinco solicitudes nuevas más antiguas, enlazadas a su detalle por `?id=`.
- [ ] Añadir prioridad por tiempo pendiente cuando la API proporcione reglas de SLA o vencimiento.
- [~] Añadir ConfirmDialog nativo con showModal y sustituir window.confirm en retención, piezas, obras, categorías, mensajes y solicitudes; la eliminación de cuentas ofrece elección explícita para anonimizar o eliminar el historial.
- [~] Los flujos modificados respetan la convención de no usar el operador unario `!`.

## Supuestos y límites
- Los cambios con `[~]` están implementados en código, pero no se consideran visualmente aprobados hasta revisar capturas reales.
- No se modifica backend, endpoints, payloads, cookies, autenticación ni `vercel.json`.
- Se conserva el flujo de solicitud sin cobro en línea.
- No se añaden servicios de pago ni automatizaciones externas.
- `lucide-react` se incorporó como dependencia con lockfile actualizado y un componente Icon compartido; quedan iconos SVG heredados por migrar.
- Los datos de obras, productos, categorías, solicitudes y clientes siguen procediendo de la API existente.
- La revisión visual no se considera aprobada por el mero estado READY de Vercel.
- TinyFish y cualquier navegador o integración externa no solicitada quedan fuera del flujo.

## Verificación pendiente
- `npm ci` aún no se ejecuta. Vercel ejecutó `npm install` y `npm run build` correctamente.
- axe-core y contraste AA por ruta: no se ejecutó auditoría automatizada.
- Playwright con API simulada: no hay Playwright ni suite de pruebas en el repositorio actual; no se ejecutó.
- Medición LCP menor a 2.5 s y CLS menor a 0.1; controles táctiles pendientes de revisar en capturas.
- Capturas reales de la app a 390 px y 1366 px. La lectura HTTP del HTML no sustituye la inspección visual; no se marca ninguna pantalla como visualmente lista.
