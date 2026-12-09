package mx.constructora.organizacion.aplicacion;

import java.util.List;
import java.util.Set;
import java.util.function.LongFunction;
import mx.constructora.compartido.FuenteHistorial;
import mx.constructora.compartido.Permisos;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Historial de personas y de usuarios (con sus roles), para la pestaña de su ficha. */
@Configuration
class FuentesHistorialOrganizacion {

  @Bean
  FuenteHistorial historialPersonas() {
    return FuenteHistorial.de(
        "personas",
        "organizacion",
        List.of("persona"),
        FuenteHistorial.conAlguno(Permisos.PERSONAS_ADMINISTRAR));
  }

  /**
   * {@code usuario_rol} lleva el id del usuario en su bitácora: los roles que se le dan o se le
   * quitan salen en el mismo historial (sin repetir su id).
   */
  @Bean
  FuenteHistorial historialUsuarios() {
    LongFunction<Set<String>> soloAdministracion =
        FuenteHistorial.conAlguno(Permisos.USUARIOS_ADMINISTRAR);
    return FuenteHistorial.de(
        "usuarios",
        "organizacion",
        List.of("usuario", "usuario_rol"),
        id -> {
          soloAdministracion.apply(id);
          return Set.of("usuario_id");
        });
  }
}
