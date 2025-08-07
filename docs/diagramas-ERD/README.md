# Documentación de Esquemas de Base de Datos

A continuación se muestran los diagramas de entidad-relación para cada esquema de la base de datos del sistema de correspondencia.

## Índice de Esquemas

- [Administración](#administración)
- [Documentos](#documentos)
- [Histórico Administración](#histórico-administración)
- [Histórico Documentos](#histórico-documentos)
- [Histórico Usuarios](#histórico-usuarios)
- [Hojas de Ruta](#hojas-de-ruta)
- [Paramétricas](#paramétricas)
- [Proyecto](#proyecto)
- [Usuarios](#usuarios)

---

## Administración

**Esquema**: `administracion`

![Diagrama Entidad-Relación - Administración](administracion.svg)

Este esquema contiene las entidades y relaciones relacionadas con la administración general del sistema.

---

## Documentos

**Esquema**: `documentos`

![Diagrama Entidad-Relación - Documentos](documentos.svg)

Este esquema gestiona toda la información relacionada con los documentos del sistema, incluyendo sus metadatos y clasificaciones.

---

## Histórico Administración

**Esquema**: `historico_administracion`

![Diagrama Entidad-Relación - Histórico Administración](historico_administracion.svg)

Contiene el registro histórico de cambios y operaciones realizadas en el módulo de administración.

---

## Histórico Documentos

**Esquema**: `historico_documentos`

![Diagrama Entidad-Relación - Histórico Documentos](historico_documentos.svg)

Almacena el historial de modificaciones y versiones de los documentos gestionados en el sistema.

---

## Histórico Usuarios

**Esquema**: `historico_usuarios`

![Diagrama Entidad-Relación - Histórico Usuarios](historico_usuarios.svg)

Registra el historial de cambios y actividades de los usuarios del sistema.

---

## Hojas de Ruta

**Esquema**: `hojas_ruta`

![Diagrama Entidad-Relación - Hojas de Ruta](hojas_ruta.svg)

Gestiona el flujo de trabajo y seguimiento de documentos a través de diferentes etapas y responsables.

---

## Paramétricas

**Esquema**: `parametricas`

![Diagrama Entidad-Relación - Paramétricas](parametricas.svg)

Contiene las tablas de configuración y parámetros del sistema, incluyendo catálogos y valores de referencia.

---

## Proyecto

**Esquema**: `proyecto`

![Diagrama Entidad-Relación - Proyecto](proyecto.svg)

Administra la información relacionada con proyectos y su vinculación con documentos y correspondencia.

---

## Usuarios

**Esquema**: `usuarios`

![Diagrama Entidad-Relación - Usuarios](usuarios.svg)

Gestiona toda la información de usuarios del sistema, incluyendo perfiles, permisos y roles.

---

## Diagrama E-R General

**Diagrama**: `correspondencia_db` (Diagrama General de toda la Base de Datos)

![Diagrama Entidad-Relación - Base de Datos Completa](correspondencia_db.svg)

**Este es el diagrama general que muestra la estructura completa de la base de datos**, incluyendo todas las entidades, relaciones y esquemas del sistema de correspondencia integrados en una vista unificada.
