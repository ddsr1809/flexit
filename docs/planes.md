# Planes

Los planes viven fuera del repositorio, donde los revisa la constructora. Lo que se decide en
ellos y afecta al código queda aquí como ADR (`docs/decisiones/`).

| Documento | Dónde | Para qué |
| --- | --- | --- |
| Plan técnico completo | https://claude.ai/artifact/6TW8x99G6zW3S4rjgTE6Ke | Arquitectura, esquema, API, seguridad, CI/CD, servidor, issues 1 a 41 |
| Plan técnico por hitos y migración de datos desde Excel | Proyecto "Constructora" en Claude | Hitos H0 a H9, criterios de aceptación, sistema de migración, issues 42 a 54 |
| H0 · Excel estabilizado (entrega) | Proyecto "Constructora" en Claude | Lo que se corrigió en los Excel y los pendientes de confirmar |
| H1 a H9 (entregas) | Proyecto "Constructora" en Claude | Qué se entregó en cada hito, qué falta para cerrarlo |
| Plan por hitos de interfaz (I1 a I6) | Proyecto "Constructora" en Claude | Nueva interfaz por módulos, issues 99 a 130; lo decidido queda en `docs/interfaz/` |

Al pedirle a la IA un issue de migración, pega las secciones "Reglas de transformación" y
"Esquema de la migración" del plan por hitos en la conversación.
