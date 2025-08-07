import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { DocumentoRepository } from '../../documentos/repository'
import { EntityManager } from 'typeorm'
import {
  DatosRespuestaActualizarEstadoTransaccion,
  DatosRespuestaSolicitudExternaSalidaJSON,
  EstadoDocumento,
} from '../../documentos/constant'
import { EtiquetaComponente } from '../../../componentes'
import {
  ItemListaContactosType,
  ValorListaContactoType,
} from '../../../componentes/lista-contactos/types'
import { HojaRutaService } from '../../hojas-ruta/service'
import { SolicitudesExternasSalidaRepository } from '../../documentos/repository/solicitudes-externas-salida.repository'
import { NidoLondrasService } from '../../../../core/external-services/nido-londras/nido-londras.service'
import {
  EnviarSolicitudNidoType,
  ValidezLegalEnum,
} from '../../../../core/external-services/nido-londras/types'
import { DatoDocumento, PlantillaDocumento } from '../../documentos/entity'
import dayjs from 'dayjs'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import { SolicitudesExternasSalidaEstado } from '../../documentos/entity/solicitudes-externas-salida.entity'
import {
  CodigosRespuestaLondraEnum,
  CodigosRespuestaNidoEnum,
  InfoCodigosRespuestaNido,
} from '../../../../common/constants'
import { ConsultaCargoRepository } from '../../../admin/cargos/repository'
import { UtilService } from '../../../../common/lib/util.service'
import { NidoLondrasException } from '../../../../common/exceptions'
import { v4 as uuid } from 'uuid'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'
import { RespuestaDocumentoSalidaDto } from '../dto'

export type DatosEnvioSolicitudExternaSalidaJSON = {
  datosEnvio: EnviarSolicitudNidoType
  fecha: string
  enviadoPor: string // NOMBRE USUARIO QUE ENVIÓ EL DOCUMENTO
} & {
  valorComponenteContacto: ItemListaContactosType
}

@Injectable()
export class FlujoDocumentoExternoService extends BaseService {
  constructor(
    private documentoRepositorio: DocumentoRepository,
    @Inject()
    private consultaCargoRepositorio: ConsultaCargoRepository,
    private hojaRutaServicio: HojaRutaService,
    private solicitudesSalientesRepositorio: SolicitudesExternasSalidaRepository,
    private readonly nidoLondraServicio: NidoLondrasService,
    private usuarioExtendidoService: UsuarioExtendidoService
  ) {
    super()
  }

