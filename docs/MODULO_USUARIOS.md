# Módulo de usuarios

Roles disponibles:

- ADMINISTRADOR_ENTIDAD
- CIUDADANO
- ENTIDAD_PUBLICA
- VENTANILLA
- GESTOR_CORRESPONDENCIA
- FUNCIONARIO
- SECRETARIO

## Consideraciones al momento de asignar roles

La tabla `rol` contiene todos los roles del sistema.
La tabla `usuario` contiene todos los usuarios registrados en el sistema.

La relación `usuario_rol` contiene todas las asignaciones de rol vigentes (roles que tiene asignado un determinado usuario), no contiene el historial de designaciones.

> **Nota.-** Nunca se debe utilizar la propiedad `id` de la tabla `usuario_rol` bajo ningún concepto dentro de otra tabla.
