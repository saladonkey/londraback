# Sistema de correspondencia LONDRA

## Estructura de directorios

```
├── CHANGELOG.md
├── INSTALL.md
├── LICENSE
├── README.md
├── UPDATE.md
├── database
│   ├── migrations
│   │   └── 1714669530895-init.ts
│   ├── scripts
│   │   ├── README.md
│   │   ├── dbcreate.sql
│   │   └── dbcreate_docker.sh
│   └── seeds
│       ├── 1611171041790-usuario.ts
│       ├── 1611497480901-modulo.ts
│       ├── 1611498173795-rol.ts
│       ├── ...
├── docker-compose.yml
├── docker-init
│   ├── init_db.sh
│   └── kong.yml.sample
├── dockerfile
├── dockerfile.k8s
├── ecosystem.config.js
├── ecosystem.config.js.sample
├── nest-cli.json
├── ormconfig-default.ts
├── ormconfig-seed.ts
├── package-lock.json
├── package.json
├── scripts
│   └── sample.sh
├── servicios-fake
│   ├── README.md
│   └── gobbo.fake.ts
├── sonar-project.properties.sample
├── src
│   ├── app.controller.spec.ts
│   ├── app.module.ts
│   ├── application
│   │   ├── admin
│   │   │   ├── admin.module.ts
│   │   │   ├── asignaciones
│   │   │   ├── cargos
│   │   │   ├── ciudadano-entidad
│   │   │   ├── destinatarios
│   │   │   ├── entidades
│   │   │   ├── gestores-correspondencia
│   │   │   ├── organismos
│   │   │   ├── permisos-derivacion
│   │   │   ├── plantillas
│   │   │   ├── regionales
│   │   │   ├── transferencias
│   │   │   ├── usuarios-internos
│   │   │   └── ventanillas
│   │   ├── api-externo
│   │   ├── application.module.ts
│   │   ├── aprobacion-documento
│   │   ├── componentes
│   │   ├── correspondencia
│   │   │   ├── aprobaciones-firmas
│   │   │   ├── bandeja-documentos
│   │   │   ├── bandeja-hojas-ruta
│   │   │   ├── correspondencia.module.ts
│   │   │   ├── derivaciones
│   │   │   ├── documentos
│   │   │   ├── gestor-cites
│   │   │   ├── hojas-ruta
│   │   │   ├── revisiones-doc
│   │   │   ├── solicitudes-ciudadano
│   │   │   ├── solicitudes-ventanilla
│   │   │   └── verificacion-documentos
│   │   ├── dashboard
│   │   │   └── dashboard.module.ts
│   │   ├── parametricas
│   │   │   ├── controller
│   │   │   ├── parametro.module.ts
│   │   │   └── service
│   │   └── storage
│   │       ├── dto
│   │       ├── service
│   │       ├── storage.module.ts
│   │       └── utils
│   ├── common
│   │   ├── base
│   │   │   ├── base-controller.ts
│   │   │   ├── base-exception-filter.ts
│   │   │   ├── base-repository.ts
│   │   │   └── base-service.ts
│   │   ├── constants
│   │   ├── decorators
│   │   ├── dto
│   │   ├── exceptions
│   │   ├── filters
│   │   ├── interceptors
│   │   ├── lib
│   │   ├── middlewares
│   │   └── validation
│   ├── core
│   │   ├── authentication
│   │   │   ├── authentication.module.ts
│   │   │   ├── controller
│   │   │   │   └── authentication.controller.spec.ts
│   │   │   ├── decorator
│   │   │   │   └── oidc-access-token.decorator.ts
│   │   │   ├── guards
│   │   │   │   ├── jwt-auth.guard.ts
│   │   │   │   ├── local-auth.guard.ts
│   │   │   │   ├── oidc-auth.guard.ts
│   │   │   │   └── recaptcha.guards.ts
│   │   │   ├── oidc.client.ts
│   │   │   ├── service
│   │   │   │   └── authentication.service.spec.ts
│   │   │   ├── session.serializer.ts
│   │   │   └── strategies
│   │   │       ├── jwt.strategy.ts
│   │   │       ├── local.strategy.ts
│   │   │       └── oidc.strategy.ts
│   │   ├── authorization
│   │   │   ├── authorization.module.ts
│   │   │   ├── controller
│   │   │   │   └── authorization.controller.spec.ts
│   │   │   ├── guards
│   │   │   │   ├── casbin.guard.ts
│   │   │   │   └── rol.guard.ts
│   │   │   ├── rol.decorator.ts
│   │   │   ├── rol.enum.ts
│   │   │   └── service
│   │   │       └── rol.service.spec.ts
│   │   ├── config
│   │   │   ├── authorization
│   │   │   │   ├── authorization.module.ts
│   │   │   │   ├── model.conf
│   │   │   │   └── policy.csv
│   │   │   ├── config.module.ts
│   │   │   └── database
│   │   │       └── database.module.ts
│   │   ├── core.module.ts
│   │   ├── external-services
│   │   │   ├── ciudadania
│   │   │   │   ├── ciudadania.module.ts
│   │   │   │   └── ciudadania.service.spec.ts
│   │   │   ├── entidades
│   │   │   │   └── entidades.module.ts
│   │   │   ├── external.module.ts
│   │   │   ├── firma-digital
│   │   │   │   └── firma-digital.module.ts
│   │   │   ├── iop
│   │   │   │   ├── aprobaciones-ciudadania
│   │   │   │   │   └── aprobacion-ciudadania.module.ts
│   │   │   │   ├── iop.module.ts
│   │   │   └── mensajeria
│   │   │       ├── mensajeria.module.ts
│   │   │       └── mensajeria.service.spec.ts
│   │   ├── logger
│   │   ├── usuario
│   │   │   ├── controller
│   │   │   ├── dto
│   │   │   ├── service
│   │   │   └── usuario.module.ts
│   │   ├── web-session
│   │   │   ├── Consulta.ts
│   │   │   ├── WebSession.ts
│   │   │   └── tools
│   │   │       ├── request.ts
│   │   │       └── runTest.ts
│   │   └── worker
│   │       └── worker.module.ts
│   ├── createSwagger.ts
│   ├── main.ts
│   ├── templates
│   │   ├── default.html
│   │   ├── documento
│   │   │   ├── anulacion-documento
│   │   │   ├── archivo-adjunto
│   │   │   ├── asunto
│   │   │   ├── cite
│   │   │   ├── clasificacion
│   │   │   ├── con-copia-archivo
│   │   │   ├── contenido-html
│   │   │   ├── derivacion-automatica
│   │   │   ├── documento-principal
│   │   │   ├── flujo-aprobacion
│   │   │   ├── flujo-aprobacion-invisible
│   │   │   ├── lista-contactos
│   │   │   ├── pie-pagina
│   │   │   ├── referencia
│   │   │   ├── salto-pagina
│   │   │   ├── texto-html
│   │   │   └── titulo
│   │   └── solicitud-ciudadano.ejs
│   └── types
│       └── index.d.ts
├── test
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
├── test-report.xml
├── tree.txt
├── tsconfig.build.json
└── tsconfig.json
```

