import { Entidad } from '../../src/application/admin/entidades/entity'
import { CasbinRule } from '../../src/core/authorization/entity/casbin.entity'
import { RolEnum } from '../../src/core/authorization/rol.enum'
import { MigrationInterface, QueryRunner } from 'typeorm'
import { TipoInstancia } from '../../src/application/admin/entidades/constant'

export class insertCasbinRules1617712857472 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await insertCasbinRules1617712857472.actualizarCASBIN(queryRunner)
  }

  /* eslint-disable */
  public async down(queryRunner: QueryRunner): Promise<void> {}

  public static actualizarCASBIN = async function (queryRunner: QueryRunner) {
    const esNacional = await queryRunner.manager.findOne(Entidad, {
      where: {
        id: '1',
        tipoInstancia: TipoInstancia.NACIONAL,
      },
    })
    const esRegional = !esNacional

    const frontendRoutes: CasbinValue = {
      '/admin/usuarios': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|update|create|delete',
      },
      '/admin/perfil': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|update',
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'read|update',
        [RolEnum.CIUDADANO]: 'read|update',
        [RolEnum.ENTIDAD_PUBLICA]: 'read|update',
        [RolEnum.VENTANILLA]: 'read|update',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'read|update',
        [RolEnum.FUNCIONARIO]: 'read|update',
        [RolEnum.GESTOR_SALIDA]: 'read|update',
      },
      '/admin/home': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read',
        [RolEnum.VENTANILLA]: 'read',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'read',
        [RolEnum.GESTOR_SALIDA]: 'read',
        [RolEnum.FUNCIONARIO]: 'read',
      },
      '/admin/regionales': esRegional
        ? {
            [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update',
          }
        : {
            //
          },
      '/admin/ventanillas': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update',
      },
      '/admin/unidades': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update|delete',
      },
      '/admin/cargos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update|delete',
      },
      '/admin/entidad': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update|delete',
      },
      '/admin/tipos-documento': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update|delete',
      },
      '/admin/permisos-derivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update|delete',
      },
      '/admin/permisos-documentos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update|delete',
      },
      '/admin/destinatarios': {
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'read|create|update|delete',
      },
      '/admin/solicitudes': {
        [RolEnum.CIUDADANO]: 'read|create',
        [RolEnum.ENTIDAD_PUBLICA]: 'read|create',
      },
      '/admin/bandeja': {
        [RolEnum.VENTANILLA]: 'read|create|update',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'read',
      },
      '/admin/bandeja-salida': {
        [RolEnum.GESTOR_SALIDA]: 'read|update',
      },
      '/admin/hojas-ruta': {
        [RolEnum.FUNCIONARIO]: 'read|create',
      },
      '/admin/documentos': {
        [RolEnum.FUNCIONARIO]: 'read|create',
      },
      '/admin/aprobaciones': {
        [RolEnum.VENTANILLA]: 'read|create',
        [RolEnum.FUNCIONARIO]: 'read|create',
      },
      '/admin/proveidos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'read|create|update|delete',
      },
      '/admin/etiquetas': {
        [RolEnum.FUNCIONARIO]: 'read|create|update|delete',
      },
      '/admin/ventanilla-etiquetas': {
        [RolEnum.VENTANILLA]: 'read|create|update|delete',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'read|create|update|delete',
      },
      '/admin/gestor-etiquetas': {
        [RolEnum.GESTOR_SALIDA]: 'read|create|update|delete',
      },
      '/admin/compartidos': {
        [RolEnum.TODOS]: 'read|create|update|delete',
        [RolEnum.FUNCIONARIO]: 'read|create|update|delete',
      },
    }

    const backendRoutes: CasbinValue = {
      '/api/parametros/prioridad-derivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET|POST',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/parametros/:grupo/listado': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
      },

      '/api/autorizacion/permisos': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/usuarios/cuenta/perfil': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/usuarios/cuenta/actualizar-foto-perfil': {
        [RolEnum.TODOS]: 'PATCH',
      },
      '/api/usuarios/cuenta/actualizar-preferencias': {
        [RolEnum.TODOS]: 'PATCH',
      },

      // REGIONALES
      '/api/admin/regional': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET|POST',
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/admin/regional/listar/truncar-nombre': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/regional/colores': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/regional/:id/inactivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/regional/:id': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/regional/:id/activacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },

      // ORGANISMOS
      '/api/admin/organigrama': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST|GET',
      },
      '/api/admin/organigrama/unidades-organizacionales': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/organigrama/unidades-organizacionales/filtros': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/organigrama/:id': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/organigrama/:id/organismo/activacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/organigrama/:id/organismo/inactivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/organigrama/vista': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      // VENTANILLAS
      '/api/admin/ventanillas': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST|GET',
      },
      '/api/admin/ventanillas/:id': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/ventanillas/:id/activacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/ventanillas/:id/inactivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },

      // CARGOS
      '/api/admin/cargos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST|GET',
      },
      '/api/admin/cargos/filtros': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/cargos/usuarios': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/cargos/:id': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/cargos/:id/activacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/cargos/:id/inactivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },

      // PLANTILLAS DOCUMENTO
      '/api/admin/documentos/plantillas': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST|GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/admin/documentos/plantillas/crear-publicar': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/documentos/plantillas-ventanilla': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/documentos/plantillas/:id': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH|GET|DELETE',
      },
      '/api/admin/documentos/plantillas/:id/cambiar-validez-legal': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/documentos/plantillas/:id/publicar': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/documentos/plantillas/:id/despublicar': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/documentos/plantillas/:id/duplicar': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/documentos/plantillas/:id/pdf': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/documentos/plantillas/:id/html': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/documentos/componentes': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/documentos/plantillas-permisos-documentos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/documentos/lista-ids-plantillas-permisos-documentos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },

      // BANDEJA DOCUMENTOS
      '/api/documentos/archivo/:nombre': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/documentos/adjunto/:nombre': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/documentos/verifica-cite': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/documentos/:id/enviar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/documentos/:id/guardar-enviar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/documentos/:id/aprobar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/documentos/adjunto/demo': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/documentos/:id/datos-plantilla': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/documentos/:id/observar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/documentos/:id': {
        [RolEnum.FUNCIONARIO]: 'PUT|DELETE',
      },
      '/api/documentos/lista-plantillas': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/documentos/repositorio': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/documentos/accesos': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/documentos/repositorio/pendientes-aprobacion': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/documentos/repositorio/pendientes-firma': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/documentos/:id/pdf-temporal': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
      },
      '/api/documentos/:id/html-temporal': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/documentos/firma/generacion/lote': {
        [RolEnum.FUNCIONARIO]: 'POST',
        [RolEnum.VENTANILLA]: 'POST',
      },
      '/api/documentos/firma/registro/lote': {
        [RolEnum.FUNCIONARIO]: 'PATCH',
        [RolEnum.VENTANILLA]: 'PATCH',
      },
      '/api/documentos/hoja-ruta/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/documentos/archivos-aprobacion/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/documentos/verificar-duplicar-documento/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/documentos/mis-documentos': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/documentos/asociar-nueva-hoja-ruta/:id': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/documentos/asociar-otra-hoja-ruta/:id': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/documentos/lista-administrador': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/documentos/lista-ids-administrador': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/documentos/externo/:id/enviar': {
        [RolEnum.GESTOR_SALIDA]: 'POST',
      },
      // COMPONENTES
      '/api/componentes/clasificacion/opciones': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/componentes/referencia/documentos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/componentes/derivacion-automatica': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/componentes/anulacion-documento/documentos': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },

      // USUARIOS INTERNOS
      '/api/admin/usuarios-internos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET|POST',
      },
      '/api/admin/usuarios-internos/regional': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/admin/usuarios-internos/:id': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/usuarios-internos/verificar/usuario': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/usuarios-internos/roles': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/usuarios-internos/:id/activacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/usuarios-internos/:id/inactivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/usuarios-internos/:id/baja': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/usuarios-internos/activar-ciudadano': {
        [RolEnum.TODOS]: 'POST', // Cada usuario puede activar su rol de ciudadano
      },
      '/api/admin/usuarios-internos/usuario/:id': {
        [RolEnum.TODOS]: 'GET', // Cada usuario puede ver el detalle de su cuenta, solo el admin puede ver de todos
      },
      '/api/admin/usuarios-internos/usuario/:id/usuarioCargo': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/usuarios-internos/usuario/:id/usuarioCargo/:idUsuarioCargo': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH|DELETE',
      },
      '/api/admin/usuarios-internos/usuario/:id/usuarioCargo/:idUsuarioCargo/finalizar':
        {
          [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
        },
      '/api/admin/usuarios-internos/usuario/:id/usuarioComision': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/usuarios-internos/usuario/:id/usuarioComision/:idUsuarioComision':
        {
          [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH|DELETE',
        },
      '/api/admin/usuarios-internos/usuario/:id/usuarioComision/:idUsuarioComision/finalizar':
        {
          [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
        },
      '/api/admin/usuarios-internos/usuario/:id/usuarioRol': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/usuarios-internos/usuario/:id/usuarioRol/:idUsuarioRol': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'DELETE',
      },
      '/api/admin/usuarios-internos/usuario/:id/admin-entidad': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },
      '/api/admin/usuarios-internos/usuario/:id/historico-cargos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/usuarios-internos/usuario/:id/historico-comision': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/usuarios-internos/usuarios-ventanilla/:id': {
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
      },

      // ASIGNACIONES
      '/api/admin/asignacion/gestores-disponibles': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/asignacion/ventanillas-disponibles': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/asignacion/cargos-disponibles-para-secretario': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/asignacion/cargos-disponibles-para-funcionario': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/asignacion/organismos-disponibles-para-comision': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/asignacion/regionales-disponibles': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/asignacion/roles-disponibles': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/gestor-correspondencia/:id/activacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/gestor-correspondencia/:id/inactivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      //ENTIDAD
      '/api/admin/configuracion-inicial/verificar/entidad': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/configuracion-inicial/perfil/entidad': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/configuracion-inicial/entidad': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/configuracion-inicial/entidad/contactos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/configuracion-inicial/update/logo': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/admin/permisos-derivacion/lista-grupos/:tipo': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/admin/permisos-derivacion': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET|POST',
      },
      '/api/admin/permisos-derivacion/iniciar': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/permisos-derivacion/permisos-ventanilla-digital': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
      },
      //PERMISOS DOCUMENTOS
      '/api/admin/permisos-documentos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET|POST',
      },
      '/api/admin/permisos-documentos/lista-grupos/:tipo': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/admin/permisos-documentos/lista-permisos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
      },

      //STORAGE
      '/api/storage/upload/:tipo': {
        [RolEnum.TODOS]: 'POST',
      },
      '/api/storage/archivo/:nombre': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/storage/image-html/:nombre': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/storage/archivo/:nombre/eliminar': {
        [RolEnum.TODOS]: 'DELETE',
      },
      '/api/storage/foto-perfil/:nombre': {
        [RolEnum.TODOS]: 'GET',
      },

      //DESTINATARIO
      '/api/admin/destinatarios': {
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'POST|GET',
      },
      '/api/admin/destinatarios/:id': {
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'PATCH|DELETE',
      },
      '/api/admin/destinatarios/:id/activacion': {
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'PATCH',
      },
      '/api/admin/destinatarios/:id/inactivacion': {
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'PATCH',
      },
      '/api/admin/destinatarios/entidades': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'GET',
      },
      '/api/admin/destinatarios/sincronizar': {
        [RolEnum.ADMINISTRADOR_CONTACTOS]: 'PATCH',
      },

      // TRANSFERENCIAS
      '/api/admin/transferencias/buscar-destinatarios': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/transferencias/:id': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
      },
      '/api/admin/transferencias': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'POST',
      },

      // SOLICITUDES CIUDADANO
      '/api/solicitudes-ciudadano': {
        [RolEnum.CIUDADANO]: 'GET|POST',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET|POST',
      },
      '/api/solicitudes-ciudadano/:id': {
        [RolEnum.CIUDADANO]: 'PUT|DELETE|GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'PUT|DELETE|GET',
      },
      '/api/solicitudes-ciudadano/atendidas': {
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
      },
      '/api/solicitudes-ciudadano/:id_hoja_ruta/enviar': {
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
      },
      '/api/solicitudes-ciudadano/:id_hoja_ruta/resultado': {
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
      },
      '/api/solicitudes-ciudadano/obtener-plantilla': {
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
      },
      // SOLICITUDES VENTANILLA
      '/api/solicitudes': {
        [RolEnum.VENTANILLA]: 'GET|POST',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/solicitudes/atendidas': {
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/solicitudes/con-cite': {
        [RolEnum.VENTANILLA]: 'POST',
      },
      '/api/solicitudes/:id_hoja_ruta': {
        [RolEnum.VENTANILLA]: 'GET|PUT|DELETE',
      },
      '/api/solicitudes/:id_hoja_ruta/derivar': {
        [RolEnum.VENTANILLA]: 'POST',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'POST',
        [RolEnum.GESTOR_SALIDA]: 'POST',
      },
      '/api/solicitudes/:id_hoja_ruta/cerrar': {
        [RolEnum.VENTANILLA]: 'POST',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'POST',
        [RolEnum.GESTOR_SALIDA]: 'POST',
      },
      '/api/solicitudes/:id_hoja_ruta/verificar-cierre': {
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/solicitudes/obtener-plantilla-fisico': {
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/solicitudes/archivar': {
        [RolEnum.GESTOR_SALIDA]: 'POST',
      },
      '/api/solicitudes/desarchivar': {
        [RolEnum.GESTOR_SALIDA]: 'POST',
      },
      '/api/solicitudes/:id/reabrir': {
        [RolEnum.GESTOR_SALIDA]: 'PATCH',
      },

      // BANDEJA HOJA DE RUTA
      '/api/hojas-ruta/con-documento': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/referencias': {
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/hojas-ruta/:id_hoja_ruta': {
        [RolEnum.FUNCIONARIO]: 'GET|DELETE',
        [RolEnum.VENTANILLA]: 'GET|DELETE',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/hojas-ruta/:id_hoja_ruta/derivar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/lista-destinatarios': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/hojas-ruta/solicitar-asociacion-nuevo-documento': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/:id/adjuntos': {
        [RolEnum.VENTANILLA]: 'PATCH',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'PATCH',
        [RolEnum.FUNCIONARIO]: 'PATCH',
        [RolEnum.GESTOR_SALIDA]: 'PATCH',
      },
      '/api/hojas-ruta/:id/cerrar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/:id/verificar-cierre': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/hojas-ruta/agrupar-hoja-ruta': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/:id/reabrir-hoja-ruta': {
        [RolEnum.FUNCIONARIO]: 'PATCH',
      },
      '/api/hojas-ruta/:id/historico-documentos': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
      },
      '/api/hojas-ruta/verifica-cite': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/hojas-ruta/archivar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/:id/modificar-asunto': {
        [RolEnum.FUNCIONARIO]: 'PATCH',
      },
      '/api/hojas-ruta/desarchivar': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/transferir-al-titular': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
      '/api/hojas-ruta/transferir-al-interino': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },

      // COMPONENTES
      '/api/componentes/flujo-aprobacion/destinatarios': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/componentes/flujo-aprobacion/destinatarios-de': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/componentes/lista-contactos': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/componentes/respuesta-ciudadano/hoja-ruta/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },

      // PROVEIDOS
      '/api/parametricas/proveido': {
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET|POST',
      },
      '/api/parametricas/proveido/:id_proveido': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH|DELETE',
      },
      '/api/parametricas/proveido/:id/activar': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/parametricas/proveido/:id/desactivar': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'PATCH',
      },
      '/api/parametricas/proveido/todos': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
        [RolEnum.SECRETARIO]: 'GET',
      },
      // APROBACIONES
      '/api/aprobaciones/interno/aprobar-multiple': {
        [RolEnum.FUNCIONARIO]: 'POST',
        [RolEnum.VENTANILLA]: 'POST',
      },
      '/api/aprobaciones/interno/aprobar-individual': {
        [RolEnum.FUNCIONARIO]: 'POST',
        [RolEnum.VENTANILLA]: 'POST',
      },
      '/api/aprobaciones/interno/:idDocumento/aprobar': {
        [RolEnum.FUNCIONARIO]: 'POST',
        [RolEnum.VENTANILLA]: 'POST',
      },
      '/api/aprobaciones/interno/:idArchivo/aprobar-adjunto': {
        [RolEnum.FUNCIONARIO]: 'POST',
        [RolEnum.VENTANILLA]: 'POST',
      },

      // DASHBOARD
      '/api/dashboard/cards': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/dashboard/charts': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },

      // ETIQUETAS
      '/api/etiquetas': {
        [RolEnum.FUNCIONARIO]: 'GET|POST',
        [RolEnum.VENTANILLA]: 'GET|POST',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET|POST',
        [RolEnum.GESTOR_SALIDA]: 'GET|POST',
      },
      '/api/etiquetas/:id': {
        [RolEnum.FUNCIONARIO]: 'DELETE|PUT',

        [RolEnum.VENTANILLA]: 'DELETE|PUT',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'DELETE|PUT',
        [RolEnum.GESTOR_SALIDA]: 'DELETE|PUT',
      },
      '/api/hojas-ruta/etiquetas/agregar': {
        [RolEnum.FUNCIONARIO]: 'POST',
        [RolEnum.VENTANILLA]: 'POST',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'POST',
        [RolEnum.GESTOR_SALIDA]: 'POST',
      },
      '/api/hojas-ruta/etiquetas/remover': {
        [RolEnum.FUNCIONARIO]: 'DELETE',
        [RolEnum.VENTANILLA]: 'DELETE',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'DELETE',
        [RolEnum.GESTOR_SALIDA]: 'DELETE',
      },

      //DOCUMENTOS COMPARTIDOS
      '/api/compartidos/documentos': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/compartidos/buscar-usuarios': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/compartidos/detalle-documento/:id': {
        [RolEnum.TODOS]: 'GET',
      },
      '/api/compartidos/finalizar-documento/:id': {
        [RolEnum.FUNCIONARIO]: 'DELETE',
      },
      '/api/compartidos/permisos-documento/:id': {
        [RolEnum.TODOS]: 'PATCH',
      },
      '/api/compartidos/documento/:id': {
        [RolEnum.FUNCIONARIO]: 'DELETE|PATCH|POST',
      },

      // COMPARTIR
      '/api/compartir/buscar-usuarios': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/compartir/documentos': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/compartir/documentos/:id': {
        [RolEnum.FUNCIONARIO]: 'POST|PATCH|DELETE',
      },
      '/api/compartir/documentos/:id/detalle': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/compartir/documentos/:id/finalizar': {
        [RolEnum.FUNCIONARIO]: 'DELETE',
      },
      '/api/compartir/documentos/:id/config': {
        [RolEnum.FUNCIONARIO]: 'PATCH',
      },
      '/api/compartir/hojas-ruta': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/compartir/hojas-ruta/:id/detalle': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/compartir/hojas-ruta/:id': {
        [RolEnum.FUNCIONARIO]: 'POST|PATCH|DELETE',
        [RolEnum.GESTOR_SALIDA]: 'POST|PATCH|DELETE',
      },
      '/api/compartir/hojas-ruta/:id/finalizar': {
        [RolEnum.FUNCIONARIO]: 'DELETE',
        [RolEnum.GESTOR_SALIDA]: 'DELETE',
      },

      // REFERENCIAS EXTERNAS
      '/api/componentes/referencia-externa/documentos': {
        [RolEnum.ADMINISTRADOR_ENTIDAD]: 'GET',
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
      },
      '/api/documentos-externos/documento/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },
      '/api/documentos-externos/adjunto/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
      },

      // SEGUIMIENTO
      '/api/seguimiento/hojas-ruta/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },
      '/api/seguimiento/solicitudes/:id': {
        [RolEnum.CIUDADANO]: 'GET',
        [RolEnum.ENTIDAD_PUBLICA]: 'GET',
      },
      '/api/seguimiento/documentos/:id': {
        [RolEnum.FUNCIONARIO]: 'GET',
        [RolEnum.VENTANILLA]: 'GET',
        [RolEnum.GESTOR_CORRESPONDENCIA]: 'GET',
        [RolEnum.GESTOR_SALIDA]: 'GET',
      },

      // PDF-DEMO
      '/api/demo/generar-pdf': {
        [RolEnum.FUNCIONARIO]: 'POST',
      },
    }

    const guardarCasbin = async (valoresCasbin: CasbinValue, tipo: string) => {
      for (const routePath of Object.keys(valoresCasbin)) {
        const rolNameList = Object.keys(valoresCasbin[routePath])
        for (const rolName of rolNameList) {
          const action = valoresCasbin[routePath][rolName]
          const datosRegistro = new CasbinRule({
            ptype: 'p',
            v0: rolName,
            v1: routePath,
            v2: action,
            v3: tipo,
          })
          await queryRunner.manager.save(datosRegistro)
        }
      }
    }
    await queryRunner.manager.clear(CasbinRule)
    await queryRunner.query(
      'TRUNCATE TABLE usuarios.casbin_rule RESTART IDENTITY'
    )
    await guardarCasbin(frontendRoutes, 'frontend')
    await guardarCasbin(backendRoutes, 'backend')
  }
}

export type RouteItem = {
  [key: string]: string
}

export type CasbinValue = {
  [key: string]: RouteItem
}
