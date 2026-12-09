package mx.constructora.compartido;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lectura de {@code compartido.bitacora} para el historial de un registro (I4): cada alta, cambio o
 * baja con quién y cuándo, y solo las columnas que cambiaron. La escribe el trigger {@code
 * fn_bitacora}; aquí nunca se modifica. Quién puede ver qué lo decide cada {@link FuenteHistorial}.
 */
@Service
public class Bitacora {

  /** Columnas que nunca se muestran: llaves, versión, columnas calculadas y de la migración. */
  public static final Set<String> SIEMPRE_OCULTAS =
      Set.of("id", "empresa_id", "version", "nombre_normal", "creado", "creada", "origen_carga");

  /** Una columna que cambió: el valor de antes y el de después, como texto (vacío si no tenía). */
  public record Campo(String campo, String antes, String despues) {}

  /**
   * Un renglón de la bitácora.
   *
   * @param operacion {@code INSERT}, {@code UPDATE} o {@code DELETE}
   * @param usuarioId quién lo hizo; vacío si fue el sistema
   */
  public record Entrada(
      long id,
      OffsetDateTime fecha,
      String operacion,
      Long usuarioId,
      String tabla,
      List<Campo> campos) {}

  /** Una columna de un renglón, como sale de la consulta. */
  record Fila(
      long id,
      OffsetDateTime fecha,
      String operacion,
      Long usuarioId,
      String tabla,
      String campo,
      String antes,
      String despues) {}

  // Las columnas que cambiaron se sacan en la base: las llaves de antes y después cuyo valor es
  // distinto. Un alta trae todas las que tienen valor; una baja, todas las que tenía.
  private static final String CAMBIOS =
      """
      WITH entradas AS (
        SELECT id, fecha, operacion, usuario_id, tabla, antes, despues
          FROM compartido.bitacora
         WHERE empresa_id = :empresa AND esquema = :esquema AND tabla IN (:tablas)
           AND registro_id = :registro
         ORDER BY fecha DESC, id DESC
         LIMIT :limite)
      SELECT e.id, e.fecha, e.operacion, e.usuario_id, e.tabla, c.campo, c.antes, c.despues
        FROM entradas e
        LEFT JOIN LATERAL (
             SELECT k.campo, e.antes ->> k.campo AS antes, e.despues ->> k.campo AS despues
               FROM jsonb_object_keys(coalesce(e.antes, '{}'::jsonb) || coalesce(e.despues, '{}'::jsonb))
                    AS k(campo)
              WHERE (e.antes -> k.campo) IS DISTINCT FROM (e.despues -> k.campo)
                AND (e.antes ->> k.campo IS NOT NULL OR e.despues ->> k.campo IS NOT NULL)) c
          ON true
       ORDER BY e.fecha DESC, e.id DESC, c.campo
      """;

  private final JdbcClient jdbc;

  public Bitacora(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /**
   * Los últimos {@code limite} renglones del registro en esas tablas, del más reciente al más
   * viejo. Un cambio que solo tocó columnas ocultas no aparece; un alta o una baja siempre.
   *
   * @param ocultas columnas que quien consulta no debe ver, además de {@link #SIEMPRE_OCULTAS}
   */
  @Transactional(readOnly = true)
  public List<Entrada> cambios(
      String esquema, List<String> tablas, long registroId, Set<String> ocultas, int limite) {
    if (tablas.isEmpty()) {
      return List.of();
    }
    List<Fila> filas =
        jdbc.sql(CAMBIOS)
            .param("empresa", ContextoEmpresa.requerida().empresaId())
            .param("esquema", esquema)
            .param("tablas", List.copyOf(tablas))
            .param("registro", registroId)
            .param("limite", limite)
            .query(Fila.class)
            .list();

    Map<Long, Entrada> entradas = new LinkedHashMap<>();
    for (Fila fila : filas) {
      Entrada entrada =
          entradas.computeIfAbsent(
              fila.id(),
              id ->
                  new Entrada(
                      id,
                      fila.fecha(),
                      fila.operacion(),
                      fila.usuarioId(),
                      fila.tabla(),
                      new ArrayList<>()));
      if (fila.campo() != null
          && !SIEMPRE_OCULTAS.contains(fila.campo())
          && !ocultas.contains(fila.campo())) {
        entrada.campos().add(new Campo(fila.campo(), fila.antes(), fila.despues()));
      }
    }
    return entradas.values().stream()
        .filter(e -> !e.campos().isEmpty() || !"UPDATE".equals(e.operacion()))
        .map(
            e ->
                new Entrada(
                    e.id(),
                    e.fecha(),
                    e.operacion(),
                    e.usuarioId(),
                    e.tabla(),
                    List.copyOf(e.campos())))
        .toList();
  }
}
