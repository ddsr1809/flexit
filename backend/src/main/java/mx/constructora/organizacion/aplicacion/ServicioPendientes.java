package mx.constructora.organizacion.aplicacion;

import java.util.List;
import mx.constructora.compartido.FuentePendientes;
import mx.constructora.compartido.FuentePendientes.Pendiente;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * «Mis pendientes» del Inicio (I6): junta lo que cada módulo cuenta para quien consulta con su
 * {@link FuentePendientes}. Cada fuente decide qué le toca según sus permisos; aquí no se decide
 * nada de negocio. Un pendiente en cero también sale: le dice a la persona que está al día.
 */
@Service
public class ServicioPendientes {

  private final List<FuentePendientes> fuentes;

  public ServicioPendientes(List<FuentePendientes> fuentes) {
    this.fuentes = List.copyOf(fuentes);
  }

  /** Lo pendiente del usuario en curso, de todos los módulos, en una sola lectura. */
  @Transactional(readOnly = true)
  public List<Pendiente> pendientes() {
    return fuentes.stream().flatMap(f -> f.pendientes().stream()).toList();
  }
}
