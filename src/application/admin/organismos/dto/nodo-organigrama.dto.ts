import { Regional } from '../../regionales/entity'
import { Organismo } from '../entity'

export interface nodoOrganigramaType {
  id: string
  sigla: string
  nombre: string
  estado: string
  tieneVentanilla?: boolean
  dependencias?: nodoOrganigramaType[]
  color?: string
  permisoAgregar?: boolean
  permisoEditar?: boolean
  permisoActualizarEstado?: boolean
  padre: {
    id: string
    sigla: string
    nombre: string
  }
  idRegional: string
  nombreRegional: string
  estadoRegional: string
}

export interface respuestaTreeOrganigramaType {
  id: string
  sigla: string
  nombre: string
  estado: string
  dependencias: respuestaTreeOrganigramaType[]
  organismoRegional: {
    regional: Regional
  }
  padre: Organismo
}
