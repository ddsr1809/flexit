package mx.constructora.organizacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import mx.constructora.ClienteHttp;
import mx.constructora.ClienteHttp.Respuesta;
import mx.constructora.PruebaIntegracion;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Alta de empleados desde la pantalla (I4): ya no solo entran por la migración. */
class AltaDeEmpleadosTest extends PruebaIntegracion {

  private static final String CONTRASENA = "contrasena-de-prueba";

  private String adminA;
  private String almacenA;
  private ClienteHttp admin;

  @BeforeEach
  void preparar() {
    Empresa empresaA = crearEmpresa("Empresa A");
    adminA = unico("admin.a");
    almacenA = unico("almacen.a");
    crearUsuario(empresaA, adminA, CONTRASENA, "admin");
    crearUsuario(empresaA, almacenA, CONTRASENA, "almacenista");
    admin = cliente();
    admin.iniciarSesion(adminA, CONTRASENA);
  }

  @Test
  void seDaDeAltaUnEmpleadoConNssYCurpYQuedaEnSuHistorial() {
    Respuesta alta =
        admin.post(
            "/api/v1/personas",
            """
            {"nombre":"  Juan   Pérez López ","nss":"12345678901","curp":"pelj800101hdfrpn09",
             "nota":"Alta de prueba"}
            """);

    assertThat(alta.estado()).as(alta.cuerpo()).isEqualTo(201);
    assertThat(alta.<String>json("$.nombre")).isEqualTo("Juan Pérez López");
    assertThat(alta.<String>json("$.curp")).isEqualTo("PELJ800101HDFRPN09");
    assertThat(alta.<Boolean>json("$.activa")).isTrue();
    assertThat(alta.<Boolean>json("$.revisar")).isFalse();
    assertThat(alta.<Boolean>json("$.importada")).isFalse();
    long id = ((Number) alta.json("$.id")).longValue();

    Respuesta cambio =
        admin.patch(
            "/api/v1/personas/" + id,
            "{\"nombre\":\"Juan Pérez López\",\"nss\":\"12345678901\",\"nota\":\"Corregida\"}",
            0);
    assertThat(cambio.estado()).as(cambio.cuerpo()).isEqualTo(200);

    Respuesta historial = admin.get("/api/v1/historial/personas/" + id);
    assertThat(historial.estado()).as(historial.cuerpo()).isEqualTo(200);
    assertThat(historial.<List<String>>json("$[*].operacion")).containsExactly("UPDATE", "INSERT");
    assertThat(historial.<List<String>>json("$[*].usuario")).containsOnly("Usuario " + adminA);
    assertThat(historial.<List<String>>json("$[0].campos[*].campo"))
        .containsExactlyInAnyOrder("nota", "curp");
    assertThat(historial.<List<String>>json("$[0].campos[?(@.campo == 'nota')].despues"))
        .containsExactly("Corregida");
    assertThat(historial.<List<String>>json("$[1].campos[*].campo"))
        .contains("nombre", "nss", "curp", "nota", "activa")
        .doesNotContain("id", "empresa_id", "version", "nombre_normal", "creada");
  }

  @Test
  void elNssYLaCurpNoSeRepitenYSeDiceQuienLosTiene() {
    assertThat(
            admin
                .post("/api/v1/personas", "{\"nombre\":\"María Gómez\",\"nss\":\"11122233344\"}")
                .estado())
        .isEqualTo(201);

    Respuesta repetida =
        admin.post("/api/v1/personas", "{\"nombre\":\"Otra María\",\"nss\":\"11122233344\"}");
    assertThat(repetida.estado()).isEqualTo(409);
    assertThat(repetida.<String>json("$.codigo")).isEqualTo("PERSONA_DUPLICADA");
    assertThat(repetida.<String>json("$.detail")).contains("María Gómez");
  }

  @Test
  void losDatosInvalidosSeSenalanPorCampo() {
    Respuesta invalida =
        admin.post("/api/v1/personas", "{\"nombre\":\" \",\"nss\":\"123\",\"curp\":\"XYZ\"}");
    assertThat(invalida.estado()).isEqualTo(400);
    assertThat(invalida.<String>json("$.codigo")).isEqualTo("VALIDACION");
    assertThat(invalida.<java.util.Map<String, String>>json("$.campos"))
        .containsKeys("nombre", "nss", "curp");
  }

  @Test
  void soloAdministracionDaDeAltaYVeElHistorial() {
    ClienteHttp almacenista = cliente();
    almacenista.iniciarSesion(almacenA, CONTRASENA);

    assertThat(almacenista.post("/api/v1/personas", "{\"nombre\":\"Nadie\"}").estado())
        .isEqualTo(403);
    long id =
        ((Number) admin.post("/api/v1/personas", "{\"nombre\":\"Pedro Ruiz\"}").json("$.id"))
            .longValue();
    assertThat(almacenista.get("/api/v1/historial/personas/" + id).estado()).isEqualTo(403);
  }
}
