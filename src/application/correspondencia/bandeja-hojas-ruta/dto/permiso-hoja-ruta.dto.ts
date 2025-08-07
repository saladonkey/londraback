import {
  PermisosEditorHojaRuta,
  PermisosTablaHojaRuta,
  PermisosVisorHojaRuta,
} from '../types'

export class PermisosHojaRutaDto {
  tabla: PermisosTablaHojaRuta[]
  visor: PermisosVisorHojaRuta[]
  editor?: PermisosEditorHojaRuta[]
}
