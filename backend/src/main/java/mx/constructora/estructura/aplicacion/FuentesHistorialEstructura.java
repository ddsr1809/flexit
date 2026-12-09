package mx.constructora.estructura.aplicacion;

import java.util.List;
import java.util.Set;
import mx.constructora.compartido.Autorizacion;
import mx.constructora.compartido.FuenteHistorial;
import mx.constructora.compartido.Permisos;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Historial de contratos, paquetes, clientes, frentes y prototipos, para la pestaña de su ficha. El
 * de un contrato lo ve quien lo puede abrir (el residente, solo los suyos: ADR-006) y el monto solo
 * quien ve costos, igual que en la ficha.
 */
@Configuration
class FuentesHistorialEstructura {

  @Bean
  FuenteHistorial historialContratos(ServicioContratos contratos) {
    return FuenteHistorial.de(
        "contratos",
        "estructura",
        List.of("contrato"),
        id -> {
          contratos.contrato(id);
          return Autorizacion.tieneAlguno(Permisos.COSTO_VER_TODO, Permisos.COSTO_VER_PROPIO)
              ? Set.of()
              : Set.of("monto");
        });
  }

  @Bean
  FuenteHistorial historialPaquetes() {
    return deLaEstructura("paquetes", "paquete");
  }

  @Bean
  FuenteHistorial historialClientes() {
    return deLaEstructura("clientes", "cliente");
  }

  @Bean
  FuenteHistorial historialFrentes() {
    return deLaEstructura("frentes", "frente");
  }

  @Bean
  FuenteHistorial historialPrototipos() {
    return deLaEstructura("prototipos", "prototipo");
  }

  /** Catálogos que solo abre quien ve toda la estructura (la misma regla que su pantalla). */
  private static FuenteHistorial deLaEstructura(String entidad, String tabla) {
    return FuenteHistorial.de(
        entidad,
        "estructura",
        List.of(tabla),
        FuenteHistorial.conAlguno(Permisos.ESTRUCTURA_VER_TODO));
  }
}
