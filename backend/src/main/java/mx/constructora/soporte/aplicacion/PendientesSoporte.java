package mx.constructora.soporte.aplicacion;

import java.util.List;
import mx.constructora.compartido.Autorizacion;
import mx.constructora.compartido.FuentePendientes;
import mx.constructora.compartido.Permisos;
import org.springframework.stereotype.Component;

/**
 * Incidentes abiertos para «Mis pendientes» (I6): solo a quien los atiende. Quien reporta los sigue
 * en «Mis reportes»; no son trabajo suyo.
 */
@Component
class PendientesSoporte implements FuentePendientes {

  private final ServicioIncidentes incidentes;

  PendientesSoporte(ServicioIncidentes incidentes) {
    this.incidentes = incidentes;
  }

  @Override
  public List<Pendiente> pendientes() {
    if (!Autorizacion.tiene(Permisos.INCIDENTE_ATENDER)) {
      return List.of();
    }
    return List.of(
        Pendiente.de("incidentes-abiertos", incidentes.incidentes("abierto", null, null).size()));
  }
}
