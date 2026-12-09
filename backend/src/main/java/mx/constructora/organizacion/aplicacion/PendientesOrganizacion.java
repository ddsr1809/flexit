package mx.constructora.organizacion.aplicacion;

import java.util.List;
import mx.constructora.compartido.Autorizacion;
import mx.constructora.compartido.FuentePendientes;
import mx.constructora.compartido.Permisos;
import org.springframework.stereotype.Component;

/**
 * Personas marcadas «para revisar» (apodos, nombres incompletos de la migración) para «Mis
 * pendientes» (I6): solo a quien administra personas.
 */
@Component
class PendientesOrganizacion implements FuentePendientes {

  private final ServicioPersonas personas;

  PendientesOrganizacion(ServicioPersonas personas) {
    this.personas = personas;
  }

  @Override
  public List<Pendiente> pendientes() {
    if (!Autorizacion.tiene(Permisos.PERSONAS_ADMINISTRAR)) {
      return List.of();
    }
    return List.of(
        Pendiente.de(
            "personas-por-revisar", personas.buscar(null, true).size(), ServicioPersonas.LIMITE));
  }
}
