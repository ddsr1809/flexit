package mx.constructora.organizacion.aplicacion;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import mx.constructora.compartido.ContextoEmpresa;
import mx.constructora.compartido.ErrorNegocio;
import mx.constructora.compartido.Permisos;
import mx.constructora.compartido.Versiones;
import mx.constructora.organizacion.Rol;
import mx.constructora.organizacion.infraestructura.RepositorioUsuarios;
import mx.constructora.organizacion.infraestructura.RepositorioUsuarios.FilaUsuario;
import mx.constructora.organizacion.infraestructura.RepositorioUsuarios.ResultadoBorrado;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Alta, consulta, cambio y baja de usuarios de la empresa en curso. La baja normal es desactivar;
 * borrar solo se puede con quien nunca hizo nada en el sistema (ADR-016).
 */
@Service
public class ServicioUsuarios {

  /** Longitud mínima de contraseña. */
  public static final int CONTRASENA_MINIMA = 10;

  /** Datos para dar de alta un usuario. */
  public record NuevoUsuario(
      String usuario, String nombre, String correo, String contrasena, Set<String> roles) {}

  /** Nombre, correo y roles nuevos de un usuario. */
  public record CambioDatos(String nombre, String correo, Set<String> roles) {}

  private final RepositorioUsuarios repositorio;
  private final PasswordEncoder codificador;

  public ServicioUsuarios(RepositorioUsuarios repositorio, PasswordEncoder codificador) {
    this.repositorio = repositorio;
    this.codificador = codificador;
  }

  @PreAuthorize("hasAuthority('" + Permisos.USUARIOS_ADMINISTRAR + "')")
  @Transactional(readOnly = true)
  public List<FilaUsuario> listar() {
    return repositorio.listar(ContextoEmpresa.requerida().empresaId());
  }

  @PreAuthorize("hasAuthority('" + Permisos.USUARIOS_ADMINISTRAR + "')")
  @Transactional
  public FilaUsuario crear(NuevoUsuario nuevo) {
    Set<Rol> roles = roles(nuevo.roles());
    if (nuevo.contrasena().length() < CONTRASENA_MINIMA) {
      throw ErrorNegocio.invalido(
          "CONTRASENA_CORTA",
          "La contraseña debe tener al menos " + CONTRASENA_MINIMA + " caracteres");
    }
    long empresa = ContextoEmpresa.requerida().empresaId();
    String usuario = nuevo.usuario().trim().toLowerCase(Locale.ROOT);
    long id = insertar(empresa, usuario, nuevo);
    roles.forEach(rol -> repositorio.asignarRol(empresa, id, rol));
    return new FilaUsuario(
        id,
        usuario,
        nuevo.nombre().trim(),
        blancoANulo(nuevo.correo()),
        true,
        List.copyOf(roles),
        0);
  }

  /**
   * Desactiva o reactiva. Desactivar cierra sus sesiones abiertas en ese momento y el usuario ya no
   * puede entrar; todo lo que hizo lo sigue nombrando. Nadie se desactiva a sí mismo.
   *
   * @throws ErrorNegocio 412 si alguien lo cambió desde {@code version}
   */
  @PreAuthorize("hasAuthority('" + Permisos.USUARIOS_ADMINISTRAR + "')")
  @Transactional
  public FilaUsuario cambiarActivo(long id, int version, boolean activo) {
    var identidad = ContextoEmpresa.requerida();
    long empresa = identidad.empresaId();
    FilaUsuario actual = existente(repositorio.paraCambiar(empresa, id));
    if (!activo && identidad.usuarioId() == id) {
      throw ErrorNegocio.conflicto(
          "USUARIO_PROPIO",
          "No puedes desactivar tu propia cuenta: pídeselo a otra persona de administración.");
    }
    if (repositorio.cambiarActivo(empresa, id, version, activo) == 0) {
      throw Versiones.desactualizada();
    }
    if (!activo) {
      repositorio.cerrarSesiones(actual.usuario());
    }
    return existente(repositorio.buscar(empresa, id));
  }

