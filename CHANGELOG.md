# 📋 CHANGELOG

Todas las modificaciones relevantes de este proyecto se documentarán en este archivo.

## [1.1.1] - 2025-11-17
### Añadido
- Documentación:
  - [Manual de instalación con docker](INSTALL.docker.md)
### Corregido
- Fuente de imágenes de docker en dockerfile
### Cambiado
- Actualización de dependencias
  - file-type 21.1.0
  - pino 10.1.0

## [1.1.0] - 2025-10-28
### Añadido
- Inicialización de entidad y registro de administrador en el sistema
- Integra verificación del token de Sistema de correspondencia externa
- Soporte para descarga de imágenes externas en contenido HTML
- Guard de limitación personalizada y configuración de throttler
- Interceptor con MOSPARO para archivos
### Corregido
- Verificación de archivos temporales al crear documentos y/o solicitudes
- Derivación externa hacia unidades
- Manejo de transacciones
- Verificar usuarios a los que se puede compartir una hoja de ruta
- Función para procesar imágenes de otros dominios
### Cambiado
- Actualización de consumo de servicios Gob.bo
- Mejora el servicio de descarga de archivos, incluyendo manejo de extensiones y generación de nombres únicos
- Actualización del manual de instalación INSTALL.md, README.md y diccionario de datos
- Optimización de verificación de estado de hoja de ruta para doc externo
- Actualización de dependencias
  - [@nestjs](:/nestjs) 10.4.20
  - bcrypt 6.0.0
  - typeorm 0.3.27
  - cron-parser 5.4.0
  - pg 8.16.3
  - multer 2.0.2
  - file-type 21.0.0


## [1.0.0] - 2025-08-08
### Añadido
- Publicación inicial.
- Funcionalidades principales:
  - Gestión de entidades
  - Unidades organizacionales
  - Gestión de ventanillas
  - Administración de cargos
  - Gestión de uUsuarios
  - Permisos de derivación
  - Gestión de contactos
  - Gestión de plantillas
  - Gestión de documentos
  - Gestión de proveídos
  - Verificación de documentos
  - Hojas de ruta internas y externas
  - Gestión de etiquetas
  - Documentos compartidos
  - Ventanilla física y digital
  - Correspondencia del ciudadano
  - Seguimiento de documentos
  - Seguimiento de hojas de ruta
- Documentación:
  - [Manual de instalación](INSTALL.md)
  - [Documentación del proyecto](/docs/README.md)

### Corregido
- N/D (primera versión).

### Cambiado
- N/D (primera versión).


[1.0.0]: https://gitlab.softwarelibre.gob.bo/agetic/correspondencia/correspondencia-backend/-/releases/1.0.0
[1.1.0]: https://gitlab.softwarelibre.gob.bo/agetic/correspondencia/correspondencia-backend/-/releases/1.1.0
[1.1.1]: https://gitlab.softwarelibre.gob.bo/agetic/correspondencia/correspondencia-backend/-/releases/1.1.1