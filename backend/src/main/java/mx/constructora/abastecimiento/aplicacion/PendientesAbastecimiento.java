package mx.constructora.abastecimiento.aplicacion;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import mx.constructora.abastecimiento.aplicacion.ServicioRequisiciones.ResumenRequisicion;
import mx.constructora.compartido.Autorizacion;
import mx.constructora.compartido.FuentePendientes;
import mx.constructora.compartido.Permisos;
import org.springframework.stereotype.Component;

/**
 * Lo pendiente de requisiciones y pedidos para «Mis pendientes» (I6). Sale de las mismas consultas
 * que las bandejas y búsquedas: el residente cuenta solo lo de sus contratos y nadie cuenta lo que
 * él mismo capturó para autorizar.
 *
 * <ul>
 *   <li>Coordinación y dirección: requisiciones por autorizar.
 *   <li>Quien pide (residente, coordinación): sus requisiciones en borrador o regresadas.
 *   <li>Almacén: requisiciones autorizadas con algo por surtir y pedidos enviados por recibir.
 *   <li>Compras: lo que falta comprar (renglones) y los pedidos en borrador por enviar.
 * </ul>
 */
@Component
class PendientesAbastecimiento implements FuentePendientes {

  private static final BigDecimal COMPLETO = new BigDecimal("100");

  private final ServicioRequisiciones requisiciones;
  private final ServicioPedidos pedidos;

  PendientesAbastecimiento(ServicioRequisiciones requisiciones, ServicioPedidos pedidos) {
    this.requisiciones = requisiciones;
    this.pedidos = pedidos;
  }

  @Override
  public List<Pendiente> pendientes() {
    List<Pendiente> lista = new ArrayList<>();
    int tope = ServicioRequisiciones.PAGINA_MAXIMA;
    if (Autorizacion.tiene(Permisos.DOCUMENTO_AUTORIZAR)) {
      lista.add(
          Pendiente.de("requisiciones-por-autorizar", requisiciones.porAutorizar().size(), tope));
    }
    if (Autorizacion.tiene(Permisos.REQUISICION_CREAR)) {
      lista.add(Pendiente.de("requisiciones-en-borrador", requisiciones.borradoresPropios()));
    }
    if (Autorizacion.tiene(Permisos.MOVIMIENTO_CAPTURAR)) {
      List<ResumenRequisicion> autorizadas =
          requisiciones.buscar("autorizada", null, null, null, null, 0, tope);
      long porSurtir = autorizadas.stream().filter(r -> r.avance().compareTo(COMPLETO) < 0).count();
      lista.add(
          new Pendiente("requisiciones-por-surtir", (int) porSurtir, autorizadas.size() >= tope));
      lista.add(
          Pendiente.de(
              "pedidos-por-recibir",
              pedidos.buscar("enviado", null, null, null, null, null, 0, tope).size(),
              ServicioPedidos.PAGINA_MAXIMA));
    }
    if (Autorizacion.tiene(Permisos.PEDIDO_CREAR)) {
      int renglones =
          pedidos.faltantes(null, null).stream().mapToInt(g -> g.faltantes().size()).sum();
      lista.add(Pendiente.de("por-comprar", renglones));
      lista.add(
          Pendiente.de(
              "pedidos-por-enviar",
              pedidos.buscar("borrador", null, null, null, null, null, 0, tope).size(),
              ServicioPedidos.PAGINA_MAXIMA));
    }
    return lista;
  }
}
