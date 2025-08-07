import { EstadoDocumento } from '../../correspondencia/documentos/constant'
import {
  Documento,
  ParticipanteDoc,
} from '../../correspondencia/documentos/entity'
import {
  ParamClasificacion,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import {
  HojaRuta,
  ParticipanteHojaRuta,
} from '../../correspondencia/hojas-ruta/entity'
import { EstadoHojaRuta } from '../../correspondencia/hojas-ruta/constant'
import { UtilService } from '../../../common/lib/util.service'

export type ParticipanteDocumentoItemType = {
  idUsuario: string // solo si el item pertenece a un usuario
  genero?: string // solo si el item pertenece a un usuario
  fotoUrl?: string // URL de la foto con la cual se identifica a este item

  titulo: string // JUAN PEREZ
  subtitulo: string // Responsable de jurídica
  categoria: string // De
}

export type ParticipanteHojaRutaItemType = {
  tipo: ParamTipoParticipanteHR // Solo si se trata de un participante de Hoja de Ruta. CARGO | USUARIO | ENTIDAD | VENTANILLA | GESTOR_CORRESPONDENCIA | UNIDAD
  idTipo: string // id de la tabla tipo (cargo, usuario, entidad, ventanilla, etc.)

  idUsuario?: string // solo si el item pertenece a un usuario
  genero?: string // solo si el item pertenece a un usuario
  fotoUrl?: string // URL de la foto con la cual se identifica a este item

  titulo: string // JUAN PEREZ | ROSA FLORES | Agencia de Gobierno ... | Ventanilla LP | Gestor LP | Dirección General Ejecutiva
  subtitulo: string // Responsable de juridica | 123456 (CI) | AGETIC | Sopocachi, #23 | - | DGE
  categoria: string // Servidor público | Ciudadano | Entidad | Ventanilla | Gestor de correspondencia | Unidad Organizacional
}

/**
 * Función que determina si un documento puede o no ser compartido por el usuario actual (usuarioAuditoria)
 * @param documento
 * @param usuarioAuditoria
 * @param esMAE
 * @returns
 */
export const verificaSiPuedoCompartirDocumento = (
  documento: Partial<Documento>,
  usuarioAuditoria: string,
  esMAE = false
) => {
  const sePuedeCompartir =
    documento.estado === EstadoDocumento.REVISADO ||
    documento.estado === EstadoDocumento.FIRMADO

  const soyPropietario =
    documento.participantes?.some(
      (participante) =>
        participante.idUsuario === usuarioAuditoria &&
        participante.tipoParticipacion === ParamTipoParticipacionDoc.PROPIETARIO
    ) || false
  // (Solo aplica a la MAE): Solo la MAE puede compartir el documento SECRETO
  const soyMAETengoPermisoParaCompartirDocumentoSecreto =
    documento.resumen?.clasificacion === ParamClasificacion.SECRETO && esMAE

  // Participantes
  const soyParticipante = documento.participantes?.find(
    (participante) =>
      participante.idUsuario === usuarioAuditoria &&
      participante.tipoParticipacion !== ParamTipoParticipacionDoc.PROPIETARIO
  )

  const puedeCompartirParticipanteDe =
    !!documento.config?.permisoParaCompartir?.participanteDe
  const puedeCompartirParticipanteVia =
    !!documento.config?.permisoParaCompartir?.participanteVia
  const puedeCompartirParticipantePara =
    !!documento.config?.permisoParaCompartir?.participantePara

  const tengoPermisoParaCompartir =
    !!soyParticipante &&
    ((soyParticipante.tipoParticipacion === ParamTipoParticipacionDoc.DE &&
      puedeCompartirParticipanteDe) ||
      (soyParticipante.tipoParticipacion === ParamTipoParticipacionDoc.VIA &&
        puedeCompartirParticipanteVia) ||
      (soyParticipante.tipoParticipacion === ParamTipoParticipacionDoc.PARA &&
        puedeCompartirParticipantePara))

  const puedoCompartirlo =
    sePuedeCompartir &&
    (soyPropietario ||
      tengoPermisoParaCompartir ||
      soyMAETengoPermisoParaCompartirDocumentoSecreto)
  return {
    puedoCompartirlo,
    sePuedeCompartir,
    soyPropietario,
    puedeCompartirParticipanteDe,
    puedeCompartirParticipanteVia,
    puedeCompartirParticipantePara,
  }
}

/**
 * Función que determina si una hoja de ruta puede o no ser compartida por el usuario actual (usuarioAuditoria)
 * @param hojaRuta
 * @param usuarioAuditoria
 * @returns
 */
export const verificaSiPuedoCompartirHojaRuta = (
  hojaRuta: HojaRuta,
  usuarioAuditoria: string
) => {
  const sePuedeCompartir =
    hojaRuta.estado === EstadoHojaRuta.CREADO ||
    hojaRuta.estado === EstadoHojaRuta.EN_PROCESO ||
    hojaRuta.estado === EstadoHojaRuta.CERRADO

  const soyParticipante = hojaRuta.participantes.find(
    (participante) => participante.idUsuario === usuarioAuditoria
  )

  const tengoPermisoParaCompartir = !!soyParticipante

  const puedoCompartirlo = sePuedeCompartir && tengoPermisoParaCompartir

  return {
    puedoCompartirlo,
    sePuedeCompartir,
  }
}

export const armarParticipanteItemParaDocumento = (
  listaParticipantes: ParticipanteDoc[]
): ParticipanteDocumentoItemType[] => {
  const itemsValidos: ParticipanteDocumentoItemType[] = []
  listaParticipantes.forEach((participanteDoc) => {
    const participanteItem: ParticipanteDocumentoItemType = {
      idUsuario: participanteDoc.idUsuario || participanteDoc.usuario.id,
      genero: participanteDoc.usuario?.persona?.genero || undefined,
      fotoUrl: participanteDoc.usuario?.persona?.fotoPerfil
        ? UtilService.armarURLSegura(
            String(process.env.URL_BACKEND),
            `storage/foto-perfil`,
            participanteDoc.usuario.persona.fotoPerfil
          )
        : undefined,
      titulo: participanteDoc.usuario?.persona
        ? UtilService.armarNombreCompleto(participanteDoc.usuario.persona)
        : '',
      subtitulo: participanteDoc.cargo?.nombre || '',
      categoria: participanteDoc.paramTipoParticipacionDoc.nombre || '',
    }
    itemsValidos.push(participanteItem)
  })
  return itemsValidos
}

/**
 * Devuelve una lista de participantes sin que éstos se repitan por idUsuario.
 * @param listaParticipantes
 * @returns
 */
export function agruparParticipantesDeDocumento(
  listaParticipantes: ParticipanteDocumentoItemType[]
): Array<{
  participante: ParticipanteDocumentoItemType
  labelAgrupacion: string[] // Ej: 'Propietario, De'
}> {
  const mapUsuarios = new Map<
    string,
    {
      participante: ParticipanteDocumentoItemType
      labelAgrupacion: string[]
    }
  >()

  listaParticipantes.forEach((participante) => {
    const claveItem = `${participante.idUsuario}`
    const nuevaCategoria = participante.categoria
    if (mapUsuarios.has(claveItem)) {
      const item = mapUsuarios.get(claveItem)!
      if (!item.labelAgrupacion.includes(nuevaCategoria)) {
        item.labelAgrupacion.push(nuevaCategoria)
      }
    } else {
      mapUsuarios.set(claveItem, {
        participante,
        labelAgrupacion: [nuevaCategoria],
      })
    }
  })
  return Array.from(mapUsuarios.values())
}

export const armarParticipanteItemParaHojaRuta = (
  listaParticipantes: ParticipanteHojaRuta[]
): ParticipanteHojaRutaItemType[] => {
  const itemsValidos: ParticipanteHojaRutaItemType[] = []
  listaParticipantes.forEach((participanteHR) => {
    const tipo = participanteHR.tipoParticipante
    const idTipo = participanteHR.id

    if (tipo === ParamTipoParticipanteHR.USUARIO) {
      const participanteItem: ParticipanteHojaRutaItemType = {
        tipo,
        idTipo,

        idUsuario: participanteHR.idUsuario || participanteHR.usuario.id,
        genero: participanteHR.usuario?.persona?.genero || undefined,
        fotoUrl: participanteHR.usuario?.persona?.fotoPerfil
          ? UtilService.armarURLSegura(
              String(process.env.URL_BACKEND),
              `storage/foto-perfil`,
              participanteHR.usuario.persona.fotoPerfil
            )
          : undefined,

        titulo: participanteHR.usuario?.persona
          ? UtilService.armarNombreCompleto(participanteHR.usuario.persona)
          : '',
        subtitulo:
          participanteHR.participanteTipoUsuario?.persona?.nroDocumento || '',
        categoria: participanteHR.paramTipoParticipanteHR.nombre,
      }
      return itemsValidos.push(participanteItem)
    }

    if (tipo === ParamTipoParticipanteHR.CARGO) {
      const participanteItem: ParticipanteHojaRutaItemType = {
        tipo,
        idTipo,

        idUsuario: participanteHR.idUsuario || participanteHR.usuario.id,
        genero: participanteHR.usuario?.persona?.genero || undefined,
        fotoUrl: participanteHR.usuario?.persona?.fotoPerfil
          ? UtilService.armarURLSegura(
              String(process.env.URL_BACKEND),
              `storage/foto-perfil`,
              participanteHR.usuario.persona.fotoPerfil
            )
          : undefined,

        titulo: participanteHR.usuario?.persona
          ? UtilService.armarNombreCompleto(participanteHR.usuario.persona)
          : '',
        subtitulo: participanteHR.participanteTipoCargo?.nombre || '',
        categoria: participanteHR.paramTipoParticipanteHR.nombre,
      }
      return itemsValidos.push(participanteItem)
    }

    if (tipo === ParamTipoParticipanteHR.ENTIDAD) {
      const participanteItem: ParticipanteHojaRutaItemType = {
        tipo,
        idTipo,

        idUsuario: participanteHR.idUsuario || participanteHR.usuario?.id,
        genero: participanteHR.usuario?.persona?.genero || undefined,
        fotoUrl: undefined,

        titulo: participanteHR.participanteTipoEntidad?.nombre || '',
        subtitulo: participanteHR.participanteTipoEntidad?.sigla || '',
        categoria: participanteHR.paramTipoParticipanteHR.nombre,
      }
      return itemsValidos.push(participanteItem)
    }

    if (tipo === ParamTipoParticipanteHR.VENTANILLA) {
      const participanteItem: ParticipanteHojaRutaItemType = {
        tipo,
        idTipo,

        idUsuario: participanteHR.idUsuario || participanteHR.usuario?.id,
        genero: participanteHR.usuario?.persona?.genero || undefined,
        fotoUrl: undefined,

        titulo: participanteHR.participanteTipoVentanilla?.nombre || '',
        subtitulo: participanteHR.participanteTipoVentanilla?.direccion || '',
        categoria: participanteHR.paramTipoParticipanteHR.nombre,
      }
      return itemsValidos.push(participanteItem)
    }

    if (tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA) {
      const participanteItem: ParticipanteHojaRutaItemType = {
        tipo,
        idTipo,
        idUsuario: participanteHR.idUsuario || participanteHR.usuario?.id,
        genero: participanteHR.usuario?.persona?.genero || undefined,
        fotoUrl: undefined,

        titulo:
          participanteHR.participanteTipoGestorCorrespondencia?.nombre || '',
        subtitulo:
          participanteHR.participanteTipoGestorCorrespondencia?.regional
            .sigla || '',
        categoria: participanteHR.paramTipoParticipanteHR.nombre,
      }
      return itemsValidos.push(participanteItem)
    }
  })
  return itemsValidos
}

/**
 * Devuelve una lista de participantes sin que éstos se repitan más de una vez de manera consecutiva.
 * @returns
 * @param listaParticipantes
 */
export function agruparParticipantesHojaRuta(
  listaParticipantes: ParticipanteHojaRutaItemType[]
): Array<{
  participante: ParticipanteHojaRutaItemType
  labelAgrupacion: string[] // Ej: 'Servidor público, Ciudadano'
}> {
  const mapUsuarios = new Map<
    string,
    {
      participante: ParticipanteHojaRutaItemType
      labelAgrupacion: string[]
    }
  >()

  listaParticipantes.forEach((participante) => {
    const claveItem = `${participante.tipo}_${participante.idTipo}`
    const nuevaCategoria = participante.categoria
    if (mapUsuarios.has(claveItem)) {
      const item = mapUsuarios.get(claveItem)!
      if (!item.labelAgrupacion.includes(nuevaCategoria)) {
        item.labelAgrupacion.push(nuevaCategoria)
      }
    } else {
      mapUsuarios.set(claveItem, {
        participante,
        labelAgrupacion: [nuevaCategoria],
      })
    }
  })
  return Array.from(mapUsuarios.values())
}
