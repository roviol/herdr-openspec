## 1. Confirmación y controles

- [x] 1.1 Actualizar los ayudantes de `model.js` y la confirmación en `main.js` para preguntar siempre si sincronizar al archivar, con Sí, No y Cancelar, incluyendo el número de tareas pendientes cuando corresponda.
- [x] 1.2 Capturar raíz, máquina y change en la confirmación e invalidarla al cambiar de proyecto antes de elegir.
- [x] 1.3 Eliminar el botón Sincronizar de Activo y Panorama, `requestSync` y la opción Sincronizar primero; conservar Aplicar y Actualizar.

## 2. Ejecución en segundo plano

- [x] 2.1 Ejecutar mediante `cx.spawn` y `exec` el CLI con `archive <change> --yes --json` para Sí y añadir `--skip-specs` para No, usando la raíz y máquina capturadas y manteniendo la validación.
- [x] 2.2 Asociar el estado ocupado a máquina, raíz y change; bloquear ejecuciones duplicadas y liberar el estado ante éxito, código de error o excepción sin reintentos automáticos.
- [x] 2.3 Refrescar los activos e invalidar la caché de archivados tras el éxito, sin modificar la selección ni el estado del proyecto que se haya enfocado mientras tanto.

## 3. Notificación del resultado

- [x] 3.1 Verificar la API de toast de Herdr y conectar la notificación final; si no está disponible, implementar el toast temporal sobre el panel según el diseño.
- [x] 3.2 Mostrar un único toast breve por operación: sincronizado y archivado, archivado sin sincronizar, archivado sin delta specs o error con su causa resumida; identificar el proyecto original cuando cambie el foco.

## 4. Verificación y documentación

- [x] 4.1 Cubrir con pruebas la decisión Sí/No/Cancelar, los argumentos ejecutados y el caso sin delta specs, comprobando que No no modifica las specs principales mediante una prueba del CLI en un proyecto temporal.
- [x] 4.2 Verificar error y excepción sin archivado alternativo, bloqueo de duplicados, cambio de proyecto con changes homónimos y liberación del estado ocupado.
- [ ] 4.3 Comprobar en Activo y Panorama que no queda un botón Sincronizar, que no se abre un chat al archivar, que el panel sigue navegable y que el toast permanece visible tras desaparecer la fila; verificar también Aplicar y Actualizar.
- [x] 4.4 Actualizar `README.md`, `RECIPE.md` y comentarios afectados para describir la elección de sincronización, ejecución en segundo plano y toast.
- [x] 4.5 Ejecutar `npm test`, el check de Herdr si está disponible y `openspec validate archive-with-optional-background-sync --strict`; registrar los resultados y cualquier limitación de la verificación visual.

La prueba del flujo y la validación estricta de OpenSpec pasaron. Las pruebas temporales con el CLI confirmaron que Sí actualiza las specs, No las deja intactas y un change sin delta specs se archiva correctamente. La suite completa falla en dos pruebas existentes del escáner que reciben stdout vacío de sus procesos hijo. El check de Herdr no pudo conectarse al servidor X y queda pendiente la comprobación visual.
