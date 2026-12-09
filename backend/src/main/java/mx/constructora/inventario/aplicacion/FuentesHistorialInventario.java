package mx.constructora.inventario.aplicacion;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import mx.constructora.compartido.FuenteHistorial;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Historial de los documentos del almacén, conteos y aperturas, para la pestaña «Historial» de su
 * documento (I5): los cambios del encabezado con quién y cuándo. Lo ve quien puede abrir el
 * documento y con lo que ese documento le muestra: el flete del vale y el valor de la apertura solo
 * si los ve en el documento. Las llaves de otras tablas no se muestran.
 */
@Configuration
class FuentesHistorialInventario {

  static final Set<String> LLAVES_MOVIMIENTO =
      Set.of(
          "almacen_id",
          "almacen_destino_id",
          "proveedor_id",
          "solicitante_id",
          "movimiento_origen_id",
          "conteo_id",
          "prestamo_id",
          "archivo_id",
          "usuario_captura",
          "usuario_autoriza",
          "usuario_aplica",
          "idempotencia");

  static final Set<String> LLAVES_CONTEO = Set.of("almacen_id", "usuario_crea", "usuario_cierra");

  static final Set<String> LLAVES_APERTURA =
      Set.of(
          "almacen_id",
          "conteo_id",
          "movimiento_id",
          "usuario_crea",
          "firma_coordinacion",
          "firma_administracion");

  @Bean
  FuenteHistorial historialMovimientos(ServicioMovimientos movimientos) {
    return FuenteHistorial.de(
        "movimientos",
        "inventario",
        List.of("movimiento"),
        id ->
            movimientos.movimiento(id).flete() == null
                ? conOtra(LLAVES_MOVIMIENTO, "flete")
                : LLAVES_MOVIMIENTO);
  }

  @Bean
  FuenteHistorial historialConteos(ServicioConteos conteos) {
    return FuenteHistorial.de(
        "conteos",
        "inventario",
        List.of("conteo"),
        id -> {
          conteos.conteo(id);
          return LLAVES_CONTEO;
        });
  }

  @Bean
  FuenteHistorial historialAperturas(ServicioAperturas aperturas) {
    return FuenteHistorial.de(
        "aperturas",
        "inventario",
        List.of("apertura"),
        id ->
            aperturas.apertura(id).resumen().importe() == null
                ? conOtra(LLAVES_APERTURA, "importe")
                : LLAVES_APERTURA);
  }

  private static Set<String> conOtra(Set<String> llaves, String columna) {
    Set<String> todas = new HashSet<>(llaves);
    todas.add(columna);
    return Set.copyOf(todas);
  }
}
