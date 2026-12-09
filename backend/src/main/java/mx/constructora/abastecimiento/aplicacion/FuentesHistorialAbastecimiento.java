package mx.constructora.abastecimiento.aplicacion;

import java.util.List;
import java.util.Set;
import mx.constructora.compartido.FuenteHistorial;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Historial de requisiciones y pedidos, para la pestaña «Historial» de su documento (I5): los
 * cambios del encabezado (enviar, autorizar, rechazar, cerrar, cancelar) con quién y cuándo. Lo ve
 * quien puede abrir el documento (el residente, solo los de sus contratos: ADR-006). Las llaves de
 * otras tablas no se muestran: quién hizo cada cambio ya va en el renglón del historial.
 */
@Configuration
class FuentesHistorialAbastecimiento {

  static final Set<String> LLAVES_REQUISICION =
      Set.of("contrato_id", "frente_id", "almacen_id", "usuario_captura", "usuario_autoriza");

  static final Set<String> LLAVES_PEDIDO =
      Set.of("proveedor_id", "almacen_id", "usuario_captura", "usuario_envia");

  @Bean
  FuenteHistorial historialRequisiciones(ServicioRequisiciones requisiciones) {
    return FuenteHistorial.de(
        "requisiciones",
        "abastecimiento",
        List.of("requisicion"),
        id -> {
          requisiciones.requisicion(id);
          return LLAVES_REQUISICION;
        });
  }

  @Bean
  FuenteHistorial historialPedidos(ServicioPedidos pedidos) {
    return FuenteHistorial.de(
        "pedidos",
        "abastecimiento",
        List.of("pedido"),
        id -> {
          pedidos.pedido(id);
          return LLAVES_PEDIDO;
        });
  }
}
