# Manual de instalación

## 📋 1. Requerimientos

### Requerimientos del servidor(Backend)

| Nombre        | Versión    | Descripción                                            | Instalación                                  |
| ------------- | ---------- | ------------------------------------------------------ | -------------------------------------------- |
| `PostgreSQL`  | ^17        | Gestor de base de datos.                               | https://www.postgresql.org/download          |
| `Redis`       | ^7         | Gestor de base de datos en memoria.                    | https://redis.io/docs/install/install-redis/ |
| `NodeJS`      | ^22        | Entorno de programación de JavaScript.                 | https://github.com/nvm-sh/nvm                |
| `NPM`         | ^10        | Gestor de paquetes de NodeJS.                          | `npm install -g npm@10`                      |
| `PM2`         | ^5         | Gestor avanzado de procesos de producción para NodeJS. | `npm install -g pm2@5`                       |
| `wkhtmltopdf` | 0.12.6.1-3 | Herramienta para generación de PDF's (con patched qt). | Ver instrucciones más abajo                  |

### Requerimientos del cliente (Usuario final)

| Nombre      | Versión                    | Descripción                                                | Instalación                                                |
| ----------- | -------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| `Jacobitus` | 1.2.1+ (recomendado 1.3.3) | Aplicación de escritorio para firma digital de documentos. | https://firmadigital.bo/herramientas/jacobitus-escritorio/ |

> **Nota importante**: Jacobitus **NO** se instala en el servidor. Es una aplicación de escritorio que debe ser instalada en la computadora de cada usuario que necesite firmar documentos digitalmente.

Adicionalmente existen requerimientos adicionales que se deben instalar en el sistema:

**Herramienta wkhtmltopdf para la generación de PDF's:**

```bash
wget https://github.com/wkhtmltopdf/packaging/releases/download/0.12.6.1-3/wkhtmltox_0.12.6.1-3.bookworm_amd64.deb
sudo apt install ./wkhtmltox*bookworm_amd64.deb
```

Verificar que la versión instalada sea la siguiente o superior:

```bash
# Versión mínima compatible
wkhtmltopdf 0.12.6.1 (with patched qt)

# También es compatible con
wkhtmltopdf 0.12.6.1-3 (with patched qt)
```

⚠️ Importante: Es imprescindible que la versión incluya la indicación (with patched qt)

**Fuente(`Font`) para la generación de PDF's**

Descargar e instalar la fuente `Varta` para la correcta generación de los PDFs:

[font-varta.tar.gz](./resources/fonts/font-varta.tar.gz)

Si la fuente ha sido instalado correctamente, el siguiente comando deberá devolver las respectivas coincidencias:

`fc-list | grep "Varta"`

**Docker y docker compose**

