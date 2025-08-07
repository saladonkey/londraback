import {
  Modulo,
  Propiedades,
} from '../../src/core/authorization/entity/modulo.entity'
import { MigrationInterface, QueryRunner } from 'typeorm'
import { USUARIO_SISTEMA } from '../../src/common/constants'

export class modulo1611497480901 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const items = [
      // MENU SECCION PRINCIPAL
      {
        nombre: 'Principal',
        url: '/principal',
        label: 'Principal',
        propiedades: {
          descripcion: 'Sección principal',
          orden: 1,
        },
        subMenus: [
          {
            nombre: 'inicio',
            url: '/admin/home',
            label: 'Inicio',
            propiedades: {
              icono: 'home',
              descripcion:
                'Vista de bienvenida con características del sistema',
              orden: 1,
            },
          },
          {
            nombre: 'perfil',
            url: '/admin/perfil',
            label: 'Perfil',
            propiedades: {
              icono: 'person',
              descripcion:
                'Información del perfil de usuario que inicio sesión',
              orden: 2,
            },
          },
          {
            nombre: 'entidad',
            url: '/admin/entidad',
            label: 'Entidad',
            propiedades: {
              icono: 'apartment',
              descripcion: 'Información de la entidad',
              orden: 3,
            },
          },
        ],
      },
      // MENU SECCIÓN ADMINISTRACIÓN
      {
        nombre: 'Administración',
        url: '/administracion',
        label: 'Administración',
        propiedades: {
          descripcion: 'Sección Administración',
          orden: 2,
        },
        subMenus: [
          {
            nombre: 'regionales',
            url: '/admin/regionales',
            label: 'Regionales',
            propiedades: {
              icono: 'maps_home_work',
              descripcion: 'Control de regionales del sistema',
              orden: 1,
            },
          },
          {
            nombre: 'unidades',
            url: '/admin/unidades',
            label: 'Unidades',
            propiedades: {
              icono: 'account_tree',
              descripcion: 'Vista de la lista de unidades organizaciones',
              orden: 2,
            },
          },
          {
            nombre: 'ventanillas',
            url: '/admin/ventanillas',
            label: 'Ventanillas',
            propiedades: {
              icono: 'business',
              descripcion: 'Vista de la lista de ventanillas',
              orden: 3,
            },
          },
          {
            nombre: 'cargos',
            url: '/admin/cargos',
            label: 'Cargos',
            propiedades: {
              icono: 'assignment_ind',
              descripcion: 'Control de cargos del sistema',
              orden: 4,
            },
          },
          {
            nombre: 'usuarios',
            url: '/admin/usuarios',
            label: 'Usuarios',
            propiedades: {
              icono: 'manage_accounts',
              descripcion: 'Control de usuarios del sistema',
              orden: 5,
            },
          },
        ],
      },
      // MENU SECCION CONFIGURACIONES
      {
        nombre: 'configuraciones',
        url: '/configuraciones',
        label: 'Configuración',
        propiedades: {
          descripcion: 'Sección de configuraciones',
          orden: 3,
        },
        subMenus: [
          {
            nombre: 'permisos-derivacion',
            url: '/admin/permisos-derivacion',
            label: 'Derivaciones',
            propiedades: {
              icono: 'rule',
              descripcion: 'Gestor de premisos de derivación',
              orden: 1,
            },
          },
          {
            nombre: 'tipos-documento',
            url: '/admin/tipos-documento',
            label: 'Plantillas',
            propiedades: {
              icono: 'article',
              descripcion: 'Gestor de plantillas',
              orden: 2,
            },
          },
          {
            nombre: 'destinatarios',
            url: '/admin/destinatarios',
            label: 'Destinatarios',
            propiedades: {
              icono: 'supervisor_account',
              descripcion: 'Sección para los destinatarios',
              orden: 3,
            },
          },
          {
            nombre: 'proveidos',
            url: '/admin/proveidos',
            label: 'Proveídos',
            propiedades: {
              icono: 'list_alt_icon',
              descripcion: 'Sección Proveidos',
              orden: 4,
            },
          },
          {
            nombre: 'permisos-documentos',
            url: '/admin/permisos-documentos',
            label: 'Permisos documentos',
            propiedades: {
              icono: 'rule_folder',
              descripcion: 'Gestor de permisos de documentos',
              orden: 5,
            },
          },
        ],
      },
      // MENU SECCION CONFIGURACIONES
      {
        nombre: 'correspondencia',
        url: '/correspondencia',
        label: 'Correspondencia',
        propiedades: {
          descripcion: 'Sección de envío de correspondencia',
          orden: 4,
        },
        subMenus: [
          {
            nombre: 'hojas-ruta',
            url: '/admin/hojas-ruta',
            label: 'Hojas de ruta',
            propiedades: {
              icono: 'folder',
              descripcion: 'Gestor de Hojas de Ruta',
              orden: 1,
            },
          },
          {
            nombre: 'documentos',
            url: '/admin/documentos',
            label: 'Documentos',
            propiedades: {
              icono: 'assignment',
              descripcion: 'Gestor de Documentos',
              orden: 2,
            },
          },
          {
            nombre: 'solicitudes',
            url: '/admin/solicitudes',
            label: 'Solicitudes',
            propiedades: {
              icono: 'folder',
              descripcion: 'Gestor de Solicitudes',
              orden: 3,
            },
          },
          // {
          //   nombre: 'atendidas',
          //   url: '/admin/atendidas',
          //   label: 'Atendidas',
          //   propiedades: {
          //     icono: 'assignment',
          //     descripcion: 'Gestor de Solicitudes Atendidas',
          //     orden: 4,
          //   },
          // },
          {
            nombre: 'bandeja',
            url: '/admin/bandeja',
            label: 'Hojas de ruta',
            propiedades: {
              icono: 'folder',
              descripcion: 'Bandeja de solicitudes',
              orden: 5,
            },
          },
          {
            nombre: 'recepcionar',
            url: '/admin/recepcionar',
            label: 'Recepcionar',
            propiedades: {
              icono: 'assignment',
              descripcion: 'Formulario de recepción de solicitudes',
              orden: 6,
            },
          },
          {
            nombre: 'aprobaciones',
            url: '/admin/aprobaciones',
            label: 'Aprobar y firmar',
            propiedades: {
              icono: 'fingerprint',
              descripcion: 'Gestor de Aprobaciones y Firmas',
              orden: 7,
            },
          },
        ],
      },
    ]

    for (const item of items) {
      const propiedades: Propiedades = {
        orden: item.propiedades.orden,
        descripcion: item.propiedades.descripcion,
      }
      const modulo = await queryRunner.manager.save(
        new Modulo({
          nombre: item.nombre,
          url: item.url,
          label: item.label,
          propiedades: propiedades,
          estado: 'ACTIVO',
          transaccion: 'SEEDS',
          usuarioCreacion: USUARIO_SISTEMA,
        })
      )

      for (const subMenu of item.subMenus) {
        const propiedad: Propiedades = {
          icono: subMenu.propiedades.icono,
          descripcion: subMenu.propiedades.descripcion,
          orden: subMenu.propiedades.orden,
        }
        await queryRunner.manager.save(
          new Modulo({
            nombre: subMenu.nombre,
            url: subMenu.url,
            label: subMenu.label,
            idModulo: modulo.id,
            propiedades: propiedad,
            estado: 'ACTIVO',
            transaccion: 'SEEDS',
            usuarioCreacion: USUARIO_SISTEMA,
          })
        )
      }
    }
  }

  /* eslint-disable */
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
