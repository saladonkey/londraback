import { MigrationInterface, QueryRunner } from 'typeorm'
import {
  ComponenteId,
  EtiquetaComponente,
} from '../../src/application/componentes'
import {
  Componente,
  ComponentePlantilla,
} from '../../src/application/admin/plantillas/entity'
import { DatoJSON } from '../../src/application/admin/plantillas/constant'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import { TipoTextoEnum } from '../../src/application/componentes/form-input-texto/types'
import { TipoListaEnum } from '../../src/application/componentes/form-input-lista/types'
import { TipoInputFecha } from '../../src/application/componentes/form-input-fecha/types'
import { TipoInputOpciones } from '../../src/application/componentes/form-input-opciones/types'

export class AddComponentes1722627468813 implements MigrationInterface {
  nuevosComponentes = [
    {
      id: ComponenteId.formInputOpciones, // 20
      etiqueta: EtiquetaComponente.formInputOpciones,
      nombre: 'Form - Opciones',
      descripcion: 'Componente para agregar opciones de selección',
      icono: 'filter_alt',
      unico: false,
      valorEjemplo: {
        tipo: 'object',
        valor: {
          opcionSeleccionada: ['SI', 'NO'],
        },
      },
      valorInicial: {
        tipo: 'object',
        valor: {
          opcionSeleccionada: [],
        },
      },
      configInicial: {
        label: 'Opciones',
        requerido: false,
        tipo: TipoInputOpciones.SELECCION_UNICA,
        opciones: [],
        horizontal: true,
      },
    },
    {
      id: ComponenteId.formInputLista, // 21
      etiqueta: EtiquetaComponente.formInputLista,
      nombre: 'Form - Lista',
      descripcion: 'Componente para agregar listas de selección',
      icono: 'format_list_bulleted',
      unico: false,
      valorEjemplo: {
        tipo: 'object',
        valor: {
          opcionSeleccionada: ['SI', 'NO'],
        },
      },
      valorInicial: {
        tipo: 'object',
        valor: {
          opcionSeleccionada: [],
        },
      },
      configInicial: {
        label: 'Lista',
        requerido: false,
        tipo: TipoListaEnum.SELECCION_SIMPLE,
        placeholder: 'Seleccione una opción',
        opciones: [],
      },
    },
    {
      id: ComponenteId.formInputTexto, // 22
      etiqueta: EtiquetaComponente.formInputTexto,
      nombre: 'Form - Texto',
      descripcion: 'Componente para agregar texto',
      icono: 'edit_note',
      unico: false,
      valorEjemplo: {
        tipo: 'string',
        valor: 'Texto de ejemplo',
      },
      valorInicial: {
        tipo: 'string',
        valor: '',
      },
      configInicial: {
        label: 'Texto',
        requerido: false,
        tipo: TipoTextoEnum.TEXTO,
        placeholder: 'Ingrese un texto',
      },
    },
    {
      id: ComponenteId.formInputFecha, // 23
      etiqueta: EtiquetaComponente.formInputFecha,
      nombre: 'Form - Fecha',
      descripcion: 'Componente para agregar fechas',
      icono: 'date_range',
      unico: false,
      valorEjemplo: {
        tipo: 'string',
        valor: {
          fecha: '2024-08-08',
          hora: '12:00',
          fechaInicio: '2024-08-08',
          horaInicio: '12:00',
          fechaFin: '2024-08-08',
          horaFin: '15:30',
        },
      },
      valorInicial: {
        tipo: 'object',
        valor: {
          fecha: undefined,
          hora: undefined,
          fechaInicio: undefined,
          horaInicio: undefined,
          fechaFin: undefined,
          horaFin: undefined,
        },
      },
      configInicial: {
        label: 'Fecha',
        requerido: false,
        tipo: TipoInputFecha.FECHA_SIMPLE,
        ancho: 4,
      },
    },
  ]

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const item of this.nuevosComponentes) {
      const compInsert = new Componente({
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
      await queryRunner.manager.save(compInsert)
    }

    // ACTUALIZAMOS LA CONFIG DEL COMPONENTE DE TEXTO_HTML
    const componenteTextoHTML = await queryRunner.manager.findOne(Componente, {
      where: { id: ComponenteId.textoHTML },
    })
    if (componenteTextoHTML) {
      componenteTextoHTML.configInicial = {
        texto: '',
        requerido: false,
        editable: true,
      }
      await queryRunner.manager.save(componenteTextoHTML)
    }

    const componentesConfigurados = await queryRunner.manager.find(
      ComponentePlantilla,
      {
        where: { idComponente: ComponenteId.textoHTML },
      }
    )
    for (const componente of componentesConfigurados) {
      componente.config = {
        ...componente.config,
        editable: false,
      }
      await queryRunner.manager.save(componente)
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
