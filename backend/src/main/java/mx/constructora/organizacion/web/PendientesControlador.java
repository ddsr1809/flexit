package mx.constructora.organizacion.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import mx.constructora.compartido.FuentePendientes.Pendiente;
import mx.constructora.organizacion.aplicacion.ServicioPendientes;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Cuántos pendientes tiene el usuario en sesión (I6): documentos por autorizar o aplicar,
 * requisiciones por surtir, pedidos por recibir, conteos abiertos, incidentes… Solo lo que su rol
 * le deja hacer, con el alcance de sus contratos.
 */
@RestController
@RequestMapping("/api/v1/pendientes")
@Tag(name = "Inicio")
class PendientesControlador {

  private final ServicioPendientes servicio;

  PendientesControlador(ServicioPendientes servicio) {
    this.servicio = servicio;
  }

  @GetMapping
  @Operation(operationId = "misPendientes", summary = "Lo pendiente del usuario en sesión")
  List<Pendiente> pendientes() {
    return servicio.pendientes();
  }
}