[Consultar documentación](https://docs.docker.com/engine/install/debian/)

## 🚀 2. Instalación

### Clonación del proyecto e instalación de dependencias

```bash
# Clonación del proyecto
git clone https://gitlab.softwarelibre.gob.bo/agetic/correspondencia/correspondencia-backend.git

# Ingresamos dentro de la carpeta del proyecto
cd correspondencia-backend

# Cambiar a la rama correspondiente según el ambiente
git checkout master

# Instalación de dependencias del proyecto
npm install
```

### Archivos de configuración.

Crear el archivo `.env` tomando como base el ejemplo del archivo `.env.production.sample` y modificar los valores que
sean necesarios (para más detalles revisa la sección **Variables de entorno**).

```bash
# Variables de entorno globales
cp .env.production.sample .env

# [OPCIONAL] Para el modo producción
cp ecosystem.config.js.sample ecosystem.config.js
```

### Instalación y creación de la Base de Datos

Ver el archivo [database/scripts/README.md](./database/scripts/README.md)

### Despliegue de servicios docker

Se requiere desplegar los siguientes servicios docker:

1. Servicio firma digital

```bash
$ docker compose up -d servicio-firma-digital
```

2. Balanceador kong

**a.** Se debe agregar la siguiente variable en el archivo **.env**:

```bash
URL_FIRMA_DIGITAL=http://localhost:5637
```

**b.** Crear el archivo de configuración de balanceo

```bash
$ cp docker-init/kong.yml.sample docker-init/kong.yml
```

**c.** Configurar el balanceador en el archivo docker-init/kong.yml

```bash
Reemplazar el campo 'ip-servicio-firma-digital' con la ip local donde se despliega el backend. (No se debe modificar los puertos)
Ej: [líneas 8 - 10]
  - target: ip-servicio-firma-digital:5638
  - target: ip-servicio-firma-digital:5639
  - target: ip-servicio-firma-digital:5640
Líneas resultantes: (si la ip local es 192.168.1.25)
  - target: 192.168.1.25:5638
  - target: 192.168.1.25:5639
  - target: 192.168.1.25:5640
```

**d.** Desplegar el balanceador kong

```bash
$ docker compose up -d kong-correspondencia
```

**Servicios docker opcionales.** Opcionalmente se pueden desplegar los siguientes servicios docker (en entornos de
desarrollo)

- Postgres (En caso de no tenerlo instalado en el sistema)
  ```bash
  $ docker compose up -d postgres
  ```
- Redis
  ```bash
  $ docker compose up -d redis
  ```

## ⚙️ 3. Variables de entorno

**Datos de despliegue**

| Variable   | Valor por defecto | Descripción                                                    |
| ---------- | ----------------- | -------------------------------------------------------------- |
| `NODE_ENV` | `development`     | Ambiente de despliegue (`development`, `test` o `production`). |
| `PORT`     | `3000`            | Puerto en el que se levantará la aplicación.                   |

\*\*\* La URL de despliegue sería: `http://localhost:3000/api/estado`

**Configuración de la base de datos**

| Variable                             | Valor por defecto          | Descripción                                                                             |
| ------------------------------------ | -------------------------- | --------------------------------------------------------------------------------------- |
| `DB_HOST`                            | `localhost`                | Host de la base de datos.                                                               |
| `DB_USERNAME`                        | `postgres`                 | nombre de usuario de la base de datos.                                                  |
| `DB_PASSWORD`                        | `postgres`                 | contraseña de la base de datos.                                                         |
| `DB_DATABASE`                        | `correspondencia_db`       | nombre de la base de datos.                                                             |
| `DB_PORT`                            | `5432`                     | puerto de despliegue de la base de datos.                                               |
| `DB_EXTRA_MAX`                       | `100`                      | Número máximo de transacciones simultaneas (poolSize).                                  |
| `DB_EXTRA_MIN`                       | `0`                        | Número mínimo de transacciones simultaneas (poolSize).                                  |
| `DB_EXTRA_IDLE`                      | `10000`                    | Número máximo de conexiones inactivas (poolIdle).                                       |
| `DB_USE_SSL`                         | `false`                    | Para indicar si se utilizará SSL o no en la conexión con la base de datos.              |
| `DB_VERIFY_SSL`                      | `false`                    | Para indicar si se validará que el certificado SSL del servidor sea válido.             |
| `DB_SCHEMA`                          | `proyecto`                 | Para almacenar las tablas del proyecto, y todo lo relacionado con la lógica de negocio. |
| `DB_SCHEMA_USUARIOS`                 | `usuarios`                 | Para almacenar la tabla usuarios, roles y todo lo relacionado con la autenticación.     |
| `DB_SCHEMA_PARAMETRICAS`             | `parametricas`             | Para almacenar tablas de tipo paramétricas.                                             |
| `DB_SCHEMA_ADMINISTRACION`           | `administracion`           | Para almacenar tablas de regionales, organismos, cargos y demás tablas administrativas  |
| `DB_SCHEMA_DOCUMENTOS`               | `documentos`               | Para almacenar tablas relacionados a documentos                                         |
| `DB_SCHEMA_HOJAS_RUTA`               | `hojas_ruta`               | Para almacenar tablas relacionados a hojas de ruta                                      |
| `DB_SCHEMA_HISTORICO_ADMINISTRACION` | `historico_administracion` | Para el histórico del esquema administracion                                            |
| `DB_SCHEMA_HISTORICO_USUARIOS`       | `historico_usuarios`       | Para el histórico del esquema usuarios                                                  |
| `DB_SCHEMA_HISTORICO_DOCUMENTOS`     | `historico_documentos`     | Para el histórico del esquema documentos                                                |

**Configuración de REDIS**

| Variable           | Valor por defecto    | Descripción                                                                                |
| ------------------ | -------------------- | ------------------------------------------------------------------------------------------ |
| `REDIS_URL`        | `localhost`          | Host de acceso a Redis.                                                                    |
| `REDIS_PORT`       | `6379`               | Puerto de conexión, por defecto 6379.                                                      |
| `REDIS_PASS`       | `__REDIS_PASSWORD__` | Contraseña de conexión.                                                                    |
| `REDIS_USE_SSL`    | `false`              | Para indicar si se utilizará SSL o no en la conexión a Redis.                              |
| `REDIS_VERIFY_SSL` | `false`              | Para indicar si se validará que el certificado SSL del servidor sea válido y de confianza. |

**Configuración general de la aplicación**

| Variable                                         | Valor por defecto | Descripción                                                                  |
| ------------------------------------------------ | ----------------- | ---------------------------------------------------------------------------- |
| `PATH_SUBDOMAIN`                                 | `api`             | Prefijo para todas las rutas de los servicios (Se debe mantener este valor). |
| `REQUEST_TIMEOUT_IN_SECONDS`                     | `30`              | Tiempo máximo de espera para devolver el resultado de una petición.          |
| `REQUEST_SIZE_IN_MEGABYTES`                      | `30`              | Tamaño máximo permitido para cada petición (MB)                              |
| `REQUEST_TIMEOUT_TO_UPLOAD_FILES_IN_SECONDS`     | `300`             | Tiempo máximo de espera para subir archivos.                                 |
| `REQUEST_TIMEOUT_TO_CREATE_PDF_FILES_IN_SECONDS` | `300`             | Tiempo máximo de espera para generar archivos pdf.                           |

**Configuración para módulo de autenticación**

| Variable                   | Valor por defecto | Descripción                                                                             |
| -------------------------- | ----------------- | --------------------------------------------------------------------------------------- |
| `JWT_SECRET`               |                   | Llave para generar los tokens de autorización. Genera una llave fuerte para producción. |
| `JWT_EXPIRES_IN`           |                   | Tiempo de expiración del token de autorización en milisegundos.                         |
| `REFRESH_TOKEN_NAME`       | `jid`             |                                                                                         |
| `REFRESH_TOKEN_EXPIRES_IN` |                   | tiempo en milisegundos                                                                  |
| `REFRESH_TOKEN_ROTATE_IN`  |                   | tiempo en milisegundos                                                                  |
| `REFRESH_TOKEN_SECURE`     | `true`            | 💡 En entornos de producción, este valor debe establecerse en `true`                    |
| `REFRESH_TOKEN_DOMAIN`     |                   | dominio de despliegue                                                                   |
| `REFRESH_TOKEN_PATH`       | `/`               |                                                                                         |
| `REFRESH_TOKEN_REVISIONS`  | `*/5 * * * *`     |                                                                                         |

**Configuración para el servicio de Mensajería Electrónica (Alertín), si se utiliza en el sistema**

| Variable                      | Valor por defecto      | Descripción                                                       |
| ----------------------------- | ---------------------- | ----------------------------------------------------------------- |
| `MSJ_URL`                     |                        | URL de consumo al servicio de Mensajería Electrónico (Alertín).   |
| `MSJ_TOKEN`                   |                        | TOKEN de consumo al servicio de Mensajería Electrónico (Alertín). |
| `MSJ_TIMEOUT_EN_SEGUNDOS`     | `7`                    | Tiempo máximo de espera para las consultas a mensajería           |
| `MSJ_ENVIO_CORREO_HABILITADO` | `true`                 | Determina si la función de envío de correos está habilitado       |
| `MSJ_DE`                      | `<no-reply@londra.bo>` | Correo electrónico de la entidad(remitente)                       |

**Configuración para la integración de autenticación con Ciudadanía Digital**

| Variable                        | Valor por defecto | Descripción |
| ------------------------------- | ----------------- | ----------- |
| `OIDC_ISSUER`                   |                   |             |
| `OIDC_CLIENT_ID`                |                   |             |
| `OIDC_CLIENT_SECRET`            |                   |             |
| `OIDC_SCOPE`                    |                   |             |
| `OIDC_REDIRECT_URI`             |                   |             |
| `OIDC_POST_LOGOUT_REDIRECT_URI` |                   |             |
| `SESSION_SECRET`                |                   |             |
| `SESSION_NAME`                  |                   |             |

**Configuración para el servicio de SEGIP**

| Variable                        | Valor por defecto | Descripción                                         |
| ------------------------------- | ----------------- | --------------------------------------------------- |
| `IOP_SEGIP_URL`                 |                   | URL de consumo al servicio de SEGIP                 |
| `IOP_SEGIP_TOKEN`               |                   | Token de consumo para el servicio de SEGIP          |
| `IOP_SEGIP_TIMEOUT_EN_SEGUNDOS` | `10`              | Tiempo máximo de espera para las consultas al SEGIP |

**Configuración para el servicio de entidades(Gob.bo)**

| Variable                            | Valor por defecto | Descripción                                          |
| ----------------------------------- | ----------------- | ---------------------------------------------------- |
| `IOP_ENTIDADES`                     |                   | URL de consumo del servicio de entidades de Gob.bo   |
| `IOP_ENTIDADES_TIMEOUT_EN_SEGUNDOS` | `7`               | Tiempo máximo de espera para las consultas al Gob.bo |

**Configuración para el servicio de verificación de ciudadanos digitales(Ciudadanía digital)**

| Variable                             | Valor por defecto | Descripción                                             |
| ------------------------------------ | ----------------- | ------------------------------------------------------- |
| `IOP_CIUDADANIA_URL`                 |                   | URL de consumo al servicio de ciudadanía digital        |
| `IOP_CIUDADANIA_TOKEN`               |                   | Token de consumo para el servicio de ciudadanía digital |
| `IOP_CIUDADANIA_TIMEOUT_EN_SEGUNDOS` | `10`              | Tiempo máximo de espera para las consultas a Ciudadanía |

**Configuración para el servicio de Aprobaciones de Ciudadanía Digital**

| Variable                               | Valor por defecto | Descripción                                                                  |
| -------------------------------------- | ----------------- | ---------------------------------------------------------------------------- |
| `IOP_APROBACIONES_URL`                 |                   | URL de consumo al servicio de aprobaciones de ciudadanía digital             |
| `IOP_APROBACIONES_TOKEN`               |                   | Token de consumo para el servicio de aprobaciones de ciudadanía digital      |
| `IOP_APROBACIONES_TIMEOUT_EN_SEGUNDOS` | `10`              | Tiempo máximo de espera para las consultas al servicio de aprobaciones de CD |

> El token de autenticación necesario para autorizar las notificaciones en el backend, solicitado durante la
> configuración de Aprobaciones, se puede generar utilizando el siguiente comando:

```bash
npm run command token aprobaciones __FECHA_EXPIRACION_TOKEN__
```

Donde:

`FECHA_EXPIRACION_TOKEN`, es la fecha, en formato dd/mm/yyyy, que indica hasta qué fecha será válido el token generado.

**Parámetros para el registro del cliente de aprobaciones**

| Variable                        | Descripción                                    |
| ------------------------------- | ---------------------------------------------- |
| `Url de redirección (FrontEnd)` | <**URL_FRONTEND**>/admin/aprobacion-ciudadania |
| `Url de notificación (BackEnd)` | <**URL_BACKEND**>/api/aprobaciones/callback    |
| `Token de notificación`         | El token generado anteriormente                |

**Configuración para los servicios del Nido de Londras (`OPCIONAL`)**

| Variable                           | Valor por defecto | Descripción                                                               |
| ---------------------------------- | ----------------- | ------------------------------------------------------------------------- |
| `NIDO_LONDRAS_URL`                 |                   | URL de consumo al servicio de Nido de Londras                             |
| `NIDO_LONDRAS_TOKEN`               |                   | Token de consumo para el servicio de Nido de Londras                      |
| `NIDO_LONDRAS_TIMEOUT_EN_SEGUNDOS` | `10`              | Tiempo máximo de espera para las consultas al servicio de Nido de Londras |

> El token de acceso que se utilizará desde el `Nido de Londras` puede generarse utilizando el siguiente comando:

```bash
npm run command token nido-londras __FECHA_EXPIRACION_TOKEN__
```

Donde:

`FECHA_EXPIRACION_TOKEN`, es la fecha, en formato dd/mm/yyyy, que indica hasta qué fecha será válido el token generado.

**Configuración para los servicios de Plantillas (`OPCIONAL`)**

| Variable                         | Valor por defecto | Descripción                                                          |
| -------------------------------- | ----------------- | -------------------------------------------------------------------- |
| `PLANTILLAS_ENABLED`             |                   | Indica si el servicio de plantillas se encuentra habilitado          |
| `PLANTILLAS_URL`                 |                   | URL de consumo al servicio de plantillas                             |
| `PLANTILLAS_TOKEN`               |                   | Token de consumo para el servicio de plantillas                      |
| `PLANTILLAS_TIMEOUT_EN_SEGUNDOS` | `10`              | Tiempo máximo de espera para las consultas al servicio de plantillas |

> El token de acceso que se utilizará desde el Sistema de Plantillas puede generarse utilizando el siguiente comando:

```bash
npm run command token plantillas __FECHA_EXPIRACION_TOKEN__
```

Donde:

`FECHA_EXPIRACION_TOKEN`, es la fecha, en formato dd/mm/yyyy, que indica hasta qué fecha será válido el token generado.

**Configuración para los servicios del Reporteador (`OPCIONAL`)**

| Variable                          | Valor por defecto | Descripción                                                           |
| --------------------------------- | ----------------- | --------------------------------------------------------------------- |
| `REPORTEADOR_ENABLED`             | false             | Indica si el servicio de reporteador se encuentra habilitado          |
| `REPORTEADOR_URL`                 |                   | URL de consumo al servicio de reporteador                             |
| `REPORTEADOR_TOKEN`               |                   | Token de consumo para el servicio de reporteador                      |
| `REPORTEADOR_TIMEOUT_EN_SEGUNDOS` | `300`             | Tiempo máximo de espera para las consultas al servicio de reporteador |

**Configuración de código para imágenes**

| Variable            | Valor por defecto | Descripción                                                           |
| ------------------- | ----------------- | --------------------------------------------------------------------- |
| `IMAGENES_HTML_KEY` |                   | Código de 128 caracteres, para acceso a las imágenes de forma interna |

**Configuración de almacenamiento de imágenes en contenido HTML**

| Variable                           | Valor por defecto | Descripción                                                                                                                                                                 |
| ---------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DESCARGAR_IMAGENES_EXTERNAS_HTML` | true              | Especifica si las imágenes en el contenido HTML deben descargarse internamente, permitiendo solo aquellas alojadas en el dominio del sistema una vez guardado el documento. |

**Configuración de variables para Mosparo**

| Variable             | Valor por defecto | Descripción                       |
| -------------------- | ----------------- | --------------------------------- |
| `MOSPARO_HOST`       |                   | Url donde esta desplegado Mosparo |
| `MOSPARO_PUBLICKEY`  |                   | Clave pública                     |
| `MOSPARO_PRIVATEKEY` |                   | Clave privada                     |

Los valores de las anteriores variables para la integración con Mosparo se pueden obtener del sitio de
Mosparo

En las configuraciones generales considerar los siguientes aspectos:

- En configuración de diseño(`Design`), debe establecer el valor de modo de diseño(`Design mode`) a `simple` de la
  sección `Invisible spam protection`
- En configuración de seguridad(`Security`), debe habilitar la opción `Enable minimum time` y establecer el valor de
  `Minimum time` a `1`

**Configuración de Rate Limit**

| Variable          | Valor por defecto | Descripción                                                                                                                           |
| ----------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `THROTTLER_TTL`   | 60                | Período de tiempo en `segundos` durante el cual se aplica el límite de solicitudes. Después de este período, el contador se reinicia. |
| `THROTTLER_LIMIT` | 100               | Número máximo de solicitudes permitidas dentro del período de tiempo definido.                                                        |

**Configuración de servicio de firma digital**

| Variable            | Valor por defecto       | Descripción                                       |
| ------------------- | ----------------------- | ------------------------------------------------- |
| `URL_FIRMA_DIGITAL` | `http://localhost:5637` | url de servicio para validación de firma digital. |

**Configuración de crones**

| Variable                                  | Valor por defecto | Descripción                                                          |
| ----------------------------------------- | ----------------- | -------------------------------------------------------------------- |
| `VERIFICAR_CARGO_EXPIRADO`                | `10 0 * * *`      | Cronjob para inactivar cargos expirados y reactivar cargos vigentes  |
| `ELIMINAR_ARCHIVOS_TEMPORALES`            | `0 2 * * 6`       | Cronjob para eliminar archivos de la carpeta temporal                |
| `NIDO_LONDRAS_CRON_SINCRONIZAR_ENTIDADES` | `0 2 * * 0`       | Cronjob para sincronizar entidades registradas en el Nido de Londras |

**Configuración para gestionar los archivos temporales**

| Variable                                    | Valor por defecto | Descripción                                                                                       |
| ------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------- |
| `ELIMINAR_ARCHIVOS_TEMPORALES_PASADO_HORAS` | `24`              | Configuración para determinar con cuantos días de antigüedad se debe eliminar un archivo temporal |

**Configurar la URL del frontend**

| Variable       | Valor por defecto | Descripción                                                           |
| -------------- | ----------------- | --------------------------------------------------------------------- |
| `URL_FRONTEND` |                   | dominio en el que se encuentra levantado el frontend, si corresponde. |

**Configurar la URL del backend**

| Variable      | Valor por defecto | Descripción                                                                 |
| ------------- | ----------------- | --------------------------------------------------------------------------- |
| `URL_BACKEND` |                   | Dominio y path en el que se encuentra levantado el backend, si corresponde. |

**Configuración para almacenamiento de archivos**

| Variable                                   | Valor por defecto | Descripción                                                                    |
| ------------------------------------------ | ----------------- | ------------------------------------------------------------------------------ |
| `STORAGE_NFS_PATH`                         |                   | Ruta donde se almacenarán los archivos, si corresponde.                        |
| `LIMIT_FILE_SIZE_MB`                       | `20`              | Tamaño máximo por archivo para subir (MB)                                      |
| `LIMIT_FILE_SIZE_MB_VENTANILLA`            | `10`              | Tamaño máximo por archivo para subir con el rol ventanilla (MB)                |
| `LIMIT_FILE_SIZE_MB_FUNCIONARIO`           | `10`              | Tamaño máximo por archivo para subir con el rol funcionario (MB)               |
| `LIMIT_FILE_SIZE_MB_CIUDADANO`             | `10`              | Tamaño máximo por archivo para subir con el rol ciudadano (MB)                 |
| `LIMIT_FILE_SIZE_MB_ENTIDAD`               | `10`              | Tamaño máximo por archivo para subir con el rol entidad (MB)                   |
| `LIMIT_FILE_SIZE_MB_NIDO_LONDRAS`          | `10`              | Tamaño máximo por archivo permitido para recibir desde el nido de londras (MB) |
| `CANTIDAD_MAX_ARCHIVOS`                    | `20`              | Número máximo de archivos para cargar                                          |
| `CANTIDAD_MAX_ARCHIVOS_VENTANILLA_DIGITAL` | `20`              | Número máximo de archivos para cargar desde ventanilla digital                 |
| `CANTIDAD_MAX_ARCHIVOS_VENTANILLA_FISICA`  | `20`              | Número máximo de archivos para cargar desde ventanilla física                  |
| `CANTIDAD_MAX_ARCHIVOS_NIDO_LONDRAS`       | `20`              | Número máximo de archivos para cargar desde el nido                            |

> `LIMIT_FILE_SIZE_MB_VENTANILLA`, `LIMIT_FILE_SIZE_MB_FUNCIONARIO`, `LIMIT_FILE_SIZE_MB_CIUDADANO`,
> `LIMIT_FILE_SIZE_MB_ENTIDAD`, `LIMIT_FILE_SIZE_MB_NIDO_LONDRAS` y `LIMIT_FILE_SIZE_MB` deben ser menores o iguales a
> `LIMIT_FILE_SIZE_MB`.

> `LIMIT_FILE_SIZE_MB` depende de `DOC_LIMITE_MB` de Aprobaciones. Donde, `LIMIT_FILE_SIZE_MB <= DOC_LIMITE_MB * 3/4`.
> Esta restricción se aplica únicamente cuando se utilizan aprobaciones en lugar de la firma digital.

**Configuración para el grupo de archivos a enviarse a Aprobaciones(Request)**

| Variable                | Valor por defecto | Descripción                                                                        |
| ----------------------- | ----------------- | ---------------------------------------------------------------------------------- |
| `LIMIT_REQUEST_SIZE_MB` | `20`              | Tamaño máximo permitido para aprobaciones cuando se envían múltiples archivos (MB) |

> `LIMIT_REQUEST_SIZE_MB` depende de `REQUEST_SIZE` de Aprobaciones. Donde, `LIMIT_REQUEST_SIZE_MB <= REQUEST_SIZE` \*
> 3/4

**Configuración para almacenamiento de foto de perfil y logo de entidad**

| Variable                          | Valor por defecto | Descripción                                                 |
| --------------------------------- | ----------------- | ----------------------------------------------------------- |
| `LIMIT_FILE_SIZE_MB_LOGO_PERFIL`  | `2`               | Tamaño máximo permitido para foto de perfil de usuario (MB) |
| `LIMIT_FILE_SIZE_MB_LOGO_ENTIDAD` | `5`               | Tamaño máximo permitido para logo de la entidad (MB)        |
| `LIMIT_FILE_SIZE_MB_EDITOR_HTML`  | `5`               | Tamaño máximo permitido para editor HTML (MB)               |

**Configuración de Logs**

| Variable            | Valor por defecto | Descripción                                                                                |
| ------------------- | ----------------- | ------------------------------------------------------------------------------------------ |
| `LOG_ENABLED`       | `true`            | Habilita el registro de logs.                                                              |
| `LOG_LEVEL`         | `info`            | Nivel de logs (en PRODUCCIÓN utilizar el valor `info`)                                     |
| `LOG_CONSOLE`       | `true`            | Indica si se mostrarán los logs en la terminal (en PRODUCCIÓN utilizar el valor `false`)   |
| `LOG_SQL`           | `true`            | Habilita los logs SQL (en PRODUCCIÓN utilizar el valor `false`)                            |
| `LOG_FILE_ENABLED`  | `true`            | Para guardar logs en ficheros.                                                             |
| `LOG_FILE_PATH`     | `/tmp/logs/`      | Ruta absoluta de la carpeta logs. Si esta vacío no se crearán los archivos.                |
| `LOG_FILE_SIZE`     | `50M`             | Para el rotado de logs por tamaño (`K` = kilobytes, `M` = megabytes, `G` = gigabytes).     |
| `LOG_FILE_INTERVAL` | `YM`              | Para el rotado de logs por tiempo (`Y` = cada año, `YM` = cada mes, `YMD` = cada día, ...) |

**Configuración para generación de cites**

| Variable                        | Valor por defecto | Descripción                                           |
| ------------------------------- | ----------------- | ----------------------------------------------------- |
| `CANTIDAD_CEROS_CITE_DOCUMENTO` | `3`               | Cantidad de ceros para inicializar cite documento.    |
| `CANTIDAD_CEROS_CITE_HOJA_RUTA` | `4`               | Cantidad de ceros para inicializar cite hoja de ruta. |

**Variables de entorno `OPCIONALES`**

Las siguientes variables son opcionales y su omisión **no afecta el funcionamiento del sistema**. Por defecto, dichas variables y funcionalidades estan deshabilitadas.

🌩️ Configuración de Logs con Loki

Para habilitar el registro de logs en la nube usando Loki:

| Variable                  | Valor por defecto | Descripción                                                                |
| ------------------------- | ----------------- | -------------------------------------------------------------------------- |
| `LOG_LOKI_ENABLED`        | `false`           | Para guardar logs en la nube con loki.                                     |
| `LOG_LOKI_URL`            |                   | Indica la URL del servicio de loki para el registro de logs.               |
| `LOG_LOKI_USERNAME`       |                   | Indica el nombre de usuario para autenticarse con el servicio de loki.     |
| `LOG_LOKI_PASSWORD`       |                   | Indica la contraseña de usuario para autenticarse con el servicio de loki. |
| `LOG_LOKI_BATCHING`       | `true`            | Habilitado el envío de logs por lote cuando se utiliza loki.               |
| `LOG_LOKI_BATCH_INTERVAL` | `5`               | Tiempo en segundos para el envío de logs con loki si `LOG_BATCHING=true`.  |

**Variables solo para entorno de `DESARROLLO`**

🔒 Importante

> ⚠️ Las siguientes variables están exclusivamente destinadas al entorno de desarrollo (`development`).  
> En entornos de producción(`production`) no deberían incluirse, ya que podrían representar un riesgo de seguridad. ⚠️

| Variable                               | Valor por defecto        | Descripción                                                                                                                                       |
| -------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEMO_HABILITADO`                      | `false`                  | Válido solo para entorno de `development`. En entorno de producción siempre debe permanecer en `false`                                            |
| `DEMO_ENTORNO`                         | `agcs`                   | Válido solo para entorno de `development`.                                                                                                        |
| `DEMO_BACKEND_URL`                     | `http://localhost:3000/` | Válido solo para entorno de `development`. Se recomienda no cambiar su valor, mucho menos establecer a un dominio público por temas de seguridad. |
| `DEMO_BACKEND_TOKEN_PARA_NIDO_LONDRAS` |                          | Válido solo para entorno de `development`. Generar este valor ejecutando el comando: `npm run command token nido-londras 01/01/2030`.             |
| `DEMO_BACKEND_TOKEN_PARA_APROBACIONES` |                          | Válido solo para entorno de `development`. Generar este valor ejecutando el comando: `npm run command token aprobaciones 01/01/2030`.             |
| `SWAGGER_SERVER`                       | `http://localhost:3000`  | Válido solo para entorno de `development` o `test`.                                                                                               |
|                                        |

## 🎯 4. Inicialización de la base de datos(Proceso de `Setup`)

Una vez creada la base de datos y definidos sus respectivos esquemas, ejecuta el siguiente comando para generar las tablas y cargar datos iniciales:

```bash
# Configura e inicializa la base de datos.
npm run setup
```

⚠️ Importante: En el entorno de producción(`production`), este comando debe ejecutarse **solo una vez** durante la instalación inicial del sistema.

## 🚀 5. Despliegue de la aplicación

```bash
# Ejecución en modo desarrollo
npm run start

# Ejecución en modo desarrollo (live-reload)
npm run start:dev

# Ejecución en modo desarrollo (muestra logs de las consultas SQL)
npm run dev

# Ejecución en modo PRODUCCIÓN
npm run build
npm run start:prod

# Ejecución en modo PRODUCCIÓN (con proceso activo en segundo plano)
npm run build
pm2 start ecosystem.config.js
```

## 🔧 6. Verificación post-instalación

Verifica que el sistema esté en funcionamiento:

```
curl https://__URL_SISTEMA__/api/estado
```

Donde **URL_SISTEMA** es la URL del backend desplegado.

## ▶️ 7. Inicialización del Sistema (Opcional)

> **Nota:** Esta inicialización es necesaria únicamente en escenarios excepcionales donde la entidad no tenga acceso a SEGIP ni a la contrastación con Ciudadanía Digital.

### Comando de Inicialización

Para inicializar el sistema, ejecute el siguiente comando reemplazando los valores de ejemplo con los datos reales de su entidad y el usuario administrador:

```bash
npm run command initialize -- \
  --entidad='{"idEntidad":"__ID_ENTIDAD__","tipo":"__TIPO_ENTIDAD__"}' \
  --administrador='{"nroDocumento":"__NRO_DOCUMENTO__","tipoDocumento":"__TIPO_DOCUMENTO__","nombres":"__NOMBRES__","primerApellido":"__PRIMER_APELLIDO__","segundoApellido":"__SEGUNDO_APELLIDO__","fechaNacimiento":"__FECHA_NACIMIENTO__","genero":"__GENERO__","correoElectronico":"__CORREO__"}'
```

📌 Datos de la entidad

| Variable           | Descripción                                    | Ejemplo de valor        |
| ------------------ | ---------------------------------------------- | ----------------------- |
| `__ID_ENTIDAD__`   | Identificador único de la entidad según GOB.BO | `123`                   |
| `__TIPO_ENTIDAD__` | Tipo de entidad                                | `NACIONAL` / `REGIONAL` |

👤 Datos del administrador

| Variable               | Descripción                                | Ejemplo de valor          |
| ---------------------- | ------------------------------------------ | ------------------------- |
| `__NRO_DOCUMENTO__`    | Número de documento                        | `1957700067`              |
| `__TIPO_DOCUMENTO__`   | Tipo de documento                          | `CI` / `CIE`              |
| `__NOMBRES__`          | Nombres                                    | `JUAN`                    |
| `__PRIMER_APELLIDO__`  | Primer apellido                            | `PEREZ`                   |
| `__SEGUNDO_APELLIDO__` | Segundo apellido                           | `GARCÍA`                  |
| `__FECHA_NACIMIENTO__` | Fecha de nacimiento (formato `YYYY-MM-DD`) | `1961-11-09`              |
| `__GENERO__`           | Género                                     | `F` / `M`                 |
| `__CORREO__`           | Correo electrónico                         | `juanperez@agetic.gob.bo` |

⚠️ Consideraciones importantes

- La base de datos debe estar inicializada antes de ejecutar el comando (ver punto 4)
- Asegúrese de que todos los datos sean correctos antes de ejecutar el comando
- El correo electrónico debe ser válido y accesible por el administrador
- Este proceso se ejecuta una sola vez durante la configuración inicial

## 🧪 8. Testing y desarrollo

### Ejecución de pruebas unitarias y de integración

```bash
# Todas las pruebas
npm run test

# Pruebas e2e
npm run test:e2e

# Pruebas de cobertura
npm run test:cov
```

### Linter y migraciones

```bash
# Verifica la sintaxis
npm run lint

# Crea una nueva migración
npm run seeds:create database/seeds/addColumnCategoria

# Ejecuta las migraciones
npm run seeds:run
```
