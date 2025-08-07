import { ApiProperty } from '@nestjs/swagger'
import {
  TipoDestinoPermisosDocumentosEnum,
  TipoOrigenPermisosDocumentosEnum,
} from '../constant'
import { TipoPermisosDerivacionEnum } from '../../permisos-derivacion/constant'

export class FiltrosListarArbolPermisosDocumentosDto {
  @ApiProperty({ example: '1', name: 'idOrigen' })
  idOrigen: string

  @ApiProperty({ example: 'UNIDADES', name: 'tipoOrigen' })
  tipoOrigen: TipoOrigenPermisosDocumentosEnum
}

export interface FuncionarioType {
  id: string
  value: string
  tipo: TipoDestinoPermisosDocumentosEnum
  label: string
  nombre: string
  detalleDocumentos: DetalleDocumentoType[]
  checked: boolean
  expanded?: boolean
  disabled?: boolean
  color: string
  datoAdicional: string[]
  className?: string
}

export interface DetalleDocumentoType {
  id: string
  idDestino: string
  tipoDestino: string
  detallesPermiso: any
}

export interface nodoOrganigramaCargoPermisosType {
  value: string
  tipo: TipoPermisosDerivacionEnum
  label: string
  children?: nodoOrganigramaCargoPermisosType[]
  checked: boolean
  expanded?: boolean
  disabled?: boolean
  color: string
  datoAdicional?: string
  className?: string
  detalleDocumentos?: DetalleDocumentoType[]
}

export interface PermisoDocumentoFiltroType {
  idUsuario: string | null
  idUnidad: string | null
  permisos: DetallePermisoType[]
  idDocumentos: string[]
}

export interface DetallePermisoType {
  idUsuarioDestino: string | null
  idUnidadesDestino: string[] | null
  idPlantillas: string[]
  tipoDocumentos: string[]
}
