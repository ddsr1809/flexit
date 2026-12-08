package mx.constructora.organizacion.aplicacion;

import static org.assertj.core.api.Assertions.assertThat;

import mx.constructora.ClienteHttp;
import mx.constructora.PruebaIntegracion;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

/**
 * Segundo factor apagado temporalmente ({@code APP_SEGUNDO_FACTOR_ACTIVO=false}): nadie escribe
 * código ni lo da de alta, aunque {@code EXIGIR} siga en {@code true}, y la app arranca sin llave.
 * Los secretos se quedan en la base para cuando se vuelva a prender.
 */
@TestPropertySource(
    properties = {"app.segundo-factor.activo=false", "app.segundo-factor.exigir=true"})
class SegundoFactorApagadoTest extends PruebaIntegracion {

  private static final String CONTRASENA = "contrasena-de-prueba";

  @Test
  void administracionEntraConContrasenaAunqueLoTenga() {
    Empresa empresa = crearEmpresa("Empresa 2FA apagado");
    String conSegundoFactor = unico("admin.apagado");
    String sinSegundoFactor = unico("admin2.apagado");
    long id = crearUsuario(empresa, conSegundoFactor, CONTRASENA, "admin");
    crearUsuario(empresa, sinSegundoFactor, CONTRASENA, "admin");
    // Un secreto cualquiera: con el segundo factor apagado nunca se descifra.
    comoMigrador()
        .sql(
            "INSERT INTO organizacion.segundo_factor (empresa_id, usuario_id, secreto, confirmado)"
                + " VALUES (:empresa, :usuario, :secreto, now())")
        .param("empresa", empresa.id())
        .param("usuario", id)
        .param("secreto", new byte[40])
        .update();

    ClienteHttp navegador = cliente();
    assertThat(navegador.iniciarSesion(conSegundoFactor, CONTRASENA).estado()).isEqualTo(200);
    assertThat(cliente().iniciarSesion(sinSegundoFactor, CONTRASENA).estado()).isEqualTo(200);

    ClienteHttp.Respuesta estado = navegador.get("/api/v1/auth/segundo-factor");
    assertThat(estado.<Boolean>json("$.activo")).isTrue();
    assertThat(estado.<Boolean>json("$.obligatorio")).isFalse();
    assertThat(estado.<Boolean>json("$.activoEnServidor")).isFalse();
  }
}
