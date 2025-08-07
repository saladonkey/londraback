import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'

export class RolUsuarioParticipanteDto {
  idRol: string
  rol: string
  nombre: string
  modulos: Array<any>
  datosAcceso: { participante: ParticipanteAuditoria | null }
  bandejaPrincipal: string | null
}
