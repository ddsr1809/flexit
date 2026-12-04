package mx.constructora.organizacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import mx.constructora.ClienteHttp;
import mx.constructora.PruebaIntegracion;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Desactivar, reactivar y borrar usuarios (ADR-016), por HTTP real. */
class BajaDeUsuariosTest extends PruebaIntegracion {

  private static final String CONTRASENA = "contrasena-de-prueba";

  private Empresa empresaA;
  private String adminA;
  private long adminAId;
  private String almacenA;
  private long almacenAId;
  private long adminBId;
  private ClienteHttp admin;

  @BeforeEach
  void prepararDosEmpresas() {
    empresaA = crearEmpresa("Empresa A");
    Empresa empresaB = crearEmpresa("Empresa B");
    adminA = unico("admin.a");
    almacenA = unico("almacen.a");
    adminAId = crearUsuario(empresaA, adminA, CONTRASENA, "admin");
    almacenAId = crearUsuario(empresaA, almacenA, CONTRASENA, "almacenista");
    adminBId = crearUsuario(empresaB, unico("admin.b"), CONTRASENA, "admin");
    admin = cliente();
    admin.iniciarSesion(adminA, CONTRASENA);
  }

  @Test
  void desactivarCierraSusSesionesYYaNoEntraHastaReactivarlo() {
    ClienteHttp almacenista = cliente();
    almacenista.iniciarSesion(almacenA, CONTRASENA);
    assertThat(almacenista.get("/api/v1/auth/yo").estado()).isEqualTo(200);

    ClienteHttp.Respuesta baja = desactivar(almacenAId, version(almacenAId));
    assertThat(baja.estado()).isEqualTo(200);
    assertThat(baja.<Boolean>json("$.activo")).isFalse();
    assertThat(baja.<Integer>json("$.version")).isEqualTo(1);

    assertThat(almacenista.get("/api/v1/auth/yo").estado()).isEqualTo(401);
    ClienteHttp.Respuesta entra = cliente().iniciarSesion(almacenA, CONTRASENA);
    assertThat(entra.estado()).isEqualTo(401);
    assertThat(entra.<String>json("$.codigo")).isEqualTo("CUENTA_INACTIVA");

    ClienteHttp.Respuesta alta =
        admin.patch("/api/v1/usuarios/" + almacenAId, "{\"activo\":true}", 1);
    assertThat(alta.estado()).isEqualTo(200);
    assertThat(alta.<Boolean>json("$.activo")).isTrue();
    assertThat(cliente().iniciarSesion(almacenA, CONTRASENA).estado()).isEqualTo(200);
  }

  @Test
  void desactivarExigeLaVersionVigente() {
    ClienteHttp.Respuesta sinVersion =
        admin.patch("/api/v1/usuarios/" + almacenAId, "{\"activo\":false}", null);
    assertThat(sinVersion.estado()).isEqualTo(428);

    assertThat(desactivar(almacenAId, 0).estado()).isEqualTo(200);
    ClienteHttp.Respuesta vieja = desactivar(almacenAId, 0);
    assertThat(vieja.estado()).isEqualTo(412);
    assertThat(vieja.<String>json("$.codigo")).isEqualTo("VERSION_DESACTUALIZADA");
  }

  @Test
  void nadieSeDesactivaNiSeBorraASiMismo() {
    ClienteHttp.Respuesta desactivarse = desactivar(adminAId, version(adminAId));
    assertThat(desactivarse.estado()).isEqualTo(409);
    assertThat(desactivarse.<String>json("$.codigo")).isEqualTo("USUARIO_PROPIO");

    ClienteHttp.Respuesta borrarse = admin.delete("/api/v1/usuarios/" + adminAId);
    assertThat(borrarse.estado()).isEqualTo(409);
    assertThat(borrarse.<String>json("$.codigo")).isEqualTo("USUARIO_PROPIO");
  }

  @Test
  void unUsuarioSinHistoriaSeBorraYQuedaEnLaBitacora() {
    ClienteHttp almacenista = cliente();
    almacenista.iniciarSesion(almacenA, CONTRASENA);

    assertThat(admin.delete("/api/v1/usuarios/" + almacenAId).estado()).isEqualTo(204);

    List<String> usuarios = admin.get("/api/v1/usuarios").json("$[*].usuario");
    assertThat(usuarios).containsExactly(adminA);
    assertThat(almacenista.get("/api/v1/auth/yo").estado()).isEqualTo(401);
    assertThat(cliente().iniciarSesion(almacenA, CONTRASENA).estado()).isEqualTo(401);
    Long quien =
        comoMigrador()
            .sql(
                """
                SELECT usuario_id FROM compartido.bitacora
                 WHERE tabla = 'usuario' AND registro_id = :id AND operacion = 'DELETE'
                """)
            .param("id", almacenAId)
            .query(Long.class)
            .single();
    assertThat(quien).isEqualTo(adminAId);
    assertThat(admin.delete("/api/v1/usuarios/" + almacenAId).estado()).isEqualTo(404);
  }

  @Test
  void unUsuarioConHistoriaNoSeBorraSeDesactiva() {
    String otroAdmin = unico("admin.dos");
    long otroAdminId = crearUsuario(empresaA, otroAdmin, CONTRASENA, "admin");
    ClienteHttp otro = cliente();
    otro.iniciarSesion(otroAdmin, CONTRASENA);
    ClienteHttp.Respuesta altaPorElOtro =
        otro.post(
            "/api/v1/usuarios",
            """
            {"usuario":"%s","nombre":"Alta por el otro","contrasena":"%s","roles":["residente"]}
            """
                .formatted(unico("residente"), CONTRASENA));
    assertThat(altaPorElOtro.estado()).isEqualTo(201);

    ClienteHttp.Respuesta borrar = admin.delete("/api/v1/usuarios/" + otroAdminId);
    assertThat(borrar.estado()).isEqualTo(409);
    assertThat(borrar.<String>json("$.codigo")).isEqualTo("USUARIO_CON_HISTORIA");
    assertThat(admin.get("/api/v1/usuarios").<List<String>>json("$[*].usuario"))
        .contains(otroAdmin);
    assertThat(desactivar(otroAdminId, version(otroAdminId)).estado()).isEqualTo(200);
  }

  @Test
  void noSeTocanUsuariosDeOtraEmpresa() {
    assertThat(desactivar(adminBId, 0).estado()).isEqualTo(404);
    assertThat(admin.delete("/api/v1/usuarios/" + adminBId).estado()).isEqualTo(404);
  }

  @Test
  void unAlmacenistaNoDesactivaNiBorra() {
    ClienteHttp almacenista = cliente();
    almacenista.iniciarSesion(almacenA, CONTRASENA);

    assertThat(almacenista.patch("/api/v1/usuarios/" + adminAId, "{\"activo\":false}", 0).estado())
        .isEqualTo(403);
    assertThat(almacenista.delete("/api/v1/usuarios/" + adminAId).estado()).isEqualTo(403);
  }

  private ClienteHttp.Respuesta desactivar(long id, int version) {
    return admin.patch("/api/v1/usuarios/" + id, "{\"activo\":false}", version);
  }

  private int version(long id) {
    List<Integer> versiones =
        admin.get("/api/v1/usuarios").json("$[?(@.id == " + id + ")].version");
    return versiones.getFirst();
  }
}
