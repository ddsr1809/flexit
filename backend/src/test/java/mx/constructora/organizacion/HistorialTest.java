package mx.constructora.organizacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import mx.constructora.ClienteHttp;
import mx.constructora.ClienteHttp.Respuesta;
import mx.constructora.PruebaIntegracion;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Historial por registro (I4): lo ve quien ve el registro, con su alcance (ADR-006) y sin las
 * columnas que no debe ver.
 */
class HistorialTest extends PruebaIntegracion {

  private static final String CONTRASENA = "contrasena-de-prueba";

  private ClienteHttp admin;
  private ClienteHttp almacenista;
  private ClienteHttp residente;

  @BeforeEach
  void preparar() {
    Empresa empresa = crearEmpresa("Empresa A");
    String adminA = unico("admin.a");
    String almacenA = unico("almacen.a");
    String residenteA = unico("residente.a");
    crearUsuario(empresa, adminA, CONTRASENA, "admin");
    crearUsuario(empresa, almacenA, CONTRASENA, "almacenista");
    crearUsuario(empresa, residenteA, CONTRASENA, "residente");
    admin = sesion(adminA);
    almacenista = sesion(almacenA);
    residente = sesion(residenteA);
  }

  @Test
  void elPrecioDeReferenciaSoloLoVeQuienVePrecios() {
    List<Integer> piezas = admin.get("/api/v1/unidades-medida").json("$[?(@.clave == 'PZA')].id");
    Respuesta alta =
        admin.post(
            "/api/v1/materiales",
            "{\"nombre\":\"Cemento gris 50 kg\",\"unidadControlId\":%d,\"precioReferencia\":210.5}"
                .formatted(piezas.getFirst()));
    assertThat(alta.estado()).as(alta.cuerpo()).isEqualTo(201);
    long id = ((Number) alta.json("$.id")).longValue();
    Respuesta cambio =
        admin.patch(
            "/api/v1/materiales/" + id,
            "{\"nombre\":\"Cemento gris 50 kg\",\"unidadControlId\":%d,\"precioReferencia\":230}"
                .formatted(piezas.getFirst()),
            0);
    assertThat(cambio.estado()).as(cambio.cuerpo()).isEqualTo(200);

    Respuesta paraAdmin = admin.get("/api/v1/historial/materiales/" + id);
    assertThat(paraAdmin.<List<String>>json("$[*].operacion")).containsExactly("UPDATE", "INSERT");
    assertThat(paraAdmin.<List<String>>json("$[0].campos[*].campo"))
        .containsExactly("precio_referencia");

    Respuesta paraAlmacen = almacenista.get("/api/v1/historial/materiales/" + id);
    assertThat(paraAlmacen.estado()).isEqualTo(200);
    assertThat(paraAlmacen.<List<String>>json("$[*].operacion")).containsExactly("INSERT");
    assertThat(paraAlmacen.<List<String>>json("$[0].campos[*].campo"))
        .contains("nombre", "clave")
        .doesNotContain("precio_referencia");
  }

  @Test
  void elResidenteSoloVeElHistorialDeSusContratos() {
    long cliente =
        ((Number) admin.post("/api/v1/clientes", "{\"nombre\":\"Ruba\"}").json("$.id")).longValue();
    Respuesta contrato =
        admin.post(
            "/api/v1/contratos",
            "{\"clienteId\":%d,\"codigo\":\"60-KZ7-MF6-C002-2026\",\"monto\":1000}"
                .formatted(cliente));
    assertThat(contrato.estado()).as(contrato.cuerpo()).isEqualTo(201);
    long id = ((Number) contrato.json("$.id")).longValue();

    Respuesta paraAdmin = admin.get("/api/v1/historial/contratos/" + id);
    assertThat(paraAdmin.estado()).isEqualTo(200);
    assertThat(paraAdmin.<List<String>>json("$[0].campos[*].campo")).contains("codigo", "monto");

    assertThat(residente.get("/api/v1/historial/contratos/" + id).estado()).isEqualTo(404);
    Respuesta paraAlmacen = almacenista.get("/api/v1/historial/contratos/" + id);
    assertThat(paraAlmacen.estado()).isEqualTo(200);
    assertThat(paraAlmacen.<List<String>>json("$[0].campos[*].campo"))
        .contains("codigo")
        .doesNotContain("monto");
  }

  @Test
  void unaEntidadSinHistorialNoExisteYSinPermisoNoSeVe() {
    Respuesta desconocida = admin.get("/api/v1/historial/inventos/1");
    assertThat(desconocida.estado()).isEqualTo(404);
    assertThat(desconocida.<String>json("$.codigo")).isEqualTo("HISTORIAL_NO_DISPONIBLE");

    assertThat(residente.get("/api/v1/historial/clientes/1").estado()).isEqualTo(403);
    assertThat(almacenista.get("/api/v1/historial/proveedores/1").estado()).isEqualTo(403);
  }

  private ClienteHttp sesion(String usuario) {
    ClienteHttp navegador = cliente();
    assertThat(navegador.iniciarSesion(usuario, CONTRASENA).estado()).isEqualTo(200);
    return navegador;
  }
}