## Diagrama ERD

![Diagrama ERD](ERD.png 'Diagrama')

## Diccionario de Datos

Para obtener toda la información sobre las tablas y columnas de la base de datos, [consulta el diccionario de datos aquí](diccionario-datos.md).

## Estructura Modular

El proyecto base contiene una estructura modular, a continuación se puede ver la composición de los más importantes:

### Módulo principal

![./modulos/01-AppModule/dependencies.svg](./modulos/01-AppModule/dependencies.svg)

### Componentes del Sistema

![./modulos/02-ApplicationModule/dependencies.svg](./modulos/02-ApplicationModule/dependencies.svg)

### Componentes del módulo de Administración

![./modulos/03-AdminModule/dependencies.svg](./modulos/03-AdminModule/dependencies.svg)

### Componentes del módulo de Correspondencia

![./modulos/04-CorrespondenciaModule/dependencies.svg](./modulos/04-CorrespondenciaModule/dependencies.svg)

### Otros componentes

- Módulo Nucleo

![Modulo Nucleo](imagenes/modulo-nucleo.png 'Diagrama')

- Módulo Autenticación

![Modulo Autenticacion](imagenes/modulo-autenticacion.png 'Diagrama')

- Módulo Autorización

![Modulo Autorizacion](imagenes/modulo-autorizacion.png 'Diagrama')

- Módulo Usuario

![Modulo Usuario](imagenes/modulo-usuario.png 'Diagrama')

- Módulo Servicios Externos

![Modulo Servicios Externos](imagenes/modulo-external.png 'Diagrama')
