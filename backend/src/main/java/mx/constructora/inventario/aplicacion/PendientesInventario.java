package mx.constructora.inventario.aplicacion;

import java.util.ArrayList;
import java.util.List;
import mx.constructora.compartido.Autorizacion;
import mx.constructora.compartido.FuentePendientes;
import mx.constructora.compartido.Permisos;
import org.springframework.stereotype.Component;

/**
 * Lo pendiente del almacén para «Mis pendientes» (I6), con las mismas consultas que la bandeja de
 * autorizaciones y la búsqueda de documentos.
 *
 * <ul>
 *   <li>Quien autoriza: los documentos que esperan su visto bueno (nunca los suyos; el residente,
 *       solo los de sus contratos).
 *   <li>El almacén: documentos autorizados por aplicar, borradores (también los regresados),
 *       préstamos vencidos y conteos abiertos.
 *   <li>Administración: conteos abiertos (los cierra) y aperturas que esperan su firma;
 *       coordinación y dirección, las aperturas que esperan la suya.
 * </ul>
 */
@Component
class PendientesInventario implements FuentePendientes {

  private final ServicioMovimientos movimientos;
  private final ServicioConteos conteos;
  private final ServicioAperturas aperturas;
  private final ServicioPrestamos prestamos;

  PendientesInventario(
      ServicioMovimientos movimientos,
      ServicioConteos conteos,
      ServicioAperturas aperturas,
      ServicioPrestamos prestamos) {
    this.movimientos = movimientos;
    this.conteos = conteos;
    this.aperturas = aperturas;
    this.prestamos = prestamos;
  }

  @Override
  public List<Pendiente> pendientes() {
    List<Pendiente> lista = new ArrayList<>();
    int tope = ServicioMovimientos.PAGINA_MAXIMA;
    if (Autorizacion.tieneAlguno(Permisos.VALE_AUTORIZAR, Permisos.DOCUMENTO_AUTORIZAR)) {
      lista.add(Pendiente.de("documentos-por-autorizar", movimientos.porAutorizar().size(), tope));
    }
    boolean captura = Autorizacion.tiene(Permisos.MOVIMIENTO_CAPTURAR);
    if (captura) {
      lista.add(
          Pendiente.de(
              "documentos-por-aplicar",
              movimientos.buscar(null, "autorizado", null, null, null, null, 0, tope).size(),
              tope));
      lista.add(
          Pendiente.de(
              "documentos-en-borrador",
              movimientos.buscar(null, "borrador", null, null, null, null, 0, tope).size(),
              tope));
      lista.add(Pendiente.de("prestamos-vencidos", prestamos.prestamos(null, null, true).size()));
    }
    // Ver conteos pide consultar el inventario, como la pantalla; administración además los cierra.
    boolean consulta =
        Autorizacion.tieneAlguno(
            Permisos.EXISTENCIAS_VER,
            Permisos.MOVIMIENTO_CAPTURAR,
            Permisos.VALE_AUTORIZAR,
            Permisos.DOCUMENTO_AUTORIZAR);
    if (consulta && (captura || Autorizacion.tiene(Permisos.ADMINISTRAR))) {
      long abiertos =
          conteos.conteos(null).stream().filter(c -> c.estado().equals("abierto")).count();
      lista.add(Pendiente.de("conteos-abiertos", (int) abiertos));
    }
    if (Autorizacion.tieneAlguno(Permisos.DOCUMENTO_AUTORIZAR, Permisos.ADMINISTRAR)) {
      lista.add(Pendiente.de("aperturas-por-firmar", aperturas.porFirmar()));
    }
    return lista;
  }
}
