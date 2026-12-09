package mx.constructora.importacion.aplicacion;

import java.util.List;
import java.util.Set;
import mx.constructora.compartido.FuenteHistorial;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Historial de una carga de migración, para la pestaña «Historial» de su documento (I5): quién la
 * subió, validó, confirmó o revirtió y cuándo. Lo ve quien puede abrir la carga (administración).
 * Los parámetros y las llaves de usuario no se muestran: quién hizo cada cambio ya va en el renglón
 * del historial.
 */
@Configuration
class FuentesHistorialImportacion {

  static final Set<String> LLAVES_CARGA =
      Set.of("parametros", "usuario_id", "confirmada_por", "revertida_por");

  @Bean
  FuenteHistorial historialCargas(ServicioImportacion importacion) {
    return FuenteHistorial.de(
        "cargas",
        "migracion",
        List.of("carga"),
        id -> {
          importacion.carga(id);
          return LLAVES_CARGA;
        });
  }
}
