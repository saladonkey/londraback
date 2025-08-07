import {
  ConfigComponenteJSON,
  ConfigPaginaJSON,
  DatoJSON,
} from '../../../admin/plantillas/constant'
import { ConfigDocJSON, ResumenJSON } from '../constant'
import {
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { EtiquetaComponente } from '../../../componentes'

export class CrearDocumentoDto {
  valores: DatoDto[]
  resumen: ResumenJSON
  idOrganismo: string | null
  datosPlantilla: DatosPlantillaDocumentoDto
  config?: ConfigDocJSON | null
}

export class DatoDto {
  etiqueta: string
  valor: DatoJSON
}

export class ValorCiteDto {
  hojaRuta?: string
  cite?: string
  codigo?: string
  fecha?: string
}

export class ValorComponentesDto {
  id: string
  config: ConfigComponenteJSON
  posicion: number
  componente: {
    etiqueta: EtiquetaComponente
    nombre: string
    unico: boolean | undefined
    idComponente: string
    valorInicial: DatoJSON
    valorEjemplo: DatoJSON
    contenidoEJS: string
  }
}

export class DatosPlantillaDocumentoDto {
  id: string
  nombre: string
  sigla: string
  tipo: ParamTipoPlantilla
  validezLegal: ParamValidezLegal
  estado: string
  multiplesPara: boolean
  componentes: ValorComponentesDto[]

  hashDatosPlantilla?: string
  configPagina: ConfigPaginaJSON | null
  version: number
}
