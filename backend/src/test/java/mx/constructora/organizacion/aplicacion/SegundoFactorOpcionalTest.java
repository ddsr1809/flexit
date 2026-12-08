package mx.constructora.organizacion.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import mx.constructora.ClienteHttp;
import mx.constructora.PruebaIntegracion;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

/**
 * Segundo factor que no es obligatorio ({@code APP_SEGUNDO_FACTOR_EXIGIR=false}): quien lo tiene lo
 * sigue usando hasta que lo desactiva él mismo con un código vigente de la app.
 */
@TestPropertySource(
    properties = {
      "app.segundo-factor.exigir=false",
      "app.segundo-factor.llave=" + SegundoFactorOpcionalTest.LLAVE
    })
class SegundoFactorOpcionalTest extends PruebaIntegracion {

  /** 32 bytes de prueba en Base64; en producción sale de APP_LLAVE_SEGUNDO_FACTOR. */
  static final String LLAVE = "cHJ1ZWJhcy1zZWd1bmRvLWZhY3Rvci0zMi1ieXRlcyE=";

  private static final String CONTRASENA = "contrasena-de-prueba";
  private static final String DESACTIVAR = "/api/v1/auth/segundo-factor/desactivar";

  @Test
  void quienLoTieneYNoEsObligatorioLoDesactiva() {
    Empresa empresa = crearEmpresa("Empresa 2FA opcional");
    String admin = unico("admin.opcional");
    long id = crearUsuario(empresa, admin, CONTRASENA, "admin");
    byte[] secreto = CifradoSecreto.nuevoSecreto();
    comoMigrador()
        .sql(
            "INSERT INTO organizacion.segundo_factor (empresa_id, usuario_id, secreto, confirmado)"
                + " VALUES (:empresa, :usuario, :secreto, now())")
        .param("empresa", empresa.id())
        .param("usuario", id)
        .param("secreto", CifradoSecreto.desde(LLAVE).cifrar(secreto, id))
        .update();

    // Lo tiene confirmado: el login lo pide aunque no sea obligatorio.
    ClienteHttp navegador = cliente();
    ClienteHttp.Respuesta login = navegador.iniciarSesion(admin, CONTRASENA);
    assertThat(login.estado()).isEqualTo(202);
    assertThat(login.<String>json("$.paso")).isEqualTo("codigo");
    String entrada = Totp.codigo(secreto, Totp.paso(Instant.now()) - 1);
    assertThat(navegador.post("/api/v1/auth/segundo-factor", codigo(entrada)).estado())
        .isEqualTo(200);

    ClienteHttp.Respuesta estado = navegador.get("/api/v1/auth/segundo-factor");
    assertThat(estado.<Boolean>json("$.activo")).isTrue();
    assertThat(estado.<Boolean>json("$.obligatorio")).isFalse();
    assertThat(estado.<Boolean>json("$.activoEnServidor")).isTrue();

    // Con un código usado no se desactiva.
    ClienteHttp.Respuesta usado = navegador.post(DESACTIVAR, codigo(entrada));
    assertThat(usado.estado()).isEqualTo(400);
    assertThat(usado.<String>json("$.codigo")).isEqualTo("CODIGO_INVALIDO");

    String vigente = Totp.codigo(secreto, Totp.paso(Instant.now()));
    assertThat(navegador.post(DESACTIVAR, codigo(vigente)).estado()).isEqualTo(204);
    assertThat(navegador.get("/api/v1/auth/segundo-factor").<Boolean>json("$.activo")).isFalse();

    // Ya no lo pide, y no hay nada más que desactivar.
    assertThat(cliente().iniciarSesion(admin, CONTRASENA).estado()).isEqualTo(200);
    ClienteHttp.Respuesta otraVez = navegador.post(DESACTIVAR, codigo(vigente));
    assertThat(otraVez.estado()).isEqualTo(404);
    assertThat(otraVez.<String>json("$.codigo")).isEqualTo("SIN_SEGUNDO_FACTOR_PROPIO");
  }

  private static String codigo(String codigo) {
    return "{\"codigo\":\"" + codigo + "\"}";
  }
}
