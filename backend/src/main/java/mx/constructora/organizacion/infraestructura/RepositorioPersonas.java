package mx.constructora.organizacion.infraestructura;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import mx.constructora.organizacion.Personas.PersonaDato;
import mx.constructora.organizacion.Personas.PersonaNombre;
import mx.constructora.organizacion.aplicacion.ServicioPersonas.Persona;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Acceso a {@code organizacion.persona}. Doble filtro por empresa: condición explícita y RLS. */
@Repository
public class RepositorioPersonas {

  private static final String COLUMNAS =
      """
      SELECT id, nombre, nss, curp, revisar, nota, activa, origen_carga IS NOT NULL AS importada,
             version
        FROM organizacion.persona
      """;

  private final JdbcClient jdbc;

  RepositorioPersonas(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<PersonaDato> activas(long empresa) {
    return jdbc.sql(
            """
            SELECT id, nombre, nombre_normal FROM organizacion.persona
             WHERE empresa_id = :empresa AND activa ORDER BY id
            """)
        .param("empresa", empresa)
        .query(PersonaDato.class)
        .list();
  }

  /** Nombres de varias personas ({@code ids} no vacío), activas o no. */
  public List<PersonaNombre> nombres(long empresa, Collection<Long> ids) {
    return jdbc.sql(
            """
            SELECT id, nombre, activa FROM organizacion.persona
             WHERE empresa_id = :empresa AND id IN (:ids)
            """)
        .param("empresa", empresa)
        .param("ids", List.copyOf(ids))
        .query(PersonaNombre.class)
        .list();
  }

  /** Personas activas cuyo nombre contiene todas las palabras de {@code texto}. */
  public List<PersonaNombre> buscarNombres(long empresa, String texto, int limite) {
    return jdbc.sql(
            """
            SELECT id, nombre, activa FROM organizacion.persona
             WHERE empresa_id = :empresa AND activa
               AND NOT EXISTS (
                     SELECT 1
                       FROM unnest(string_to_array(compartido.normalizar(:texto), ' ')) AS p(palabra)
                      WHERE strpos(nombre_normal, p.palabra) = 0)
             ORDER BY similarity(nombre_normal, compartido.normalizar(:texto)) DESC, nombre_normal
             LIMIT :limite
            """)
        .param("empresa", empresa)
        .param("texto", texto)
        .param("limite", limite)
        .query(PersonaNombre.class)
        .list();
  }

  /** Por palabras sueltas del nombre, NSS o CURP; las marcadas para revisión primero. */
  public List<Persona> buscar(long empresa, String texto, boolean soloRevisar, int limite) {
    return jdbc.sql(
            COLUMNAS
                + """
                 WHERE empresa_id = :empresa
                   AND (NOT :soloRevisar OR revisar)
                   AND (CAST(:texto AS text) IS NULL
                        OR nss = :texto OR curp = upper(:texto)
                        OR NOT EXISTS (
                             SELECT 1
                               FROM unnest(string_to_array(compartido.normalizar(:texto), ' ')) AS p(palabra)
                              WHERE strpos(nombre_normal, p.palabra) = 0))
                 ORDER BY revisar DESC, nombre_normal
                 LIMIT :limite
                """)
        .param("empresa", empresa)
        .param("texto", texto)
        .param("soloRevisar", soloRevisar)
        .param("limite", limite)
        .query(Persona.class)
        .list();
  }

  public Optional<Persona> persona(long empresa, long id) {
    return jdbc.sql(COLUMNAS + " WHERE empresa_id = :empresa AND id = :id")
        .param("empresa", empresa)
        .param("id", id)
        .query(Persona.class)
        .optional();
  }

  public long insertar(long empresa, Long carga, String nombre, boolean revisar, String nota) {
    return jdbc.sql(
            """
            INSERT INTO organizacion.persona (empresa_id, nombre, revisar, nota, origen_carga)
            VALUES (:empresa, :nombre, :revisar, :nota, :carga)
            RETURNING id
            """)
        .param("empresa", empresa)
        .param("nombre", nombre)
        .param("revisar", revisar)
        .param("nota", nota)
        .param("carga", carga)
        .query(Long.class)
        .single();
  }

  /** Nombre de la persona de la empresa que tiene ese NSS. */
  public Optional<String> porNss(long empresa, String nss) {
    return jdbc.sql(
            "SELECT nombre FROM organizacion.persona WHERE empresa_id = :empresa AND nss = :nss")
        .param("empresa", empresa)
        .param("nss", nss)
        .query(String.class)
        .optional();
  }

  /** Nombre de la persona de la empresa que tiene esa CURP. */
  public Optional<String> porCurp(long empresa, String curp) {
    return jdbc.sql(
            "SELECT nombre FROM organizacion.persona WHERE empresa_id = :empresa AND curp = :curp")
        .param("empresa", empresa)
        .param("curp", curp)
        .query(String.class)
        .optional();
  }

  /** Alta desde la pantalla de empleados: sin carga de origen, con NSS y CURP si los hay. */
  public long insertarAlta(
      long empresa, String nombre, String nss, String curp, boolean revisar, String nota) {
    return jdbc.sql(
            """
            INSERT INTO organizacion.persona (empresa_id, nombre, nss, curp, revisar, nota)
            VALUES (:empresa, :nombre, :nss, :curp, :revisar, :nota)
            RETURNING id
            """)
        .param("empresa", empresa)
        .param("nombre", nombre)
        .param("nss", nss)
        .param("curp", curp)
        .param("revisar", revisar)
        .param("nota", nota)
        .query(Long.class)
        .single();
  }

  public int actualizar(
      long empresa,
      long id,
      int version,
      String nombre,
      String nss,
      String curp,
      boolean revisar,
      String nota,
      boolean activa) {
    return jdbc.sql(
            """
            UPDATE organizacion.persona
               SET nombre = :nombre, nss = :nss, curp = :curp, revisar = :revisar, nota = :nota,
                   activa = :activa, version = version + 1
             WHERE empresa_id = :empresa AND id = :id AND version = :version
            """)
        .param("empresa", empresa)
        .param("id", id)
        .param("version", version)
        .param("nombre", nombre)
        .param("nss", nss)
        .param("curp", curp)
        .param("revisar", revisar)
        .param("nota", nota)
        .param("activa", activa)
        .update();
  }

  public int revertir(long carga) {
    return jdbc.sql("SELECT organizacion.revertir_carga_personas(:carga)")
        .param("carga", carga)
        .query(Integer.class)
        .single();
  }
}
