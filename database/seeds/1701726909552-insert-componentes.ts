import { MigrationInterface, QueryRunner } from 'typeorm'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import { Componente } from '../../src/application/admin/plantillas/entity'
import {
  EtiquetaComponente,
  ComponenteId,
} from '../../src/application/componentes'
import { DatoJSON } from '../../src/application/admin/plantillas/constant'
import { TipoPermisosDerivacionEnum } from '../../src/application/admin/permisos-derivacion/constant'
import { ParamClasificacion } from '../../src/common/constants/parametro.enum'
import { TipoDerivacion } from '../../src/application/correspondencia/derivaciones/dto/derivar-hoja-ruta.dto'
import {
  TextPositionTitulo,
  TextSizeTitulo,
} from '../../src/application/componentes/titulo/types'
import {
  VALOR_CITE_DOCUMENTO,
  VALOR_CITE_HOJA_RUTA,
  VALOR_CODIGO,
  VALOR_FECHA,
} from '../../src/application/componentes/cite/types'

export const componentesIniciales = [
  {
    id: ComponenteId.cite, // 1
    etiqueta: EtiquetaComponente.cite,
    nombre: 'Cite',
    descripcion: 'Componente para mostrar el cite del documento',
    icono: 'confirmation_number',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        cite: '[CITE]',
        hojaRuta: 'HRE-AGETIC/0001/2023',
        fecha: '11/05/2023',
        codigo: 'SDF34DFS3',
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        cite: VALOR_CITE_DOCUMENTO,
        hojaRuta: VALOR_CITE_HOJA_RUTA,
        fecha: VALOR_FECHA,
        codigo: VALOR_CODIGO,
      },
    },
    configInicial: {
      cite: true,
      hojaRuta: true,
      fecha: true,
      codigo: true,
    },
  },
  {
    id: ComponenteId.titulo, // 2
    etiqueta: EtiquetaComponente.titulo,
    nombre: 'Título',
    descripcion: 'Título que se mostrará en el documento.',
    icono: 'title',
    unico: false,
    valorEjemplo: { tipo: 'object', valor: {} },
    valorInicial: { tipo: 'object', valor: {} },
    configInicial: {
      textSize: TextSizeTitulo.MEDIUM,
      position: TextPositionTitulo.CENTER,
      titulo: 'Título Principal',
    },
  },
  {
    id: ComponenteId.clasificacion, // 3
    etiqueta: EtiquetaComponente.clasificacion,
    nombre: 'Clasificación',
    unico: true,
    descripcion: 'Clasificación del documento',
    icono: 'label_important',
    valorEjemplo: {
      tipo: 'object',
      valor: {
        item: {
          codigo: ParamClasificacion.RESERVADO,
          nombre: 'Reservado',
        },
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        item: undefined,
      },
    },
    configInicial: {
      requerido: true,
      ocultarEnPdf: false,
    },
  },
  {
    id: ComponenteId.asunto, // 4
    etiqueta: EtiquetaComponente.asunto,
    nombre: 'Asunto',
    descripcion: 'Asunto del documento',
    icono: 'text_fields',
    unico: false,
    valorEjemplo: {
      tipo: 'string',
      valor: 'Elaboración de Informe Técnico',
    },
    valorInicial: {
      tipo: 'string',
      valor: '',
    },
    configInicial: {
      requerido: true,
      ocultarEnPdf: false,
    },
  },
  {
    id: ComponenteId.referencia, // 5
    etiqueta: EtiquetaComponente.referencia,
    nombre: 'Referencia',
    descripcion: 'Referencia a otros documentos',
    icono: 'insert_link',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        items: [
          { idDocumento: '1', cite: 'AGETIC/IT/0001/2023' },
          { idDocumento: '2', cite: 'AGETIC/IT/0002/2023' },
        ],
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        items: [],
      },
    },
    configInicial: {
      requerido: false,
    },
  },
  {
    id: ComponenteId.flujoAprobacion, // 6
    etiqueta: EtiquetaComponente.flujoAprobacion,
    nombre: 'Flujo de aprobación',
    descripcion: 'Flujos de aprobación visible en el documento',
    icono: 'checklist_rtl',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        de: [
          {
            idUsuario: '1',
            idTipo: '1',
            tipo: 'CARGO',
            nombre: 'Fernando Murguia',
            titulo: 'Director General Ejecutivo',
            cargoInterino: false,
          },
        ],
        via: [
          {
            idUsuario: '2',
            idTipo: '2',
            tipo: 'CARGO',
            nombre: 'Alex Quispe',
            titulo: 'Responsable de investigación',
            cargoInterino: false,
          },
        ],
        para: [
          {
            idUsuario: '3',
            idTipo: '3',
            tipo: 'CARGO',
            nombre: 'Ronald Escobar',
            titulo: 'Profesional en desarrollo de software',
            cargoInterino: false,
          },
        ],
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        de: [],
        via: [],
        para: [],
      },
    },
    configInicial: {
      de: true,
      via: true,
      para: true,
      requerido: {
        de: true,
        via: false,
        para: true,
      },
    },
  },
  {
    id: ComponenteId.flujoAprobacionInvisible, // 7
    etiqueta: EtiquetaComponente.flujoAprobacionInvisible,
    nombre: 'Flujo de aprobación invisible',
    descripcion: 'Flujos de aprobación invisible del documento',
    icono: 'fact_check',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        de: [
          {
            idUsuario: '1',
            idTipo: '1',
            tipo: 'CARGO',
            nombre: 'Fernando Murguia',
            titulo: 'Director General Ejecutivo',
            cargoInterino: false,
          },
        ],
        via: [
          {
            idUsuario: '2',
            idTipo: '2',
            tipo: 'CARGO',
            nombre: 'Alex Quispe',
            titulo: 'Responsable de investigación',
            cargoInterino: false,
          },
          {
            idUsuario: '4',
            idTipo: '4',
            tipo: 'CARGO',
            nombre: 'Andrea Lopez',
            titulo: 'Responsable de investigación',
            cargoInterino: false,
          },
        ],
        para: [
          {
            idUsuario: '3',
            idTipo: '3',
            tipo: 'CARGO',
            nombre: 'Ronald Escobar',
            titulo: 'Profesional en desarrollo de software',
            cargoInterino: false,
          },
        ],
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        de: [],
        via: [],
        para: [],
      },
    },
    configInicial: {
      de: true,
      via: true,
      para: true,
      requerido: {
        de: true,
        via: false,
        para: true,
      },
    },
  },
  {
    id: ComponenteId.derivacionAutomatica, // 8
    etiqueta: EtiquetaComponente.derivacionAutomatica,
    nombre: 'Derivación automática',
    descripcion: 'Derivación automática del documento',
    icono: 'schedule_send',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        derivarA: [
          {
            destinatario: {
              idTipo: '1',
              tipo: TipoPermisosDerivacionEnum.VENTANILLA,
              nombre: 'Ventanilla La Paz',
              titulo: 'Ventanilla',
            },
            proveido: '-',
            idDocumentoPrincipal: '0',
            tipoDerivacion: TipoDerivacion.ORIGINAL,
          },
        ],
        derivacionAutomatica: true,
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        derivarA: [],
        derivacionAutomatica: false,
      },
    },
    configInicial: {
      requerido: false,
    },
  },
  {
    id: ComponenteId.contenidoHTML, // 9
    etiqueta: EtiquetaComponente.contenidoHTML,
    nombre: 'Contenido HTML',
    descripcion:
      'Contenido HTML del documento para que el usuario ingrese su contenido',
    icono: 'border_color',
    unico: false,
    valorEjemplo: {
      tipo: 'string',
      valor: `<p class="MuiTypography-root MuiTypography-body1 mui-1sebke1-MuiTypography-root">Lorem ipsum dolor sit amet consectetur adipisicing elit. Et quasi nostrum nisi incidunt assumenda quod voluptatibus consequatur nam doloribus. Nihil ullam modi nostrum, facere sint in aliquam quos commodi laudantium.</p>`,
    },
    valorInicial: {
      tipo: 'string',
      valor: '',
    },
    configInicial: {
      titulo: '',
      requerido: false,
    },
  },
  {
    id: ComponenteId.documentoPrincipal, // 10
    etiqueta: EtiquetaComponente.documentoPrincipal,
    nombre: 'Documentos Principal',
    descripcion: 'Permite agregar el documento principal del documento',
    icono: 'description',
    unico: true,
    valorEjemplo: { tipo: 'object', valor: {} },
    valorInicial: { tipo: 'object', valor: {} },
    configInicial: {
      requerido: false,
    },
  },
  {
    id: ComponenteId.archivoAdjunto, // 11
    etiqueta: EtiquetaComponente.archivoAdjunto,
    nombre: 'Archivo adjunto',
    descripcion: 'Para adjuntar archivos',
    icono: 'picture_as_pdf',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        archivos: [
          {
            id: '1',
            transactionId: '1',
            uploaded: false,
            nombreOriginal: 'adjunto1.pdf',
            nombreUUID: 'UUID',
            tamanioBytes: 124,
            tipo: 'pdf',
          },
          {
            id: '2',
            transactionId: '2',
            uploaded: false,
            nombreOriginal: 'adjunto2.pdf',
            nombreUUID: 'UUID',
            tamanioBytes: 33,
            tipo: 'pdf',
          },
          {
            id: '3',
            transactionId: '3',
            uploaded: false,
            nombreOriginal: 'adjunto3.pdf',
            nombreUUID: 'UUID',
            tamanioBytes: 12,
            tipo: 'pdf',
          },
        ],
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        archivos: [],
      },
    },
    configInicial: {
      cantidad: 5,
      tamanioMaximoBytes: 5000000,
      tipo: 'pdf',
      requerido: false,
    },
  },
  {
    id: ComponenteId.conCopiaArchivo, // 12
    etiqueta: EtiquetaComponente.conCopiaArchivo,
    nombre: 'Con copia archivo',
    descripcion: 'Mosca',
    icono: 'content_copy',
    unico: true,
    valorEjemplo: {
      tipo: 'string',
      valor: 'CCA',
    },
    valorInicial: {
      tipo: 'string',
      valor: '...',
    },
    configInicial: {},
  },
  {
    id: ComponenteId.saltoPagina, // 13
    etiqueta: EtiquetaComponente.saltoPagina,
    nombre: 'Salto de página',
    descripcion: '',
    icono: 'insert_page_break',
    unico: false,
    valorEjemplo: { tipo: 'object', valor: {} },
    valorInicial: { tipo: 'object', valor: {} },
    configInicial: {},
  },
  {
    id: ComponenteId.piePagina, // 14
    etiqueta: EtiquetaComponente.piePagina,
    nombre: 'Pie de página',
    descripcion: 'Pie de página del documento',
    icono: 'article',
    unico: true,
    valorEjemplo: {
      tipo: 'string',
      valor:
        'Puede verificar el contenido en el siguiente enlace: https://enlacedeprueba.coms',
    },
    valorInicial: {
      tipo: 'string',
      valor: '...',
    },
    configInicial: {
      piePagina: `Este documento puede ser verificado en ${process.env.URL_FRONTEND}verificar-documento`,
    },
  },
  {
    id: ComponenteId.textoHTML, // 15
    etiqueta: EtiquetaComponente.textoHTML,
    nombre: 'Valor texto HTML',
    descripcion:
      'Contenido HTML del documento para que el solo visualice la información.',
    icono: 'integration_instructions',
    unico: false,
    valorEjemplo: {
      tipo: 'string',
      valor: `<p class="MuiTypography-root MuiTypography-body1 mui-1sebke1-MuiTypography-root">Lorem ipsum dolor sit amet consectetur adipisicing elit. Et quasi nostrum nisi incidunt assumenda quod voluptatibus consequatur nam doloribus. Nihil ullam modi nostrum, facere sint in aliquam quos commodi laudantium.</p>`,
    },
    valorInicial: {
      tipo: 'string',
      valor: '',
    },
    configInicial: {
      requerido: false,
    },
  },
  {
    id: ComponenteId.listaContactos, // 16
    etiqueta: EtiquetaComponente.listaContactos,
    nombre: 'Lista destinatarios',
    descripcion: 'Lista destinatarios.',
    icono: 'group',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        items: [
          {
            id: '1',
            nombre: 'Juan Perez',
            cargo: 'Director',
            institucion: 'AGETIC',
          },
        ],
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        items: [],
      },
    },
    configInicial: {
      requerido: true,
    },
  },
  {
    id: ComponenteId.anulacionDocumento, // 17
    etiqueta: EtiquetaComponente.anulacionDocumento,
    nombre: 'Anulación de documento',
    descripcion: 'Seleccionar documentos a anular.',
    icono: 'cancel_schedule_send',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        items: [
          {
            idDocumento: '1',
            cite: 'AGETIC/IT/0001/2023',
          },
        ],
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        items: [],
      },
    },
    configInicial: {
      requerido: true,
      multiple: false,
    },
  },
  {
    id: ComponenteId.documentoMasivo, // 18
    etiqueta: EtiquetaComponente.documentoMasivo,
    nombre: 'Documento masivo',
    descripcion: 'Creación y envió de documento a varios destinatarios.',
    icono: 'file_copy',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        de: [
          {
            idUsuario: '1',
            idTipo: '1',
            tipo: 'CARGO',
            nombre: 'Fernando Murguia',
            titulo: 'Director General Ejecutivo',
            cargoInterino: false,
          },
        ],
        via: [
          {
            idUsuario: '4',
            idTipo: '4',
            tipo: 'CARGO',
            nombre: 'Andrea Lopez',
            titulo: 'Responsable de investigación',
            cargoInterino: false,
          },
        ],
        para: [
          {
            idUsuario: '3',
            idTipo: '3',
            tipo: 'CARGO',
            nombre: 'Ronald Escobar',
            titulo: 'Profesional en desarrollo de software',
            cargoInterino: false,
          },
          {
            idUsuario: '2',
            idTipo: '2',
            tipo: 'CARGO',
            nombre: 'Alex Quispe',
            titulo: 'Responsable de investigación',
            cargoInterino: false,
          },
        ],
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        de: [],
        via: [],
        para: [],
      },
    },
    configInicial: {
      de: true,
      via: true,
      para: true,
      requerido: {
        de: true,
        via: false,
        para: true,
      },
    },
  },
  {
    id: ComponenteId.respuestaCiudadano, // 19
    etiqueta: EtiquetaComponente.respuestaCiudadano,
    nombre: 'Respuesta ciudadano',
    descripcion:
      'Respuesta al ciudadano que ingreso su solicitud por ventanilla.',
    icono: 'co_present',
    unico: true,
    valorEjemplo: {
      tipo: 'object',
      valor: {
        items: [
          {
            idUsuario: '4',
            tipo: 'ENTIDAD',
            nombre: 'Andrea Lopez',
            titulo: 'Responsable de investigación',
            cargoInterino: false,
          },
        ],
        responderCiudadano: true,
      },
    },
    valorInicial: {
      tipo: 'object',
      valor: {
        items: [],
        responderCiudadano: false,
      },
    },
    configInicial: {
      requerido: true,
    },
  },
]

export class InsertComponentesDocumentos1701726909552
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const componente = componentesIniciales.map((item) => {
      return new Componente({
        id: item.id,
        etiqueta: item.etiqueta,
        nombre: item.nombre,
        icono: item.icono,
        unico: item.unico,
        descripcion: item.descripcion,
        valorEjemplo: item.valorEjemplo as DatoJSON,
        valorInicial: item.valorInicial as DatoJSON,
        configInicial: item.configInicial,
        estado: 'ACTIVO',
        usuarioCreacion: USUARIO_SISTEMA,
        transaccion: 'SEEDS',
      })
    })

    await queryRunner.manager.save(componente)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
