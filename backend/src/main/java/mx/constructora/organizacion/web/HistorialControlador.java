package mx.constructora.organizacion.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import mx.constructora.organizacion.aplicacion.ServicioHistorial;
import mx.constructora.organizacion.aplicacion.ServicioHistorial.CambioRegistro;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Historial de un registro de catálogo (I4): personas, usuarios, materiales, proveedores,
 * contratos, paquetes, clientes, frentes, prototipos, unidades de medida y categorías. Lo ve quien
 * puede ver el registro; las columnas que no debe ver (el precio, el monto) no salen.
 */
@RestController
@RequestMapping("/api/v1/historial")
@Tag(name = "Historial")
class HistorialControlador {

  private final ServicioHistorial servicio;

  HistorialControlador(ServicioHistorial servicio) {
    this.servicio = servicio;
  }

  @GetMapping("/{entidad}/{id}")
  @Operation(
      operationId = "historialRegistro",
      summary = "Altas, cambios y bajas de un registro, del más reciente al más viejo (200)")
  List<CambioRegistro> historial(@PathVariable String entidad, @PathVariable long id) {
    return servicio.historial(entidad, id);
  }
}
