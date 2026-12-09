package mx.constructora.organizacion.aplicacion;

import static io.swagger.v3.oas.annotations.media.Schema.RequiredMode.REQUIRED;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import mx.constructora.compartido.Bitacora;
import mx.constructora.compartido.Bitacora.Entrada;
import mx.constructora.compartido.ErrorNegocio;
import mx.constructora.compartido.FuenteHistorial;
import mx.constructora.organizacion.DirectorioUsuarios;
import mx.constructora.organizacion.DirectorioUsuarios.UsuarioResumen;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Historial de un registro para la pestaña «Historial» de su ficha (I4): sale de la bitácora y
 * lleva el nombre de quien hizo cada cambio. Cada catálogo publica su {@link FuenteHistorial} con
 * sus tablas y quién lo puede ver; sin fuente, no hay historial.
 */
@Service
public class ServicioHistorial {

  /** Renglones de bitácora que se regresan, del más reciente al más viejo. */
  public static final int LIMITE = 200;

  /** Una columna que cambió, con su valor de antes y el de después como texto. */
  public record CampoCambiado(
      @Schema(requiredMode = REQUIRED, description = "Columna de la tabla") String campo,
      String antes,
      String despues) {}

  /** Un alta, cambio o baja del registro. */
  public record CambioRegistro(
      @Schema(requiredMode = REQUIRED) OffsetDateTime fecha,
      @Schema(requiredMode = REQUIRED, description = "INSERT, UPDATE o DELETE") String operacion,
      @Schema(
              requiredMode = REQUIRED,
              description = "Tabla del cambio: la del registro o una ligada (roles del usuario)")
          String tabla,
      @Schema(description = "Quién lo hizo; vacío si fue el sistema") String usuario,
      @Schema(requiredMode = REQUIRED) List<CampoCambiado> campos) {}

  private final Map<String, FuenteHistorial> fuentes;
  private final Bitacora bitacora;
  private final DirectorioUsuarios directorio;

  public ServicioHistorial(
      List<FuenteHistorial> fuentes, Bitacora bitacora, DirectorioUsuarios directorio) {
    this.fuentes =
        fuentes.stream().collect(Collectors.toMap(FuenteHistorial::entidad, fuente -> fuente));
    this.bitacora = bitacora;
    this.directorio = directorio;
  }

  /**
   * Los cambios del registro {@code id} de {@code entidad} (personas, usuarios, materiales…).
   *
   * @throws ErrorNegocio 404 si la entidad no tiene historial o el registro está fuera del alcance
   */
  @Transactional(readOnly = true)
  public List<CambioRegistro> historial(String entidad, long id) {
    FuenteHistorial fuente = fuentes.get(entidad);
    if (fuente == null) {
      throw ErrorNegocio.noEncontrado(
          "HISTORIAL_NO_DISPONIBLE", "No hay historial para " + entidad);
    }
    Set<String> ocultas = fuente.verificar(id);
    List<Entrada> entradas =
        bitacora.cambios(fuente.esquema(), fuente.tablas(), id, ocultas, LIMITE);
    Map<Long, String> nombres = nombres(entradas);
    return entradas.stream()
        .map(
            e ->
                new CambioRegistro(
                    e.fecha(),
                    e.operacion(),
                    e.tabla(),
                    e.usuarioId() == null
                        ? null
                        : nombres.getOrDefault(e.usuarioId(), "Usuario " + e.usuarioId()),
                    e.campos().stream()
                        .map(c -> new CampoCambiado(c.campo(), c.antes(), c.despues()))
                        .toList()))
        .toList();
  }

  private Map<Long, String> nombres(List<Entrada> entradas) {
    Set<Long> ids =
        entradas.stream()
            .map(Entrada::usuarioId)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());
    Map<Long, String> nombres = new HashMap<>();
    if (!ids.isEmpty()) {
      for (UsuarioResumen usuario : directorio.buscar(ids)) {
        nombres.put(usuario.id(), usuario.nombre());
      }
    }
    return nombres;
  }
}
