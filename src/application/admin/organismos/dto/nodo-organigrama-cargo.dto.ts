import { TipoPermisosDerivacionEnum } from '../../permisos-derivacion/constant'
import { FuncionarioType } from '../../permisos-documentos/dto/filtro-listar-arbol-permisos-documentos.dto'

export interface nodoOrganigramaCargoType {
  value: string
  tipo: TipoPermisosDerivacionEnum
  label: string
  children?: nodoOrganigramaCargoType[]
  checked: boolean
  expanded?: boolean
  color: string
  datoAdicional?: string
  className?: string
}

export interface CargoType {
  id: string
  tipo: TipoPermisosDerivacionEnum
  nombre: string
  checked: boolean
  expanded?: boolean
  color: string
  datoAdicional: string[]
  className?: string
  disabled?: boolean
  children?: FuncionarioType[]
}