  async enviarDocumentoExterno(
    datos: {
      idHojaRuta: string
    },
    idDocumento: string,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string,
    transaction?: EntityManager
  ): Promise<{
    estado: SolicitudesExternasSalidaEstado
  }> {
    const op = async (transaction: EntityManager) => {
      const documento = await this.obtenerDocumento(idDocumento, transaction)

      const datoComponenteListaContactos =
        this.verificarObtenerComponenteListaContactos(documento)

      // VERIFICAMOS QUE EL DOCUMENTO ESTE EN LA HOJA DE RUTA QUE ESTA CON EL USUARIO
      const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
        'para derivar la hoja de ruta',
        participante
      )

      const hojaRuta =
        await this.hojaRutaServicio.obtenerDetallePorParticipante(
          datos.idHojaRuta,
          {
            tipo: participante.tipo,
            ids: [idTipoParticipante],
          },
          usuarioAuditoria
        )

      if (!hojaRuta) {
        throw new PreconditionFailedException(
          'No se pudo encontrar la hoja de ruta para enviar el documento'
        )
      }

      const participanteHojaRuta = hojaRuta.participantes.find(
        (part) =>
          part.idTipoParticipante === idTipoParticipante &&
          part.tipoParticipante === participante.tipo &&
          part.idUsuario === null
      )

      if (
        !participanteHojaRuta ||
        !participanteHojaRuta.estaConmigo ||
        rolAuditoria !== IdRolEnum.GESTOR_SALIDA
      ) {
        throw new PreconditionFailedException(
          'El usuario no tiene permisos para enviar el documento'
        )
      }

      if (
        [
          EstadoHojaRuta.ANULADO,
          EstadoHojaRuta.CERRADO,
          EstadoHojaRuta.ELIMINADO,
        ].includes(hojaRuta.estado as EstadoHojaRuta)
      ) {
        throw new PreconditionFailedException(
          `La hoja de ruta no se encuentra en estado válido para enviar el documento`
        )
      }

      const idEntidadGobBo =
        datoComponenteListaContactos.items[0].idEntidadGobBo

      const solicitudSalienteExistente =
        await this.solicitudesSalientesRepositorio.buscarPorDocumento(
          idDocumento,
          transaction
        )

      if (!solicitudSalienteExistente) {
        throw new PreconditionFailedException(
          'No se encontró la solicitud a enviar'
        )
      }

      if (
        solicitudSalienteExistente.estadoSolicitud ===
        SolicitudesExternasSalidaEstado.ACEPTADO
      ) {
        this.logger.info(
          `El documento ${documento.cite?.cite || ''} ya fue aceptado y no puede ser reenviado`
        )
        return {
          estado: SolicitudesExternasSalidaEstado.ACEPTADO,
        }
      }

      let nombreRemitente =
        solicitudSalienteExistente.datos &&
        Array.isArray(solicitudSalienteExistente.datos) &&
        solicitudSalienteExistente.datos.length > 0
          ? solicitudSalienteExistente.datos[
              solicitudSalienteExistente.datos.length - 1
            ].datosEnvio?.remitente
          : ''
      let cargoRemitente =
        solicitudSalienteExistente.datos &&
        Array.isArray(solicitudSalienteExistente.datos) &&
        solicitudSalienteExistente.datos.length > 0
          ? solicitudSalienteExistente.datos[
              solicitudSalienteExistente.datos.length - 1
            ].datosEnvio?.cargo
          : ''
      if (
        solicitudSalienteExistente.estadoSolicitud ===
        SolicitudesExternasSalidaEstado.PENDIENTE
      ) {
        const cargoMae =
          await this.consultaCargoRepositorio.buscarCargoMAEConUsuarioAsignado()

        if (!cargoMae) {
          throw new PreconditionFailedException(
            'No se pudo encontrar a un usuario asociado con el cargo de tipo MAE para enviar el documento externo'
          )
        }

        nombreRemitente = cargoMae.usuarioCargo[0].usuario
          ? UtilService.armarNombreCompleto(
              cargoMae.usuarioCargo[0].usuario.persona
            )
          : ''
        cargoRemitente = cargoMae.nombre
      }

      const nuevaIdTransaccion =
        solicitudSalienteExistente.estadoSolicitud ===
        SolicitudesExternasSalidaEstado.RECHAZADO
          ? uuid()
          : solicitudSalienteExistente.idTransaccion

      const datosEnvio: EnviarSolicitudNidoType = {
        idTransaccion: nuevaIdTransaccion,
        idDestinatario: idEntidadGobBo,
        asunto: documento.resumen.asunto || hojaRuta.asunto,
        fechaHoraEnvio: dayjs().toISOString(),
        hojaRuta: hojaRuta.cite.cite,
        hojaRutaRespuesta: null,
        remitente: nombreRemitente,
        cargo: cargoRemitente,
        documentoPrincipal: {
          asunto: documento.resumen.asunto || hojaRuta.asunto,
          cite: documento.cite.cite,
          hash: documento.archivoGenerado?.hashArchivo || '',
          validezLegal:
            documento.plantillaDoc.datosPlantilla.validezLegal ===
            ParamValidezLegal.CIUDADANIA_DIGITAL
              ? ValidezLegalEnum.CIUDADANIA_DIGITAL
              : ValidezLegalEnum.FIRMA_DIGITAL,
        },
        adjuntos: documento.archivoAdjuntoList?.map((adjunto) => ({
          nombreDocumento: adjunto.nombreOriginal,
          hash: adjunto.hashArchivo || '',
        })),
      }

      const usuarioEnvio =
        await this.usuarioExtendidoService.buscarNombreUsuarioPorId(
          usuarioAuditoria
        )

      const nombreUsuarioEnvio = usuarioEnvio
        ? UtilService.armarNombreCompleto(usuarioEnvio.persona)
        : ''

      let estadoSolicitud = SolicitudesExternasSalidaEstado.ENVIADO

      const datosHistorico = solicitudSalienteExistente.datos
        ? [
            ...solicitudSalienteExistente.datos,
            {
              datosEnvio,
              fecha: dayjs().toISOString(),
              enviadoPor: nombreUsuarioEnvio,
              valorComponenteContacto: datoComponenteListaContactos.items[0],
            },
          ]
        : [
            {
              datosEnvio,
              fecha: dayjs().toISOString(),
              enviadoPor: nombreUsuarioEnvio,
              valorComponenteContacto: datoComponenteListaContactos.items[0],
            },
          ]

      await this.solicitudesSalientesRepositorio.actualizar(
        solicitudSalienteExistente.id,
        {
          idTransaccion: datosEnvio.idTransaccion,
          estadoSolicitud: estadoSolicitud,
          datos: datosHistorico,
        },
        usuarioAuditoria,
        transaction
      )

      const { estado } = await this._enviarPorServicioExterno(
        datosEnvio,
        usuarioAuditoria,
        transaction
      )
      estadoSolicitud = estado

      return {
        estado: estadoSolicitud,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.documentoRepositorio.runTransaction(op)
  }

  private async _enviarPorServicioExterno(
    datosEnvio: EnviarSolicitudNidoType,
    usuarioAuditoria: string,
    transaction: EntityManager
  ): Promise<{
    estado: SolicitudesExternasSalidaEstado
  }> {
    const existeSolicitudSalida =
      await this.solicitudesSalientesRepositorio.buscarPorTransaccion(
        datosEnvio.idTransaccion,
        transaction
      )

    if (!existeSolicitudSalida) {
      throw new PreconditionFailedException('Solicitud de salida no registrada')
    }

    let envioExternoPermitido = false

    // SE TRATA DE UN ENVIO porque se encontraba en estado pendiente
    if (
      existeSolicitudSalida.estadoSolicitud ===
      SolicitudesExternasSalidaEstado.PENDIENTE
    ) {
      envioExternoPermitido = true
    }

    // SE TRATA DE UN REENVÍO porque no hubo respuesta
    if (
      existeSolicitudSalida.estadoSolicitud ===
      SolicitudesExternasSalidaEstado.ENVIADO
    ) {
      envioExternoPermitido = true
    }

    // SE TRATA DE UN REINTENTO porque fué rechazado
    if (
      existeSolicitudSalida.estadoSolicitud ===
      SolicitudesExternasSalidaEstado.RECHAZADO
    ) {
      envioExternoPermitido = true
    }

    if (envioExternoPermitido) {
      const resultadoEnvio =
        await this.nidoLondraServicio.enviarSolicitud(datosEnvio)

      if (
        ![
          CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA,
          CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA_Y_ENTREGADA,
        ].includes(resultadoEnvio.codigoRespuesta)
      ) {
        throw new PreconditionFailedException(
          `SGCE :: ${InfoCodigosRespuestaNido[resultadoEnvio.codigoRespuesta]}`
        )
      }

      if (
        resultadoEnvio.codigoRespuesta ===
        CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA_Y_ENTREGADA
      ) {
        const resultadoValidacion = UtilService.esValidoPorDTO(
          resultadoEnvio,
          RespuestaDocumentoSalidaDto
        )
        if (!resultadoValidacion.success) {
          throw new NidoLondrasException({
            codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
            mensaje: resultadoValidacion.error,
          })
        }

        if (
          !resultadoEnvio.datos?.hojaRuta ||
          !resultadoEnvio.datos?.fechaRecepcion
        ) {
          throw new NidoLondrasException({
            codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
            mensaje: `El código de respuesta es SOLICITUD_ENVIADA_Y_ENTREGADA (${CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA_Y_ENTREGADA}), los campos 'datos.hojaRuta' y 'datos.fechaRecepcion' son requeridos.`,
          })
        }

        const estadoSolicitud = SolicitudesExternasSalidaEstado.ACEPTADO
        await this.guardarRespuestaDocumentoExterno(
          datosEnvio.idTransaccion,
          resultadoEnvio,
          estadoSolicitud,
          usuarioAuditoria,
          transaction
        )
        return {
          estado: estadoSolicitud,
        }
      }
    }

    return {
      estado: existeSolicitudSalida.estadoSolicitud,
    }
  }

  async guardarRespuestaDocumentoExterno(
    idTransaccion: string,
    respuestaNido: DatosRespuestaActualizarEstadoTransaccion | null,
    estado:
      | SolicitudesExternasSalidaEstado.ACEPTADO
      | SolicitudesExternasSalidaEstado.RECHAZADO,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const solicitudSaliente =
        await this.solicitudesSalientesRepositorio.buscarDocumentoPorTransaccion(
          idTransaccion,
          transaction
        )

      if (!solicitudSaliente) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
          mensaje: 'El código de transacción es inválido',
        })
      }

      const nuevaRespuesta: DatosRespuestaSolicitudExternaSalidaJSON[] =
        solicitudSaliente.respuesta || []

      if (respuestaNido) {
        nuevaRespuesta.push({
          respuesta: respuestaNido,
          fecha: dayjs().toISOString(),
          estado,
        })
      }

      await this.solicitudesSalientesRepositorio.actualizar(
        solicitudSaliente.id,
        {
          estadoSolicitud: estado,
          respuesta: nuevaRespuesta,
        },
        usuarioAuditoria,
        transaction
      )

      return solicitudSaliente.idDocumento
    }

    return transaction
      ? await op(transaction)
      : await this.documentoRepositorio.runTransaction(op)
  }

  private async obtenerDocumento(
    idDocumento: string,
    transaction: EntityManager
  ) {
    const documento = await this.documentoRepositorio.buscarDocumentoPorId(
      idDocumento,
      transaction
    )
    if (!documento) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el documento para enviarlo externamente'
      )
    }

    return documento
  }

  private verificarObtenerComponenteListaContactos(documento: {
    estado: string
    plantillaDoc: PlantillaDocumento
    datos: DatoDocumento[]
  }) {
    if (documento.estado !== EstadoDocumento.FIRMADO) {
      throw new PreconditionFailedException(
        'El documento debe estar aprobado/firmado por todos los participantes para poder enviarlo externamente.'
      )
    }

    const componeteListaContactos =
      documento.plantillaDoc.datosPlantilla.componentes.find(
        (c) => c.componente.etiqueta === EtiquetaComponente.listaContactos
      )

    const datosListaContactos = documento.datos.find(
      (d) =>
        d.clave ===
        `${componeteListaContactos?.componente?.etiqueta}_${componeteListaContactos?.posicion}`
    )

    if (!datosListaContactos || !componeteListaContactos) {
      throw new PreconditionFailedException(
        'El documento no tiene el componente necesario para poder enviarlo externamente'
      )
    }

    const valorComponente = datosListaContactos.valor
      .valor as unknown as ValorListaContactoType

    if (valorComponente.items.length > 1) {
      throw new PreconditionFailedException(
        'El documento debe tener al menos un destinatario para poder enviarlo externamente'
      )
    }

    if (valorComponente.items.some((item) => !item.idEntidadGobBo)) {
      throw new PreconditionFailedException(
        'Para enviar el documento externamente, el destinatario debe pertenecer a una entidad publica'
      )
    }

    return valorComponente
  }
}
