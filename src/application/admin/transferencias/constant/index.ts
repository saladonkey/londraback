import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'
import { EstadoDocumento } from '../../../correspondencia/documentos/constant'

export type DestinatarioItem = {
  tipo: ParamTipoParticipanteHR
  idTipo: string //                 | {idVentanilla}             | {idCargo}       | {idUsuario}     | {idGestorCorrespondencia}   | {idEntidad}     | {idOrganismo}     |
  idUsuario?: string //             | -                          | {idUsuario}     | {idUsuario}     | -                           | -               | -                 |
  nombre: string //                 | {nombreVentanilla}         | {nombrePersona} | {nombrePersona} | {nombreGestor}              | {nombreEntidad} | {nombreOrganismo} |
  titulo?: string //                | "Ventanilla" o "V Digital" | {nombreCargo}   | "Ciudadano"     | "Gestor de correspondencia" | "Entidad"       | {siglaOrganismo}  |
  cargoInterino: boolean
}

export const ESTADO_DOCUMENTOS_PENDIENTES_HOJA_RUTA_TRANSFERENCIA = [
  EstadoDocumento.EN_REVISION,
  EstadoDocumento.PENDIENTE_ASOCIACION,
]
