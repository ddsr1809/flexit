package mx.constructora.catalogo.aplicacion;

import java.util.List;
import java.util.Set;
import mx.constructora.compartido.Autorizacion;
import mx.constructora.compartido.FuenteHistorial;
import mx.constructora.compartido.Permisos;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Historial de materiales, proveedores, unidades de medida y categorías, para la pestaña de su
 * ficha. Lo ve quien ve la pantalla; el precio de referencia, solo quien ve precios o costos.
 */
@Configuration
class FuentesHistorialCatalogo {

  @Bean
  FuenteHistorial historialMateriales() {
    return FuenteHistorial.de(
        "materiales",
        "catalogo",
        List.of("material"),
        id ->
            Autorizacion.tieneAlguno(
                    Permisos.PRECIO_VER, Permisos.COSTO_VER_TODO, Permisos.CATALOGO_EDITAR)
                ? Set.of()
                : Set.of("precio_referencia"));
  }

  @Bean
  FuenteHistorial historialProveedores() {
    return FuenteHistorial.de(
        "proveedores",
        "catalogo",
        List.of("proveedor"),
        FuenteHistorial.conAlguno(Permisos.CATALOGO_EDITAR));
  }

  @Bean
  FuenteHistorial historialUnidadesMedida() {
    return FuenteHistorial.de(
        "unidades-medida",
        "catalogo",
        List.of("unidad_medida"),
        FuenteHistorial.conAlguno(Permisos.ESTRUCTURA_VER_TODO, Permisos.CATALOGO_EDITAR));
  }

  @Bean
  FuenteHistorial historialCategorias() {
    return FuenteHistorial.de(
        "categorias",
        "catalogo",
        List.of("categoria"),
        FuenteHistorial.conAlguno(Permisos.ESTRUCTURA_VER_TODO, Permisos.CATALOGO_EDITAR));
  }
}
