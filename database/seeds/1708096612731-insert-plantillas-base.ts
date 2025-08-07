import { MigrationInterface, QueryRunner } from 'typeorm'
import {
  ComponentePlantilla,
  Plantilla,
} from '../../src/application/admin/plantillas/entity'
import {
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../src/common/constants/parametro.enum'
import {
  ComponenteId,
  EtiquetaComponente,
} from '../../src/application/componentes'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import {
  DEFAULT_PAGE_CONFIG,
  EstadoPlantilla,
} from '../../src/application/admin/plantillas/constant'
import {
  ConfigTitulo,
  TextPositionTitulo,
  TextSizeTitulo,
  TextWeightTitulo,
} from '../../src/application/componentes/titulo/types'
import { createHash } from 'crypto'
import { componentesIniciales } from './1701726909552-insert-componentes'
import { CrearPlantillaDto } from '../../src/application/admin/plantillas/dto'

export class InsertPlantillasBase1708096612731 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const items = [
      {
        // id: 1 - ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL
        tipoPlantilla: ParamTipoPlantilla.EXTERNO,
        nombre: 'Documento Externo Digital',
        sigla: 'DED',
        version: 1,
        validezLegal: ParamValidezLegal.CIUDADANIA_DIGITAL,
        multiplesPara: false,
        componentePlantillaList: [
          {
            idComponente: ComponenteId.cite,
            config: { cite: true, hojaRuta: true, fecha: true, codigo: true },
          },
          {
            idComponente: ComponenteId.titulo,
            config: {
              textSize: TextSizeTitulo.MEDIUM,
              textWeight: TextWeightTitulo.BOLD,
              position: TextPositionTitulo.CENTER,
              titulo: 'Documento Externo Digital',
            } as ConfigTitulo,
          },
          {
            idComponente: ComponenteId.clasificacion,
            config: {
              requerido: true,
            },
          },
          {
            idComponente: ComponenteId.flujoAprobacionInvisible,
            config: {
              de: true,
              via: false,
              para: false,
              requerido: {
                de: true,
                via: false,
                para: false,
              },
            },
          },
          {
            idComponente: ComponenteId.derivacionAutomatica,
            config: {
              derivarA: true,
              requerido: true,
            },
          },
          {
            idComponente: ComponenteId.asunto,
            config: {
              requerido: true,
            },
          },
          {
            idComponente: ComponenteId.contenidoHTML,
            config: { titulo: 'Detalle', requerido: false },
          },
          {
            idComponente: ComponenteId.archivoAdjunto,
            config: {
              cantidad: 5,
              tamanioMaximoBytes: 10 * 1024 * 1024, // 10 MB
              tipo: 'pdf',
              titulo: 'Archivo adjunto',
              requerido: true,
            },
          },
          {
            idComponente: ComponenteId.piePagina,
            config: {
              piePagina: '',
            },
          },
        ],
      },
      {
        // id: 2 - ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL
        tipoPlantilla: ParamTipoPlantilla.EXTERNO,
        nombre: 'Documento Externo Físico',
        sigla: 'DEF',
        version: 1,
        validezLegal: ParamValidezLegal.CIUDADANIA_DIGITAL,
        multiplesPara: false,
        componentePlantillaList: [
          {
            idComponente: ComponenteId.cite,
            posicion: 0,
            config: { cite: true, hojaRuta: true, fecha: true, codigo: true },
          },
          {
            idComponente: ComponenteId.titulo,
            posicion: 1,
            config: {
              textSize: TextSizeTitulo.MEDIUM,
              textWeight: TextWeightTitulo.BOLD,
              position: TextPositionTitulo.CENTER,
              titulo: 'Documento Externo Físico',
            } as ConfigTitulo,
          },
          {
            idComponente: ComponenteId.clasificacion,
            posicion: 2,
            config: {
              requerido: true,
            },
          },
          {
            idComponente: ComponenteId.flujoAprobacionInvisible,
            posicion: 3,
            config: {
              de: true, // NELSON
              via: false,
              para: false,
            },
          },
          {
            posicion: 4,
            idComponente: ComponenteId.asunto,
            config: {
              requerido: true,
            },
          },
          {
            idComponente: ComponenteId.contenidoHTML,
            config: { titulo: 'Detalle' },
          },
          {
            posicion: 5,
            idComponente: ComponenteId.archivoAdjunto,
            config: {
              cantidad: 5,
              tamanioMaximoBytes: 10 * 1024 * 1024, // 10 MB
              tipo: 'pdf',
              titulo: 'Archivo adjunto',
              requerido: true,
            },
          },
          {
            posicion: 6,
            idComponente: ComponenteId.piePagina,
            config: {
              piePagina: '',
            },
          },
        ],
      },
    ]
    for (const item of items) {
      const datosPlantilla: CrearPlantillaDto = {
        id: '0',
        nombre: item.nombre,
        sigla: item.sigla,
        tipo: item.tipoPlantilla,
        validezLegal: item.validezLegal,
        multiplesPara: item.multiplesPara,
        componentes: item.componentePlantillaList
          .sort((a, b) => a.posicion - b.posicion)
          .map((item) => {
            return {
              config: item.config,
              posicion: item.posicion,
              etiqueta: componentesIniciales.find(
                (comp) => comp.id === item.idComponente
              )?.etiqueta as EtiquetaComponente,
            }
          }),
        configPagina: DEFAULT_PAGE_CONFIG,
      }
      const hashDatosPlantilla = createHash('sha256')
        .update(JSON.stringify(datosPlantilla))
        .digest('hex')

      const plantilla = new Plantilla({
        tipoPlantilla: item.tipoPlantilla,
        nombre: item.nombre,
        sigla: item.sigla,
        version: item.version,
        validezLegal: item.validezLegal,
        multiplesPara: item.multiplesPara,
        estado: EstadoPlantilla.PUBLICADO,
        usuarioCreacion: USUARIO_SISTEMA,
        hashDatosPlantilla: hashDatosPlantilla,
        transaccion: 'SEEDS',
      })
      const nuevaPlantilla = await queryRunner.manager.save(plantilla)

      for (const [index, compItem] of item.componentePlantillaList.entries()) {
        const compPlantilla = new ComponentePlantilla({
          idComponente: compItem.idComponente,
          idPlantilla: nuevaPlantilla.id,
          posicion: index,
          config: compItem.config,
          estado: 'ACTIVO',
          usuarioCreacion: USUARIO_SISTEMA,
          transaccion: 'SEEDS',
        })
        await queryRunner.manager.save(compPlantilla)
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
