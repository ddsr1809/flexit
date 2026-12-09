package mx.constructora.compartido;

import java.util.List;
import java.util.Set;
import java.util.function.LongFunction;
import org.springframework.security.access.AccessDeniedException;

/**
 * De dónde sale la pestaña «Historial» de una ficha (I4). Cada módulo publica un bean por catálogo
 * con las tablas cuya bitácora lleva el id del registro y quién la puede ver; {@code organizacion}
 * arma el historial con {@link Bitacora} y pone el nombre de quien hizo cada cambio.
 */
public interface FuenteHistorial {

  /** Nombre en la ruta {@code /api/v1/historial/{entidad}/{id}}: personas, materiales… */
  String entidad();

  /** Esquema de las tablas. */
  String esquema();

  /** Tablas cuyo renglón de bitácora lleva el id del registro (argumento 0 del trigger). */
  List<String> tablas();

  /**
   * Revisa que quien consulta pueda ver el historial del registro y devuelve las columnas que no
   * debe ver (por ejemplo, el precio). Sin permiso lanza {@link AccessDeniedException}; si el
   * registro está fuera de su alcance, {@link ErrorNegocio} 404.
   */
  Set<String> verificar(long id);

  /** Fuente con las tablas dadas y su verificación. */
  static FuenteHistorial de(
      String entidad, String esquema, List<String> tablas, LongFunction<Set<String>> verificar) {
    return new Simple(entidad, esquema, List.copyOf(tablas), verificar);
  }

  /** Verificación que solo pide alguno de los permisos y no oculta columnas. */
  static LongFunction<Set<String>> conAlguno(String... permisos) {
    return id -> {
      if (!Autorizacion.tieneAlguno(permisos)) {
        throw new AccessDeniedException("Sin permiso para ver este historial");
      }
      return Set.of();
    };
  }

  /** La implementación de {@link #de}. */
  record Simple(
      String entidad, String esquema, List<String> tablas, LongFunction<Set<String>> verificador)
      implements FuenteHistorial {

    @Override
    public Set<String> verificar(long id) {
      return verificador.apply(id);
    }
  }
}
