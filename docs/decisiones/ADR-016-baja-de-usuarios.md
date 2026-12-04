# ADR-016 · Baja de usuarios: desactivar siempre, borrar solo sin historia

**Contexto.** Desde V002 un usuario "se desactiva, nunca se borra": el rol `app` no tiene `DELETE`
sobre `organizacion.usuario`, porque la bitácora y los documentos (vales, conteos, firmas de
apertura, cargas, incidentes) lo siguen nombrando. Pero la columna `activo` no se podía cambiar
desde el sistema: no había endpoint ni botón, y la única salida era un `UPDATE` a mano en la base.
Además hace falta quitar los usuarios dados de alta por error (nombre mal escrito, usuario
duplicado) que nunca entraron a trabajar.

**Decisión.**

- **Desactivar y reactivar** con `PATCH /api/v1/usuarios/{id}` (`{"activo": false|true}`, con
  `If-Match`: `organizacion.usuario` gana `version` en V013, como todo registro editable). Al
  desactivar se borran sus renglones de `organizacion.sesion`: la siguiente petición de esa persona
  recibe 401 y el login responde `CUENTA_INACTIVA`. Lo que hizo lo sigue nombrando.
- **Borrar** con `DELETE /api/v1/usuarios/{id}`, solo si el usuario **no tiene historia**:
  - ningún renglón de `compartido.bitacora` con su `usuario_id`, salvo los de su propia cuenta
    (alta, roles, segundo factor), y
  - ninguna FK que lo cite (documentos, firmas, conteos, cargas, notas, contratos asignados).

  Si tiene historia responde 409 `USUARIO_CON_HISTORIA` y hay que desactivarlo. Un residente
  asignado a contratos cuenta como historia: se le quitan los contratos primero o se desactiva.
- La app **sigue sin `DELETE`** sobre `organizacion.usuario`. Borra solo por la función
  `organizacion.borrar_usuario(id)` (SECURITY DEFINER): revisa la empresa del contexto y la
  historia, borra segundo factor, roles, usuario y sesiones, y deja el `DELETE` en la bitácora con
  el antes y quién lo hizo. Así la regla vale aunque alguien llame a la base sin pasar por la API.
- Nadie se desactiva ni se borra a sí mismo (409 `USUARIO_PROPIO`); como quien lo intenta tiene
  `usuarios:administrar` y está activo, la empresa nunca se queda sin administración activa.
- Ambos requieren `usuarios:administrar`. Botones *Desactivar/Reactivar* y *Borrar* (con
  confirmación) en la pantalla *Usuarios*.

**Consecuencias.**

- La baja normal de una persona que deja la empresa es desactivarla; borrar es para corregir altas
  por error.
- La bitácora no tiene índice por `usuario_id`: revisar la historia recorre las filas de la
  empresa. Borrar es raro y se acepta; si la bitácora crece mucho, se agrega el índice.
- El ID de un usuario borrado puede quedar en `compartido.bitacora.usuario_id` solo en los
  renglones de su propia cuenta, y el renglón del `DELETE` conserva su usuario y nombre.