  /**
   * Corrige nombre, correo y roles. Si cambian los roles, se cierran sus sesiones para que los
   * permisos nuevos valgan desde su siguiente entrada. Nadie se quita a sí mismo el permiso de
   * administrar usuarios: la empresa se quedaría sin quién lo regrese.
   *
   * @throws ErrorNegocio 412 si alguien lo cambió desde {@code version}
   */
  @PreAuthorize("hasAuthority('" + Permisos.USUARIOS_ADMINISTRAR + "')")
  @Transactional
  public FilaUsuario editar(long id, int version, CambioDatos datos) {
    var identidad = ContextoEmpresa.requerida();
    long empresa = identidad.empresaId();
    FilaUsuario actual = existente(repositorio.paraCambiar(empresa, id));
    Set<Rol> roles = roles(datos.roles());
    boolean propio = identidad.usuarioId() == id;
    if (propio
        && roles.stream().noneMatch(r -> r.permisos().contains(Permisos.USUARIOS_ADMINISTRAR))) {
      throw ErrorNegocio.conflicto(
          "USUARIO_PROPIO",
          "No puedes quitarte el permiso de administrar usuarios: pídeselo a otra persona de"
              + " administración.");
    }
    if (repositorio.cambiarDatos(
            empresa, id, version, datos.nombre().trim(), blancoANulo(datos.correo()))
        == 0) {
      throw Versiones.desactualizada();
    }
    Set<Rol> antes = Set.copyOf(actual.roles());
    for (Rol rol : antes) {
      if (!roles.contains(rol)) {
        repositorio.quitarRol(empresa, id, rol);
      }
    }
    for (Rol rol : roles) {
      if (!antes.contains(rol)) {
        repositorio.asignarRol(empresa, id, rol);
      }
    }
    if (!propio && !antes.equals(roles)) {
      repositorio.cerrarSesiones(actual.usuario());
    }
    return existente(repositorio.buscar(empresa, id));
  }

  /**
   * Borra un usuario que nunca hizo nada en el sistema (por ejemplo, uno dado de alta por error),
   * con sus roles, segundo factor y sesiones. Si ya tiene historia, se responde 409 y hay que
   * desactivarlo. Nadie se borra a sí mismo.
   */
  @PreAuthorize("hasAuthority('" + Permisos.USUARIOS_ADMINISTRAR + "')")
  @Transactional
  public void borrar(long id) {
    if (ContextoEmpresa.requerida().usuarioId() == id) {
      throw ErrorNegocio.conflicto("USUARIO_PROPIO", "No puedes borrar tu propia cuenta.");
    }
    ResultadoBorrado resultado = repositorio.borrar(id);
    if (resultado == ResultadoBorrado.NO_EXISTE) {
      throw noEncontrado();
    }
    if (resultado == ResultadoBorrado.CON_HISTORIA) {
      throw ErrorNegocio.conflicto(
          "USUARIO_CON_HISTORIA",
          "El usuario ya tiene historia en el sistema (documentos, firmas, cambios o contratos"
              + " asignados) y no se puede borrar. Desactívalo.");
    }
  }

  /** Lleva la cuenta de intentos de inicio de sesión (5 fallidos bloquean 15 minutos). */
  public void registrarIntento(String usuario, boolean exito) {
    repositorio.registrarIntento(usuario, exito);
  }

  /** {@code true} si la cuenta ya no puede entrar: bloqueada por intentos o desactivada. */
  public boolean sinAcceso(String usuario) {
    return repositorio
        .paraLogin(usuario)
        .map(u -> !u.isAccountNonLocked() || !u.isEnabled())
        .orElse(true);
  }

  private static Set<Rol> roles(Set<String> claves) {
    Set<Rol> roles = new LinkedHashSet<>();
    for (String clave : claves) {
      roles.add(
          Rol.deClave(clave)
              .orElseThrow(
                  () -> ErrorNegocio.invalido("ROL_DESCONOCIDO", "No existe el rol " + clave)));
    }
    return roles;
  }

  private long insertar(long empresa, String usuario, NuevoUsuario nuevo) {
    try {
      return repositorio.insertar(
          empresa,
          usuario,
          nuevo.nombre().trim(),
          blancoANulo(nuevo.correo()),
          codificador.encode(nuevo.contrasena()));
    } catch (DuplicateKeyException e) {
      throw ErrorNegocio.conflicto("USUARIO_DUPLICADO", "Ya existe el usuario " + usuario);
    }
  }

  private static FilaUsuario existente(Optional<FilaUsuario> fila) {
    return fila.orElseThrow(ServicioUsuarios::noEncontrado);
  }

  private static ErrorNegocio noEncontrado() {
    return ErrorNegocio.noEncontrado("USUARIO_NO_ENCONTRADO", "No existe el usuario");
  }

  private static String blancoANulo(String texto) {
    return texto == null || texto.isBlank() ? null : texto.trim();
  }
}
