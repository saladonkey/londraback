# LONDRA - Sistema de Correspondencia (Backend)

![NestJS](https://img.shields.io/badge/NestJS-10-red?style=flat-square&logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-blue?style=flat-square&logo=postgresql)
![TypeORM](https://img.shields.io/badge/TypeORM-0.3-orange?style=flat-square)
![Versión](https://img.shields.io/badge/version-v0.25.4-blue)
![Licencia: LPG - Bolivia](https://img.shields.io/static/v1?label=license&message=LPG%20-%20Bolivia&color=green)

![LONDRA](./public/logos/londra.svg)

## 📄 Descripción general

LONDRA es una plataforma digital integral desarrollada por la Agencia de Gobierno Electrónico y Tecnologías de Información y Comunicación (AGETIC), que moderniza y optimiza la gestión de la correspondencia gubernamental en Bolivia. Este sistema permite a ciudadanos e instituciones públicas enviar, recibir y gestionar documentos y hojas de ruta de forma completamente digital, eliminando las barreras geográficas y los retrasos propios de los procesos burocráticos tradicionales.

## 🚀 Tecnologías

| Nombre                                    | Descripción                                                       |
| ----------------------------------------- | ----------------------------------------------------------------- |
| [NestJS ](https://nestjs.com)             | Framework de Node.js con TypeScript para aplicaciones escalables. |
| [Jest](https://jestjs.io/)                | Framework de prueba de JavaScript de fácil uso.                   |
| [Passport.js](http://www.passportjs.org/) | Middleware de autenticación para Node.js.                         |
| [OpenApi](https://www.openapis.org/)      | Estándar de descripción de API para documentación.                |
| [TypeORM](https://typeorm.io/)            | ORM para TypeScript y JavaScript para bases de datos.             |
| [PinoJS](https://getpino.io/#/)           | Registro eficiente para aplicaciones Node.js.                     |
| [Casbin](https://casbin.org)              | Biblioteca de control de acceso flexible.                         |
| [PostgreSQL](https://www.postgresql.org/) | Sistema de gestión base de datos relacional                       |
| [Docker](https://www.docker.com/)         | Plataforma de contenedorización para empaquetar aplicaciones.     |

## 🌟 Características principales

### 🏛️ **Administración general**

| **Funcionalidad**             | **Descripción**                                                                                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Gestión de Entidades**      | Configurar e instanciar la entidad desde la interfaz administrativa. Soporta entidades de tipo nacional y regional, configuración del logo de la entidad y contactos |
| **Unidades Organizacionales** | Definición de estructura organizacional (organigrama) considerando distribución y relación de niveles jerárquicos, funciones, unidades y componentes institucionales |
| **Gestión de Ventanillas**    | Administración integral de ventanillas físicas y digitales                                                                                                           |
| **Administración de Cargos**  | Gestión de cargos dentro de la estructura organizacional. Considera escenarios de titularidad e interinato con periodos de vigencia y niveles de autorización        |
| **Gestión de Usuarios**       | Administración de usuarios validados con SEGIP. Soporta múltiples roles, cargos y comisiones.                                                                        |
| **Permisos de Derivación**    | Permite configurar reglas de envío y recepción de documentos y hojas de ruta según estructura organizacional y permisos personalizados                               |
| **Gestión de Contactos**      | Administra contactos institucionales internos y externos, con integración al Sistema de Gestión de Correspondencia Externa (SGCE)                                    |

### 📄 **Documentos y plantillas**

| **Funcionalidad**              | **Descripción**                                                                                                                                                                                    |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Gestión de Plantillas**      | Incluye un editor dinámico para la creación y personalización de plantillas de documentos según el tipo requerido por la entidad(Por ejemplo: notas internas, informes legales, memorándums, etc.) |
| **Gestión de Documentos**      | Permite la generación de documentos con cite automático, flujos configurables, niveles de acceso y clasificación                                                                                   |
| **Gestión de Proveídos**       | Administración de proveídos                                                                                                                                                                        |
| **Validez de Documentos**      | Garantiza la validez de los documentos a través de firma digital o mediante aprobaciones de Ciudadanía Digital.                                                                                    |
| **Verificación de documentos** | Ofrece mecanismos para verificar la autenticidad de los documentos y validar a los participantes involucrados.                                                                                     |

### 🔄 **Gestión de correspondencia y hojas de ruta**

| **Funcionalidad**          | **Descripción**                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hojas de Ruta Internas** | Gestiona el ciclo completo de las hojas de ruta, incluyendo derivaciones "Original/Copia", referencias cruzadas, asociaciones, agrupaciones y archivado |
| **Hojas de Ruta Externas** | Permite el intercambio digital de hojas de ruta y documentos entre entidades públicas                                                                   |
| **Gestión de Etiquetas**   | Habilita la clasificación de hojas de ruta mediante etiquetas personalizables para facilitar su organización y filtrado                                 |
| **Documentos Compartidos** | Permite compartir documentos y hojas de ruta con usuarios que no tienen acceso directo                                                                  |

### 🌐 **Atención ciudadana y externa**

| **Funcionalidad**                 | **Descripción**                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Ventanilla Física**             | Soporta la atención en puntos físicos para la recepción de hojas de ruta y solicitudes de manera presencial                          |
| **Ventanilla Digital**            | Recepción digital de solicitudes y documentos 24/7 sin limitaciones geográficas para ciudadanos, entidades públicas y organizaciones |
| **Correspondencia del Ciudadano** | Permite que ciudadanos envíen solicitudes y realicen seguimiento a sus trámites en línea                                             |

### 📈 **Seguimiento y control**

| **Funcionalidad**                | **Descripción**                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Seguimiento de Documentos**    | Permite conocer el estado actual de un documento, así como su historial de acciones y usuarios involucrados. |
| **Seguimiento de Hojas de Ruta** | Visualiza todo el flujo seguido por una hoja de ruta desde su emisión hasta su destino actual.               |

---

## 🔧 Servicios y dependencias externas

### Servicios principales

| Dependencia        | Descripción                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Proveedor CD       | Servicio de ciudadanía digital que gestiona las autorizaciones                                                       |
| Aprobaciones CD    | Servicio de ciudadanía digital, que permite aprobar y verificar documentos                                           |
| SEGIP              | Servicio de interoperabilidad utilizado para verificar y contrastar datos personales.                                |
| Ciudadanía Digital | Servicio de contrastación de usuarios con Ciudadanìa Digital                                                         |
| Gob.bo             | Servicios que permiten obtener y validar información de entidades públicas y usuarios mensajeros                     |
| Firma digital      | Servicio que permite firmar y validar documentos digitales                                                           |
| Mosparo            | Sistema de protección anti-spam diseñado para la seguridad de formularios web y prevención de ataques automatizados. |
| Redis              | Almacén de datos en memoria, utilizada como base de datos rápida o caché.                                            |

### Servicios opcionales

| Dependencia                                   | Descripción                                                                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Mensajeria                                    | Servicio utilizado para el envió de correos electrónicos                                                                                  |
| Sistema de Plantillas                         | Servicio que permite la referenciación bidireccional de documentos entre el Sistema de Plantillas y el Sistema de Correspondencia LONDRA. |
| Sistema de Gestión de Correspondencia Externa | Sistema de Gestión de Correspondencia Externa(SGCE) que permite el intercambio de correspondencia entre diferentes entidades              |
| Reporteador                                   | Servicio que permite generar documentos pdf                                                                                               |
| Gestor de Logs                                | Implementado con Grafana, Loki y Promtail para la gestión centralizada, visualización y análisis de los logs                              |

## 📚 Documentación

Documentación relacionada con el proyecto:

1. [Manual de instalación (Modo manual)](INSTALL.md)
2. [Manual de instalación dockerizada](INSTALL.docker.md)
3. [Manual de actualización](UPDATE.md)
4. [Documentación del proyecto](/docs/README.md)

## 📚 Manuales

1. [Manual rol administrador de entidad](docs/manuales/1.%20Manual%20Rol%20Administrador%20de%20entidad.pdf)
2. [Manual rol servidor público](docs/manuales/2.%20Manual%20Rol%20Servidor%20Publico.pdf)
3. [Manual rol ventanilla](docs/manuales/3.%20Manual%20Rol%20Ventanilla.pdf)
4. [Manual rol ciudadano](docs/manuales/4.Manual%20Rol%20Ciudadano.pdf)
5. [Manual rol gestor de correspondencia](docs/manuales/5.Manual%20Rol%20Gestor%20de%20correspondencia.pdf)
6. [Manual rol administrador de contactos](docs/manuales/6.Manual%20Rol%20Administrador%20de%20Contactos.pdf)
7. [Manual rol gestor de salida](docs/manuales/7.Manual%20Rol%20Gestor%20de%20Salida.pdf)

## 👥 Colaboradores

- wilmer.quispe@agetic.gob.bo
- fernando.murguia@agetic.gob.bo
- rescobar@agetic.gob.bo

## 📄 Licencia

[LGP-Bolivia](LICENSE)

## 📞 Información de contacto

📧 contacto@agetic.gob.bo
🏢 Agencia de Gobierno Electrónico y Tecnologías de Información y Comunicación (AGETIC)
