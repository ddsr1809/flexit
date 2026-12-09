package mx.constructora.organizacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import mx.constructora.ClienteHttp;
import mx.constructora.ClienteHttp.Respuesta;
import mx.constructora.PruebaIntegracion;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Corregir nombre, correo y roles de un usuario desde su ficha (I4). */
class EdicionDeUsuariosTest extends PruebaIntegracion {

  private static final String CONTRASENA = "contrasena-de-prueba";

  private String adminA;
  private long adminAId;
  private String almacenA;
  private long almacenAId;
  private ClienteHttp admin;

  @BeforeEach
  void preparar() {
    Empresa empresaA = crearEmpresa("Empresa A");
    adminA = unico("admin.a");
    almacenA = unico("almacen.a");
    adminAId = crearUsuario(empresaA, adminA, CONTRASENA, "admin");
    almacenAId = crearUsuario(empresaA, almacenA, CONTRASENA, "almacenista");
    admin = cliente();
    admin.iniciarSesion(adminA, CONTRASENA);
  }

  @Test
  void cambiarRolesCierraSusSesionesYQuedaEnSuHistorial() {
    ClienteHttp almacenista = cliente();
    almacenista.iniciarSesion(almacenA, CONTRASENA);

    Respuesta cambio =
        admin.put(
            "/api/v1/usuarios/" + almacenAId,
            """
            {"nombre":"Rosa Martínez","correo":"rosa@ejemplo.mx","roles":["almacenista","compras"]}
            """,
            0);

    assertThat(cambio.estado()).as(cambio.cuerpo()).isEqualTo(200);
    assertThat(cambio.<String>json("$.nombre")).isEqualTo("Rosa Martínez");
    assertThat(cambio.<String>json("$.correo")).isEqualTo("rosa@ejemplo.mx");
    assertThat(cambio.<List<String>>json("$.roles[*].clave"))
        .containsExactlyInAnyOrder("almacenista", "compras");
    assertThat(cambio.<Integer>json("$.version")).isEqualTo(1);
    assertThat(almacenista.get("/api/v1/auth/yo").estado()).isEqualTo(401);

    Respuesta historial = admin.get("/api/v1/historial/usuarios/" + almacenAId);
    assertThat(historial.estado()).as(historial.cuerpo()).isEqualTo(200);
    assertThat(historial.<List<String>>json("$[?(@.tabla == 'usuario_rol')].operacion"))
        .contains("INSERT");
    assertThat(historial.<List<String>>json("$[?(@.tabla == 'usuario_rol')].campos[*].campo"))
        .containsOnly("rol");
    assertThat(
            historial.<List<String>>json(
                "$[?(@.tabla == 'usuario' && @.operacion == 'UPDATE')].campos[*].campo"))
        .contains("nombre", "correo");
  }

  @Test
  void soloNombreYCorreoNoCierraSusSesiones() {
    ClienteHttp almacenista = cliente();
    almacenista.iniciarSesion(almacenA, CONTRASENA);

    Respuesta cambio =
        admin.put(
            "/api/v1/usuarios/" + almacenAId,
            "{\"nombre\":\"Rosa M.\",\"roles\":[\"almacenista\"]}",
            0);

    assertThat(cambio.estado()).as(cambio.cuerpo()).isEqualTo(200);
    assertThat(almacenista.get("/api/v1/auth/yo").estado()).isEqualTo(200);
  }

  @Test
  void exigeLaVersionVigenteYRolesConocidos() {
    String cuerpo = "{\"nombre\":\"Rosa\",\"roles\":[\"almacenista\"]}";
    assertThat(admin.put("/api/v1/usuarios/" + almacenAId, cuerpo, null).estado()).isEqualTo(428);
    assertThat(admin.put("/api/v1/usuarios/" + almacenAId, cuerpo, 0).estado()).isEqualTo(200);
    Respuesta vieja = admin.put("/api/v1/usuarios/" + almacenAId, cuerpo, 0);
    assertThat(vieja.estado()).isEqualTo(412);
    assertThat(vieja.<String>json("$.codigo")).isEqualTo("VERSION_DESACTUALIZADA");

    Respuesta desconocido =
        admin.put(
            "/api/v1/usuarios/" + almacenAId, "{\"nombre\":\"Rosa\",\"roles\":[\"jefe\"]}", 1);
    assertThat(desconocido.estado()).isEqualTo(400);
    assertThat(desconocido.<String>json("$.codigo")).isEqualTo("ROL_DESCONOCIDO");
  }

  @Test
  void nadieSeQuitaElPermisoDeAdministrarUsuarios() {
    Respuesta propio =
        admin.put("/api/v1/usuarios/" + adminAId, "{\"nombre\":\"Yo\",\"roles\":[\"compras\"]}", 0);

    assertThat(propio.estado()).isEqualTo(409);
    assertThat(propio.<String>json("$.codigo")).isEqualTo("USUARIO_PROPIO");
    assertThat(admin.get("/api/v1/auth/yo").estado()).isEqualTo(200);
  }

  @Test
  void unAlmacenistaNoEditaNiVeElHistorial() {
    ClienteHttp almacenista = cliente();
    almacenista.iniciarSesion(almacenA, CONTRASENA);

    assertThat(
            almacenista
                .put(
                    "/api/v1/usuarios/" + adminAId,
                    "{\"nombre\":\"X\",\"roles\":[\"almacenista\"]}",
                    0)
                .estado())
        .isEqualTo(403);
    assertThat(almacenista.get("/api/v1/historial/usuarios/" + adminAId).estado()).isEqualTo(403);
  }
}
