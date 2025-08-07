import {
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { Messages } from '../../../../common/constants/response-messages'
import {
  DetalleSeguimientoSolicitud,
  FiltroSeguimientoHojaRutaDto,
  SeguimientoHojaRutaDto,
  SeguimientoSolicitudCiudadanoDto,
} from '../dto'
import {
  DetalleSeguimientoHojaRutaDto,
  TipoCommitDerivacion,
} from '../dto/seguimiento-hoja-ruta.dto'
import { UtilService } from '../../../../common/lib/util.service'
import { TipoDerivacion } from '../../derivaciones/dto/derivar-hoja-ruta.dto'
import { MENSAJE_DOCUMENTO_SIN_CITE } from '../../../../common/constants'
import {
  AccionesSeguimientoHojaRuta,
  MensajesAccionesSeguimientoHR,
} from '../types'
import { EstadoDocumento } from '../../documentos/constant'
import { EstadoDerivacion } from '../../derivaciones/constant'
import { EstadoHojaRuta, OrigenHojaRuta } from '../../hojas-ruta/constant'
import { HojaRutaService } from '../../hojas-ruta/service'
import { DerivacionService } from '../../derivaciones/service'
import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'
import { validarCite } from '../../../../common/constants/validacion-cite'
import dayjs from 'dayjs'
import { VerificaAccesoHojaRutaService } from '../../bandeja-hojas-ruta/service'
import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { UsuarioService } from '../../../../core/usuario/service/usuario.service'
import { EntidadService } from '../../../admin/entidades/service'
import { RespuestaCiudadanoService } from '../../../componentes/respuesta-ciudadano/respuesta-ciudadano.service'

@Injectable()
export class SeguimientoHojaRutaService extends BaseService {
  constructor(
    private entidadServicio: EntidadService,
    private usuarioServicio: UsuarioService,
    private hojaRutaServicio: HojaRutaService,
    private derivacionServicio: DerivacionService,
    private verificaAccesoHojaRutaServicio: VerificaAccesoHojaRutaService,
    private respuestaCiudadanoServicio: RespuestaCiudadanoService
  ) {
    super()
  }

  async seguimientoHojaRutaFuncionario(
    idHojaRuta: string,
    query: FiltroSeguimientoHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ): Promise<DetalleSeguimientoHojaRutaDto> {
    await this.verificaAccesoHojaRutaServicio.verificaAccesoPorIdHojaRuta(
      idHojaRuta,
      { mensajeError: 'No tiene permisos suficientes para ver el seguimiento' },
      usuarioAuditoria,
      participante,
      query.realizarAccionComo
    )

    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(idHojaRuta)
    if (!hojaRuta) {
      throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const derivacionInicial =
      await this.derivacionServicio.obtenerDerivacionInicial(idHojaRuta)

    if (!derivacionInicial) {
      throw new PreconditionFailedException(Messages.DERIVACION_NOT_FOUND)
    }

    const derivaciones =
      await this.derivacionServicio.listarDerivacionesPorHojaRuta(
        derivacionInicial,
        {}
      )

    if (derivaciones.length < 1) {
      throw new PreconditionFailedException(
        'La hoja de ruta no cuenta con derivaciones.'
      )
    }

    const formatoDerivaciones: Record<string, SeguimientoHojaRutaDto> = {}

    const primerDerivacion = derivaciones[0]

    formatoDerivaciones[`${primerDerivacion.id}-A`] = {
      id: primerDerivacion.id,
      git: TipoCommitDerivacion.COMMIT,
      nombre: this.hojaRutaServicio.obtenerNombreParticipanteDerivacion(
        primerDerivacion.tipoParticipante,
        primerDerivacion
      ).nombreUsuarioAtencion,
      titulo: this.hojaRutaServicio.obtenerNombreParticipanteDerivacion(
        primerDerivacion.tipoParticipante,
        primerDerivacion
      ).valorNombreParticipante,
      srcFoto: primerDerivacion?.usuarioAtencion?.persona?.fotoPerfil
        ? UtilService.armarURLSegura(
            String(process.env.URL_BACKEND),
            `storage/foto-perfil`,
            primerDerivacion?.usuarioAtencion.persona.fotoPerfil
          )
        : undefined,
      genero: primerDerivacion?.usuarioAtencion?.persona?.genero || undefined,
      tipoParticipante: primerDerivacion?.tipoParticipante || undefined,
      hojaRuta: {
        id: primerDerivacion.hojaRuta.id,
        cite: primerDerivacion.hojaRuta.cite.cite,
        tipo: primerDerivacion.hojaRuta.cite.copia
          ? TipoDerivacion.COPIA
          : TipoDerivacion.ORIGINAL,
      },
      hojaRutaPadre: null,
      hojaRutaAgrupada: null,
      documentos:
        primerDerivacion.hojaRuta.hojaRutaDocList
          ?.filter((item) => item.idDerivacion === primerDerivacion.id)
          .map((doc) => {
            return {
              id: doc.documento.id,
              cite: doc.documento.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
            }
          }) || [],
      eventos: [
        {
          fecha: UtilService.formatoFecha(primerDerivacion.fechaCreacion),
          accion: AccionesSeguimientoHojaRuta.CREO,
          nombre: null,
          mensaje: MensajesAccionesSeguimientoHR.CREO,
          titulo: null,
        },
      ],
      tieneAgrupaciones: primerDerivacion?.agrupacionHRList?.length > 0,
      proveido: primerDerivacion.proveido,
      idDerivacionPadre: '0',
      fechaAtencion: primerDerivacion.fechaAtencion
        ? UtilService.formatoFecha(primerDerivacion.fechaAtencion)
        : null,
      fechaRecepcion: UtilService.formatoFecha(primerDerivacion.fechaCreacion),
      estado: 'EN_PROCESO',
    }

    const nuncaDerivado = derivaciones.length === 1
    if (nuncaDerivado && hojaRuta.estado === EstadoHojaRuta.CERRADO) {
      formatoDerivaciones[`${primerDerivacion.id}-A`].estado = 'CERRADO'
      formatoDerivaciones[`${primerDerivacion.id}-A`].eventos.push({
        fecha: hojaRuta.fechaCierre
          ? UtilService.formatoFecha(hojaRuta.fechaCierre)
          : '',
        mensaje: `${MensajesAccionesSeguimientoHR.CERRO}`,
        accion: AccionesSeguimientoHojaRuta.CERRO,
        nombre: 'MOTIVO DE CIERRE:',
        titulo: `${hojaRuta.motivoCierre}`,
      })
    }

    // DERIVACIÓN CREATE
    formatoDerivaciones['0'] = {
      documentos: [],
      estado: 'EN_PROCESO',
      eventos: [],
      fechaAtencion: null,
      fechaRecepcion: null,
      hojaRutaAgrupada: null,
      hojaRutaPadre: null,
      idDerivacionPadre: null,
      nombre: '',
      proveido: '',
      tieneAgrupaciones: false,
      titulo: '',
      git: TipoCommitDerivacion.CREATE,
      id: primerDerivacion.id,
      hojaRuta: {
        id: primerDerivacion.hojaRuta.id,
        cite: primerDerivacion.hojaRuta.cite.cite,
        tipo: primerDerivacion.hojaRuta.cite.copia
          ? TipoDerivacion.COPIA
          : TipoDerivacion.ORIGINAL,
      },
    }

    const estadosDocumentoSeguimiento = [
      EstadoDocumento.REVISADO,
      EstadoDocumento.FIRMADO,
      EstadoDocumento.ANULADO,
    ]

    const derivacionesDatos = derivaciones.slice(1)
    for (const derivacion of derivacionesDatos) {
      let derivacionPadre =
        formatoDerivaciones[`${derivacion.rutaPadre?.id}-A` || '0']
      if (derivacionPadre) {
        if (derivacionPadre.git === TipoCommitDerivacion.CREATE) {
          derivacionPadre =
            formatoDerivaciones[derivacionPadre?.idDerivacionPadre || '0']
        }

        const { nombreUsuarioAtencion, valorNombreParticipante } =
          this.hojaRutaServicio.obtenerNombreParticipanteDerivacion(
            derivacion.tipoParticipante,
            derivacion
          )

        if (derivacion.proveido !== '-') {
          derivacionPadre?.eventos.push({
            fecha: derivacion.hojaRuta.cite.copia
              ? UtilService.formatoFecha(derivacion.fechaCreacion)
              : derivacionPadre.fechaAtencion
                ? UtilService.formatoFecha(derivacionPadre.fechaAtencion)
                : '',
            accion:
              derivacion.hojaRuta.id !== derivacionPadre.hojaRuta.id
                ? AccionesSeguimientoHojaRuta.DERIVO_CON_COPIAS
                : AccionesSeguimientoHojaRuta.DERIVO,
            mensaje:
              derivacion.hojaRuta.id !== derivacionPadre.hojaRuta.id
                ? MensajesAccionesSeguimientoHR.DERIVO_CON_COPIAS
                : MensajesAccionesSeguimientoHR.DERIVO,
            nombre: derivacion.usuarioAtencion ? nombreUsuarioAtencion : '',
            titulo: valorNombreParticipante,
          })
        }
      }

      const { valorNombreParticipante, nombreUsuarioAtencion } =
        this.hojaRutaServicio.obtenerNombreParticipanteDerivacion(
          derivacion.tipoParticipante,
          derivacion
        )

      const derivacionAntecesora =
        formatoDerivaciones[`${derivacion.rutaPadre?.id}-A` || '0']

      formatoDerivaciones[`${derivacion.id}-A`] = {
        id: derivacion.id,
        git:
          derivacion.idHojaRuta !== derivacionAntecesora?.hojaRuta?.id
            ? TipoCommitDerivacion.CREATE
            : TipoCommitDerivacion.COMMIT,
        nombre: nombreUsuarioAtencion,
        titulo: valorNombreParticipante,
        srcFoto: derivacion?.usuarioAtencion?.persona?.fotoPerfil
          ? UtilService.armarURLSegura(
              String(process.env.URL_BACKEND),
              `storage/foto-perfil`,
              derivacion?.usuarioAtencion.persona.fotoPerfil
            )
          : undefined,
        genero: derivacion?.usuarioAtencion?.persona?.genero || undefined,
        tipoParticipante: derivacion?.tipoParticipante || undefined,
        hojaRuta: {
          id: derivacion.hojaRuta.id,
          cite: derivacion.hojaRuta.cite.cite,
          tipo: derivacion.hojaRuta.cite.copia
            ? TipoDerivacion.COPIA
            : TipoDerivacion.ORIGINAL,
        },
        hojaRutaPadre: {
          id: derivacion.rutaPadre?.hojaRuta.id || '0',
          cite: derivacion.rutaPadre?.hojaRuta.cite?.cite || '0',
        },
        hojaRutaAgrupada: null,
        idDerivacionPadre: `${derivacion.rutaPadre?.id}-A` || null,
        proveido: derivacion.proveido,
        eventos: [],
        tieneAgrupaciones: derivacion?.agrupacionHRList?.length > 0,
        documentos:
          derivacion.hojaRuta.hojaRutaDocList
            ?.filter(
              (item) =>
                item.idDerivacion === derivacion.id &&
                estadosDocumentoSeguimiento.includes(
                  item.documento?.estado as EstadoDocumento
                )
            )
            .map((doc) => {
              return {
                id: doc.documento?.id,
                cite: doc.documento?.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
              }
            }) || [],
        fechaAtencion: derivacion.fechaAtencion
          ? UtilService.formatoFecha(derivacion.fechaAtencion)
          : null,
        fechaRecepcion: UtilService.formatoFecha(derivacion.fechaCreacion),
        estado: 'EN_PROCESO',
      }

      // BUSCAMOS LA ULTIMA DERIVACIÓN DE LA HOJA DE RUTA
      const ultimaDerivacion = derivacionesDatos
        .filter((d) => d.idHojaRuta === derivacion.idHojaRuta)
        .pop()

      if (
        ultimaDerivacion?.id === derivacion.id &&
        ultimaDerivacion?.estado === EstadoDerivacion.PENDIENTE &&
        derivacion.hojaRuta.estado === EstadoHojaRuta.EN_PROCESO
      ) {
        formatoDerivaciones[`${derivacion.id}-A`].eventos.unshift({
          fecha: UtilService.formatoFecha(derivacion.fechaCreacion),
          mensaje: MensajesAccionesSeguimientoHR.RECEPCIONO,
          accion: AccionesSeguimientoHojaRuta.RECEPCIONO,
          nombre: null,
          titulo: null,
        })
      }

      if (
        ultimaDerivacion?.id === derivacion.id &&
        ultimaDerivacion?.estado === EstadoDerivacion.COMPLETADO &&
        derivacion.hojaRuta.estado === EstadoHojaRuta.CERRADO
      ) {
        // buscamos si la hoja de ruta se agrupo
        const agrupacion = await this.hojaRutaServicio.buscarHojaRutaAgrupada(
          ultimaDerivacion.idHojaRuta
        )
        if (agrupacion) {
          const hojaRutaALaQueSeAgrupo = derivacionesDatos.find(
            (item) => item.idHojaRuta === agrupacion.idHojaRuta
          )

          // VERIFICAMOS QUE ID ES MAYOR PARA ASIGNAR EL MERGE AL ULTIMO ITEM
          const idDerivacionMerge =
            Number(ultimaDerivacion.id) < Number(agrupacion.idDerivacion)
              ? agrupacion.idDerivacion
              : ultimaDerivacion.id

          if (hojaRutaALaQueSeAgrupo) {
            formatoDerivaciones[
              `${Number(Number(idDerivacionMerge) + 0.5)}-C`
            ] = {
              ...formatoDerivaciones[`${agrupacion.idDerivacion}-A`],
              git: TipoCommitDerivacion.MERGE,
              idDerivacionPadre: `${agrupacion.idDerivacion}-A`,
              hojaRutaAgrupada: {
                cite: agrupacion.hojaRutaFinalizada.cite.cite,
                id: agrupacion.idHojaRutaFinalizada,
              },
              hojaRuta: {
                cite: agrupacion.hojaRuta.cite.cite,
                id: agrupacion.hojaRuta.id,
                tipo: agrupacion.hojaRuta.cite.copia
                  ? TipoDerivacion.COPIA
                  : TipoDerivacion.ORIGINAL,
              },
              estado: 'UNIÓ',
            }
          } else {
            formatoDerivaciones[`${derivacion.id}-A`].eventos.push({
              fecha: UtilService.formatoFecha(agrupacion.fechaCreacion),
              mensaje: `${MensajesAccionesSeguimientoHR.SE_AGRUPO}:`,
              accion: AccionesSeguimientoHojaRuta.SE_AGRUPO,
              nombre: `${agrupacion.hojaRuta.cite.cite}`,
              titulo: '',
            })
          }
        }

        formatoDerivaciones[`${derivacion.id}-A`].estado = 'CERRADO'
        formatoDerivaciones[`${derivacion.id}-A`].eventos.push({
          fecha: derivacion.hojaRuta.fechaCierre
            ? UtilService.formatoFecha(derivacion.hojaRuta.fechaCierre)
            : '',
          mensaje: `${MensajesAccionesSeguimientoHR.CERRO}`,
          accion: AccionesSeguimientoHojaRuta.CERRO,
          nombre: 'MOTIVO DE CIERRE:',
          titulo: `${derivacion.hojaRuta.motivoCierre}`,
        })
      }

      if (derivacion.agrupacionHRList.length > 0) {
        for (const agrupacion of derivacion.agrupacionHRList) {
          formatoDerivaciones[`${derivacion.id}-A`].eventos.push({
            fecha: UtilService.formatoFecha(agrupacion.fechaCreacion),
            mensaje: `${MensajesAccionesSeguimientoHR.AGRUPO}:`,
            accion: AccionesSeguimientoHojaRuta.AGRUPO,
            nombre: `${agrupacion.hojaRutaFinalizada.cite?.cite}`,
            titulo: '',
          })
        }
      }
    }

    const seguimientoOrdenado = Object.keys(formatoDerivaciones)
      .sort((a, b) => {
        const aSplit = a.split('-')
        const bSplit = b.split('-')
        if (aSplit[0] === bSplit[0]) {
          return aSplit[1].localeCompare(bSplit[1])
        }
        return Number(aSplit[0]) - Number(bSplit[0])
      })
      .map((key) => {
        return {
          ...formatoDerivaciones[key],
          eventos: formatoDerivaciones[key].eventos?.sort((a, b) => {
            return new Date(a.fecha).getTime() - new Date(b.fecha).getTime()
          }),
        }
      })

    const seguimiento: DetalleSeguimientoHojaRutaDto = {
      hojaRuta: {
        id: hojaRuta.id,
        cite: hojaRuta.cite.cite,
        asunto: hojaRuta.asunto,
        estado: hojaRuta.estado as EstadoHojaRuta,
        citeHojaRutaPadre: primerDerivacion.hojaRuta?.hojaRutaPadre?.cite?.cite,
      },
      seguimiento: seguimientoOrdenado,
    }

    return seguimiento
  }

  async seguimientoHojaRutaPublico(
    citeHojaRuta: string
  ): Promise<DetalleSeguimientoSolicitud> {
    return await this._seguimientoParaCiudadano(citeHojaRuta, false)
  }

  async seguimientoHojaRutaCiudadano(
    idHojaRuta: string,
    query: TipoParticipanteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ): Promise<DetalleSeguimientoSolicitud> {
    await this.verificaAccesoHojaRutaServicio.verificaAccesoPorIdHojaRuta(
      idHojaRuta,
      { mensajeError: 'No tiene permisos suficientes para ver el seguimiento' },
      usuarioAuditoria,
      participante,
      query.realizarAccionComo
    )

    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para obtener el seguimiento',
      participante,
      query.realizarAccionComo
    )
    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(idHojaRuta)

    if (
      !hojaRuta ||
      (hojaRuta.datosOrigen.tipoParticipante ===
        ParamTipoParticipanteHR.USUARIO &&
        hojaRuta.idUsuarioOrigen !== usuarioAuditoria) ||
      (hojaRuta.datosOrigen.tipoParticipante ===
        ParamTipoParticipanteHR.ENTIDAD &&
        hojaRuta.datosOrigen.idTipoParticipante === idTipoParticipante)
    ) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }
    return await this._seguimientoParaCiudadano(hojaRuta.cite.cite, true)
  }

  private async _seguimientoParaCiudadano(
    citeHojaRuta: string,
    usuarioAutenticado?: boolean
  ) {
    if (!citeHojaRuta) {
      throw new PreconditionFailedException(`Código no debe estar vació.`)
    }

    const validacionCite = validarCite(citeHojaRuta)
    if (validacionCite !== true) {
      throw new PreconditionFailedException(validacionCite)
    }

    const hojaRuta =
      await this.hojaRutaServicio.buscarHojaRutaPorCite(citeHojaRuta)
    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }
    if (hojaRuta.origen === OrigenHojaRuta.INTERNO) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }
    const derivaciones =
      await this.derivacionServicio.listarDerivacionesPorIdHojaRuta(
        hojaRuta.id,
        { tiposParticipantes: [ParamTipoParticipanteHR.VENTANILLA] }
      )

    if (derivaciones.length <= 1) {
      throw new PreconditionFailedException(
        'La hoja de ruta aún no cuenta con derivaciones.'
      )
    }

    const entidad = await this.entidadServicio.buscarEntidadConfigurada()
    if (!entidad) {
      throw new NotFoundException(Messages.ENTIDAD_NOT_FOUND)
    }

    const valorDerivaciones: SeguimientoSolicitudCiudadanoDto[] = []

    // INI - RESPUESTAS
    // respuestas que se realizaron al ciudadano
    const respuestas =
      await this.respuestaCiudadanoServicio.obtenerRespuestaSolicitud(
        hojaRuta.id
      )

    if (respuestas && respuestas.length > 0) {
      for (const respuesta of respuestas) {
        valorDerivaciones.push({
          estado: EstadoDerivacion.COMPLETADO,
          derivadoA: {
            fecha: respuesta.fechaRespuesta,
            nombre: '',
            titulo: '',
            accion: 'Generó el documento de respuesta',
            docRespuesta: usuarioAutenticado
              ? {
                  url: respuesta.url,
                  nombreUUID: respuesta.nombre,
                  nombre: respuesta.nombre,
                  tamanioBytes: respuesta.tamanioBytes,
                }
              : undefined,
          },
          derivadoPor: {
            fecha: dayjs().format('YYYY-MM-DD HH:mm:ss'),
            nombre: entidad.sigla || '',
            titulo: 'Atención al cliente',
          },
        })
      }
    }
    // FIN - RESPUESTAS

    if (derivaciones && derivaciones.length > 0) {
      for (let i = 0; i < derivaciones.length; i++) {
        const derivacion = derivaciones[i]
        if (i < derivaciones.length - 1) {
          valorDerivaciones.push({
            estado: derivacion.estado as EstadoDerivacion,
            derivadoA: {
              fecha: derivacion.fechaAtencion
                ? dayjs(derivacion.fechaAtencion).format('YYYY-MM-DD HH:mm:ss')
                : dayjs(derivacion.fechaCreacion).format('YYYY-MM-DD HH:mm:ss'),
              nombre: '',
              titulo: '',
              accion:
                derivacion.estado === EstadoDerivacion.COMPLETADO
                  ? 'Atendió la solicitud'
                  : derivacion.estado === EstadoDerivacion.PENDIENTE
                    ? 'En espera de atención'
                    : '',
            },
            derivadoPor: {
              fecha: dayjs(derivacion.fechaCreacion).format(
                'YYYY-MM-DD HH:mm:ss'
              ),
              nombre: this.obtenerTituloParaDerivacionPublico(derivacion) || '',
              titulo: entidad.sigla || '',
            },
          })
        }
        if (i === derivaciones.length - 1) {
          const derivacionInicial = derivaciones[i]

          let nombre: string | undefined = undefined
          let genero: string | undefined = undefined
          let titulo: string | undefined = undefined
          if (
            derivacionInicial.tipoParticipante ===
            ParamTipoParticipanteHR.USUARIO
          ) {
            const usuario = await this.usuarioServicio.buscarUsuarioPorId(
              derivacionInicial.idTipoParticipante
            )
            if (usuario) {
              nombre = usuarioAutenticado
                ? UtilService.armarNombreCompleto(usuario.persona)
                : 'CIUDADANO'
              genero = usuario.persona?.genero || undefined
            }
            titulo = ''
          }

          if (
            derivacionInicial.tipoParticipante ===
            ParamTipoParticipanteHR.ENTIDAD
          ) {
            const usuario = await this.usuarioServicio.buscarUsuarioPorId(
              derivacionInicial.idTipoParticipante
            )
            if (usuario) {
              nombre = usuarioAutenticado
                ? UtilService.armarNombreCompleto(usuario.persona)
                : 'ENTIDAD PÚBLICA'
              genero = usuario.persona?.genero || undefined
            }
            const entidad = await this.entidadServicio.buscarEntidadPorId(
              derivacionInicial.idTipoParticipante
            )
            titulo = entidad
              ? entidad.nombre
              : derivacionInicial.tipoParticipante
          }

          valorDerivaciones.push({
            estado: derivacionInicial.estado as EstadoDerivacion,
            derivadoA: {
              fecha: dayjs(derivacionInicial.fechaAtencion).format(
                'YYYY-MM-DD HH:mm:ss'
              ),
              nombre: entidad.sigla || '',
              titulo: entidad.nombre || '',
              accion: 'Envió la solicitud a:',
            },
            derivadoPor: {
              titulo: titulo,
              nombre: nombre || '',
              genero: genero,
              fecha: dayjs(derivacionInicial.fechaCreacion).format(
                'YYYY-MM-DD HH:mm:ss'
              ),
            },
          })
        }
      }
    }

    const seguimientoSolicitud: DetalleSeguimientoSolicitud = {
      hojaRuta: {
        id: hojaRuta.id,
        asunto: hojaRuta.asunto,
        cite: hojaRuta.cite?.cite || '',
        estado: hojaRuta.estado as EstadoHojaRuta,
      },
      seguimiento: valorDerivaciones,
    }

    return seguimientoSolicitud
  }

  private obtenerTituloParaDerivacionPublico(derivacion: any) {
    if (derivacion.tipoVentanilla) {
      return derivacion.tipoVentanilla.nombre
    }
    if (derivacion.tipoUsuario) {
      return derivacion.tipoUsuario.nombre
    }
    if (derivacion.tipoEntidad) {
      return derivacion.tipoEntidad.nombre
    }
    if (derivacion.tipoCargo) {
      return derivacion.tipoCargo.organismo.nombre
    }
    return ''
  }
}
