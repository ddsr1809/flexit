package mx.constructora.organizacion.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import mx.constructora.compartido.Versiones;
import mx.constructora.organizacion.Rol;
import mx.constructora.organizacion.aplicacion.ServicioSegundoFactor;
import mx.constructora.organizacion.aplicacion.ServicioUsuarios;
import mx.constructora.organizacion.aplicacion.ServicioUsuarios.CambioDatos;
import mx.constructora.organizacion.aplicacion.ServicioUsuarios.NuevoUsuario;
import mx.constructora.organizacion.infraestructura.RepositorioUsuarios.FilaUsuario;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Usuarios y roles de la empresa en sesión. Requiere el permiso {@code usuarios:administrar}. La
 * baja es desactivar; borrar solo procede con quien nunca usó el sistema (ADR-016). Nombre, correo
 * y roles se corrigen desde la ficha del usuario (I4).
 */
@RestController
@RequestMapping("/api/v1/usuarios")
@Tag(name = "Usuarios")
class UsuariosControlador {

  /** Usuario de la empresa. */
  record UsuarioDto(
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) long id,
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String usuario,
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String nombre,
      String correo,
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) boolean activo,
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
          List<AutenticacionControlador.RolDto> roles,
      @Schema(
              requiredMode = Schema.RequiredMode.REQUIRED,
              description = "Tiene segundo factor confirmado")
          boolean segundoFactor,
      @Schema(
              requiredMode = Schema.RequiredMode.REQUIRED,
              description = "Para If-Match al desactivarlo o reactivarlo")
          int version) {

    static UsuarioDto de(FilaUsuario fila, boolean segundoFactor) {
      return new UsuarioDto(
          fila.id(),
          fila.usuario(),
          fila.nombre(),
          fila.correo(),
          fila.activo(),
          fila.roles().stream().map(AutenticacionControlador.RolDto::de).toList(),
          segundoFactor,
          fila.version());
    }
  }

  /** Alta de usuario. {@code roles} usa las claves: almacenista, residente, coordinacion… */
  record SolicitudNuevoUsuario(
      @NotBlank
          @Pattern(
              regexp = "[A-Za-z0-9._-]{3,60}",
              message = "de 3 a 60 letras, números, punto, guion o guion bajo")
          String usuario,
      @NotBlank @Size(max = 120) String nombre,
      @Email @Size(max = 120) String correo,
      @NotBlank @Size(min = ServicioUsuarios.CONTRASENA_MINIMA, max = 200) String contrasena,
      @NotEmpty Set<@NotBlank String> roles) {}

  /** Cambio de nombre, correo y roles; el usuario (con el que entra) no cambia. */
  record DatosUsuario(
      @NotBlank @Size(max = 120) String nombre,
      @Email @Size(max = 120) String correo,
      @NotEmpty Set<@NotBlank String> roles) {}

  /** Desactivar ({@code false}) o reactivar ({@code true}). */
  record CambioUsuario(
      @NotNull @Schema(requiredMode = Schema.RequiredMode.REQUIRED) Boolean activo) {}

  /** Roles que se pueden asignar. */
  record CatalogoRolDto(
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String clave,
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String nombre,
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) List<String> permisos) {}

  private final ServicioUsuarios servicio;
  private final ServicioSegundoFactor segundoFactor;

  UsuariosControlador(ServicioUsuarios servicio, ServicioSegundoFactor segundoFactor) {
    this.servicio = servicio;
    this.segundoFactor = segundoFactor;
  }

  @GetMapping
  @Operation(operationId = "listarUsuarios", summary = "Usuarios de la empresa")
  List<UsuarioDto> listar() {
    List<FilaUsuario> filas = servicio.listar();
    Set<Long> conSegundoFactor = segundoFactor.conSegundoFactor();
    return filas.stream().map(f -> UsuarioDto.de(f, conSegundoFactor.contains(f.id()))).toList();
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  @Operation(operationId = "crearUsuario", summary = "Dar de alta un usuario")
  UsuarioDto crear(@Valid @RequestBody SolicitudNuevoUsuario solicitud) {
    var creado =
        servicio.crear(
            new NuevoUsuario(
                solicitud.usuario(),
                solicitud.nombre(),
                solicitud.correo(),
                solicitud.contrasena(),
                solicitud.roles()));
    return UsuarioDto.de(creado, false);
  }

  @PatchMapping("/{id}")
  @Operation(
      operationId = "cambiarUsuario",
      summary = "Desactivar o reactivar un usuario (If-Match con su versión)")
  UsuarioDto cambiar(
      @PathVariable long id,
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) String siCoincide,
      @Valid @RequestBody CambioUsuario cambio) {
    var fila = servicio.cambiarActivo(id, Versiones.deEncabezado(siCoincide), cambio.activo());
    return UsuarioDto.de(fila, segundoFactor.conSegundoFactor().contains(fila.id()));
  }

  @PutMapping("/{id}")
  @Operation(
      operationId = "editarUsuario",
      summary = "Cambiar nombre, correo y roles (If-Match con su versión)")
  UsuarioDto editar(
      @PathVariable long id,
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) String siCoincide,
      @Valid @RequestBody DatosUsuario datos) {
    var fila =
        servicio.editar(
            id,
            Versiones.deEncabezado(siCoincide),
            new CambioDatos(datos.nombre(), datos.correo(), datos.roles()));
    return UsuarioDto.de(fila, segundoFactor.conSegundoFactor().contains(fila.id()));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Operation(
      operationId = "borrarUsuario",
      summary = "Borrar un usuario sin historia (si ya tiene, 409: se desactiva)")
  void borrar(@PathVariable long id) {
    servicio.borrar(id);
  }

  @GetMapping("/roles")
  @Operation(operationId = "listarRoles", summary = "Roles disponibles y sus permisos")
  List<CatalogoRolDto> roles() {
    return java.util.Arrays.stream(Rol.values())
        .map(
            rol ->
                new CatalogoRolDto(
                    rol.clave(), rol.nombre(), rol.permisos().stream().sorted().toList()))
        .toList();
  }
}
