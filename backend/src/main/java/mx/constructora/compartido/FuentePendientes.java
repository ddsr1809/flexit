package mx.constructora.compartido;

import static io.swagger.v3.oas.annotations.media.Schema.RequiredMode.REQUIRED;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/**
 * De dónde sale «Mis pendientes» del Inicio (I6). Cada módulo publica un bean que cuenta lo que le
 * toca a quien consulta, con las mismas consultas de sus bandejas y búsquedas: el mismo alcance por
 * contrato (ADR-006) y sin lo que él mismo capturó cuando se trata de autorizar. Un módulo no
 * revisa permisos lanzando error: si a la persona no le toca algo, simplemente no lo cuenta.
 */
public interface FuentePendientes {

  /** Lo pendiente de quien consulta en este módulo; vacío si no le toca nada. */
  List<Pendiente> pendientes();

  /**
   * Cuántos hay de algo. {@code clave} es fija (la interfaz sabe a qué búsqueda lleva). Con {@code
   * hayMas}, la cuenta llegó al tope de la consulta y hay al menos {@code cuantos}.
   */
  record Pendiente(
      @Schema(
              requiredMode = REQUIRED,
              description =
                  "documentos-por-autorizar, documentos-por-aplicar, documentos-en-borrador,"
                      + " conteos-abiertos, aperturas-por-firmar, prestamos-vencidos,"
                      + " requisiciones-por-autorizar, requisiciones-por-surtir,"
                      + " requisiciones-en-borrador, pedidos-por-recibir, pedidos-por-enviar,"
                      + " por-comprar, incidentes-abiertos, personas-por-revisar")
          String clave,
      @Schema(requiredMode = REQUIRED) int cuantos,
      @Schema(requiredMode = REQUIRED, description = "Hay más de los que se contaron (tope)")
          boolean hayMas) {

    /** {@code cuantos} de una consulta que regresa a lo más {@code tope} renglones. */
    public static Pendiente de(String clave, int cuantos, int tope) {
      return new Pendiente(clave, cuantos, cuantos >= tope);
    }

    /** Una cuenta sin tope. */
    public static Pendiente de(String clave, int cuantos) {
      return new Pendiente(clave, cuantos, false);
    }
  }
}
