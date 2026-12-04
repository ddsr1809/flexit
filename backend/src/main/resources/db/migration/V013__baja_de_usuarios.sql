-- V013 · Baja de usuarios: desactivar y borrar (ADR-016).
--
-- Desactivar: la app cambia `activo` con UPDATE (ya tenía el permiso). `version` hace que el
-- cambio exija If-Match, como todo registro editable (regla 12).
--
-- Borrar: la app sigue sin DELETE sobre organizacion.usuario. Solo puede borrar por
-- organizacion.borrar_usuario, que borra únicamente a quien nunca hizo nada en el sistema:
--   * ningún renglón de la bitácora a su nombre, salvo los de su propia cuenta (alta, roles,
--     segundo factor), y
--   * ninguna FK que lo cite (documentos, firmas, conteos, cargas, notas, contratos asignados…).
-- Quien ya tiene historia se desactiva: la bitácora y los documentos lo siguen nombrando.

ALTER TABLE organizacion.usuario ADD COLUMN version integer NOT NULL DEFAULT 0;

-- Resultado: 'borrado', 'no_existe' (no es de la empresa en curso) o 'con_historia'.
-- SECURITY DEFINER corre como migrador (BYPASSRLS): por eso filtra la empresa a mano.
-- El DELETE pasa por el trigger de bitácora: queda el renglón con el antes y quién lo borró.
CREATE FUNCTION organizacion.borrar_usuario(p_id bigint) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
DECLARE
  v_empresa bigint := compartido.empresa_actual();
  v_usuario text;
BEGIN
  IF v_empresa IS NULL THEN
    RAISE EXCEPTION 'borrar_usuario sin empresa en el contexto' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT u.usuario INTO v_usuario
    FROM organizacion.usuario u
   WHERE u.empresa_id = v_empresa AND u.id = p_id
     FOR UPDATE;
  IF NOT FOUND THEN
    RETURN 'no_existe';
  END IF;

  -- Lo que hizo en el sistema. Lo de su propia cuenta (alta, roles, segundo factor) no cuenta:
  -- eso se va con él. La bitácora no tiene índice por usuario; borrar es raro y se acepta el
  -- recorrido de las filas de la empresa.
  IF EXISTS (SELECT 1
               FROM compartido.bitacora b
              WHERE b.empresa_id = v_empresa
                AND b.usuario_id = p_id
                AND NOT (b.esquema = 'organizacion'
                         AND b.tabla IN ('usuario', 'usuario_rol', 'segundo_factor')
                         AND b.registro_id = p_id)) THEN
    RETURN 'con_historia';
  END IF;

  -- Cualquier FK que lo cite detiene el borrado; el bloque deshace lo que alcanzó a borrar.
  BEGIN
    DELETE FROM organizacion.segundo_factor WHERE empresa_id = v_empresa AND usuario_id = p_id;
    DELETE FROM organizacion.usuario_rol WHERE empresa_id = v_empresa AND usuario_id = p_id;
    DELETE FROM organizacion.usuario WHERE empresa_id = v_empresa AND id = p_id;
  EXCEPTION WHEN foreign_key_violation THEN
    RETURN 'con_historia';
  END;

  -- Sus sesiones abiertas terminan con él.
  DELETE FROM organizacion.sesion WHERE principal_name = v_usuario;
  RETURN 'borrado';
END
$$;

REVOKE ALL ON FUNCTION organizacion.borrar_usuario(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION organizacion.borrar_usuario(bigint) TO app;
