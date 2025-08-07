import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { EntityManager } from 'typeorm'
import {
  ParamBandeja,
  ParamSolicitante,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  EstadoParticipanteHojaRuta,
  OrigenHojaRuta,
} from '../../hojas-ruta/constant'
import { UtilService } from '../../../../common/lib/util.service'
import { OrigenCite } from '../../gestor-cites/constant'
import {
  EstadoDocumento,
  TipoCreacionDocumento,
} from '../../documentos/constant'
import { TareasCompletadasEnum } from '../../hojas-ruta/types'
import { Messages } from '../../../../common/constants/response-messages'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { EtiquetaComponente } from '../../../componentes'
import {
  ComponentesDocumentoService,
  DocumentoService,
} from '../../documentos/service'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../hojas-ruta/service'
import { FlujoDocumentoService } from './flujo-documento.service'
import { DerivacionService } from '../../derivaciones/service'
import { ConsultaUsuarioInternoService } from '../../../admin/usuarios-internos/service'
import { GestorCiteService } from '../../gestor-cites/service'
import {
  AsociarDocumentoHojaRutaExistenteDto,
  AsociarDocumentoNuevaHojaRutaDto,
} from '../dto'
import { DatosPlantillaDocumentoDto } from '../../documentos/dto'
import dayjs from 'dayjs'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'

@Injectable()
export class FlujoAsociacionDocumentoService extends BaseService {
  constructor(
    private documentoServicio: DocumentoService,
    private componentesDocumentoServicio: ComponentesDocumentoService,
    private hojaRutaServicio: HojaRutaService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService,
    private flujoDocumentoServicio: FlujoDocumentoService,
    private componentesDocumentoService: ComponentesDocumentoService,
    private derivacionServicio: DerivacionService,
    private consultaUsuarioInterno: ConsultaUsuarioInternoService,
    private gestorCiteServicio: GestorCiteService
  ) {
    super()
  }

  /**
   * Método que se encarga de asociar un documento a una nueva hoja de ruta (la hoja de ruta no existe).
   * @param idDocumento Identificador del documento.
   * @param datos Datos de la nueva hoja de ruta.
   * @param participante Participante que solicita la asociación del documento.
   * @param usuarioAuditoria Usuario que realiza la acción.
   * @param transaction
   */
  async asociarDocumentoANuevaHojaRuta(
    idDocumento: string,
    datos: AsociarDocumentoNuevaHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para asociar el documento a una nueva hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    if (!participanteSeleccionado.organismo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el organismo del usuario.'
      )
    }

    const op = async (transaction: EntityManager) => {
      const { documento, usuario } =
        await this.verificarAsociacionDocumentoCuandoFueRechazado(
          idDocumento,
          participanteSeleccionado.idTipo,
          usuarioAuditoria,
          transaction
        )

      this.verificarComponentesDocumento(
        documento.plantillaDoc.datosPlantilla,
        OrigenHojaRuta.INTERNO
      )

      // GENERAR NUEVA HOJA DE RUTA CON CITE
      const datosParticipante = {
        idTipoParticipante: participanteSeleccionado.idTipo,
        idUsuario: usuarioAuditoria,
        titulo: participanteSeleccionado.nombreTipo,
        tipoParticipante: participanteSeleccionado.tipo,
        participanteInterino: participanteSeleccionado.esInterino,
      }
      const nuevaHojaRuta = await this.hojaRutaServicio.crearHojaRuta(
        {
          asunto: datos.asunto,
          idDocumento: idDocumento,
          solicitante: ParamSolicitante.USUARIO_INTERNO,
          idOrganismo: participanteSeleccionado.organismo,
          origenHojaRuta: OrigenHojaRuta.INTERNO,
          idHojaRutaPadre: null,
          estaConParticipante: {
            idTipo: participanteSeleccionado.idTipo,
            idUsuario:
              participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO
                ? usuarioAuditoria
                : null,
            cargoInterino: participanteSeleccionado.esInterino,
            nombrePersona: UtilService.armarNombreCompleto(
              usuario.datosPersonales
            ),
            tipo: participanteSeleccionado.tipo,
            titulo: participanteSeleccionado.nombreTipo,
            fechaAsignacion: dayjs().toDate(),
            proveido: '-',
          },
          datosSolicitante: {
            ...datosParticipante,
            genero: usuario.datosPersonales.genero,
            fotoPerfil: usuario.datosPersonales.fotoPerfil,
            nombrePersona: UtilService.armarNombreCompleto(
              usuario.datosPersonales
            ),
            solicitante: ParamSolicitante.USUARIO_INTERNO,
          },
          datosOrigen: {
            ...datosParticipante,
            origen: OrigenHojaRuta.INTERNO,
            nombre: UtilService.armarNombreCompleto(usuario.datosPersonales),
          },
          idVentanillaOrigen: null,
        },
        {
          tipo: participanteSeleccionado.tipo,
          idTipo: participanteSeleccionado.idTipo,
          idUsuario: usuarioAuditoria,
          esInterino: participanteSeleccionado.esInterino,
        },
        undefined,
        usuarioAuditoria,
        transaction
      )

      const { nuevoCite: citeHojaRuta, idCite } =
        await this.gestorCiteServicio.generarCiteHojaRuta(
          nuevaHojaRuta.id,
          {
            idRegional: participanteSeleccionado.regional,
            origen: OrigenCite.INTERNO,
            copia: false,
          },
          usuarioAuditoria,
          transaction
        )

      // ACTUALIZAMOS LA HOJA DE RUTA
      await this.hojaRutaServicio.actualizarHojaRuta(
        nuevaHojaRuta.id,
        {
          idCite: idCite.id,
          estado: EstadoHojaRuta.CREADO,
        },
        usuarioAuditoria,
        transaction
      )

      // ACTUALIZAMOS EL CITE DEL DOCUMENTO
      await this.componentesDocumentoService.actualizarCompCiteDocumento(
        {
          id: documento.id,
          plantilla: documento.plantillaDoc.datosPlantilla,
          idOrganismo: participanteSeleccionado.organismo,
          resumen: documento.resumen,
          estado: EstadoDocumento.REVISADO,
          idRegional: participanteSeleccionado.regional,
        },
        citeHojaRuta,
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.PENDIENTE
          ? TipoCreacionDocumento.ASOCIACION
          : TipoCreacionDocumento.CREAR,
        {
          idUsuarioPropietario: documento.idUsuarioPropietario,
          idTipo: participanteSeleccionado.idTipo,
          tipoParticipate: participanteSeleccionado.tipo,
          nombreTipo: participanteSeleccionado.nombreTipo,
        },
        usuarioAuditoria,
        transaction
      )

      const derivacionInicial =
        await this.derivacionServicio.crearDerivacionInicial(
          {
            proveido: '-',
            tiempoEstimadoAtencion: null,
            idHojaRuta: nuevaHojaRuta.id,
            idDocumentoPrincipal: documento.id,
            tipoParticipante: participanteSeleccionado.tipo,
            idTipoParticipante: participanteSeleccionado.idTipo,
            participanteInterino: participanteSeleccionado.esInterino,
          },
          usuarioAuditoria,
          transaction
        )

      // ACTUALIZAMOS LA TABLA HOJA RUTA_DOCUMENTOS
      await this.hojaRutaServicio.actualizarAsociacionHojaRutaDocumento(
        {
          idDocumento,
          idHojaRuta: nuevaHojaRuta.id,
          idDerivacion: derivacionInicial.id,
          estado: EstadoHojaRutaDocumento.ACTIVO,
        },
        usuarioAuditoria,
        transaction
      )

      // ACTUALIZAMOS LA BANDEJA DE LOS PARTICIPANTES
      const participanteDocumento = documento.participantes
      for (const participante of participanteDocumento) {
        if (
          participante.tipoParticipacion ===
            ParamTipoParticipacionDoc.PARA_ASOCIACION ||
          participante.tipoParticipacion ===
            ParamTipoParticipacionDoc.PROPIETARIO
        )
          continue

        const participanteHR =
          await this.participanteHojaRutaServicio.buscarParticipanteHojaRutaSimple(
            documento.hojaRutaDoc.idHojaRuta,
            {
              idTipo: participante.idCargo || '0',
              tipo: ParamTipoParticipanteHR.CARGO,
              idUsuario: participante.idUsuario,
            },
            transaction
          )

        if (participanteHR) {
          const tareasActuales =
            participanteHR.tareasHojaRuta?.pendientes.filter(
              (tarea) => tarea.idDocumento !== idDocumento
            )

          const documentoQueParticipe =
            participanteHR.documentosEnLosQueParticipe?.filter(
              (doc) => doc !== idDocumento
            )

          if (
            participanteHR.idUsuario === usuarioAuditoria &&
            participanteHR.idTipoParticipante ===
              participanteSeleccionado.idTipo
          ) {
            const { inactivarParticipante, participeEnHR } =
              this.participanteHojaRutaServicio.verificarSiParticipeEnHojaDeRuta(
                documentoQueParticipe || [],
                participanteHR
              )

            await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
              participanteHR.id,
              {
                tareasHojaRuta: inactivarParticipante
                  ? null
                  : {
                      pendientes: tareasActuales || [],
                      ultimaTareaCompletada:
                        participanteHR.tareasHojaRuta?.ultimaTareaCompletada ||
                        null,
                      documentosEnRevision: [],
                    },
                estado: inactivarParticipante
                  ? EstadoParticipanteHojaRuta.INACTIVO
                  : participanteHR.estado,
                bandeja:
                  tareasActuales && tareasActuales.length > 0
                    ? ParamBandeja.HOJAS_RUTA_PENDIENTES
                    : ParamBandeja.HOJAS_RUTA_ATENDIDAS,
                documentosEnLosQueParticipe: documentoQueParticipe,
                participeEnHojaRuta: participeEnHR,
              },
              usuarioAuditoria,
              transaction
            )
            // SE CONTINUA DEBIDO A QUE EL PARTICIPANTE PROPIETARIO YA TIENE SU NUEVA PARTICIPACIÓN CREADA
            continue
          }

          if (
            !participanteHR.participeEnHojaRuta &&
            (!documentoQueParticipe || documentoQueParticipe?.length <= 0)
          ) {
            // SI NO PARTICIPO EN OTROS DOCUMENTOS, ACTUALIZAMOS EL REGISTRO DE LA HOJA DE RUTA ANTERIOR MODIFICANDO A LA HOJA DE RUTA ACTUAL
            await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
              participanteHR.id,
              {
                idHojaRuta: nuevaHojaRuta.id,
                tareasHojaRuta: {
                  pendientes: tareasActuales || [],
                  ultimaTareaCompletada:
                    participanteHR.tareasHojaRuta?.ultimaTareaCompletada ||
                    null,
                  documentosEnRevision: [],
                },
                documentosEnLosQueParticipe: [
                  ...(participanteHR.documentosEnLosQueParticipe
                    ? Array.from(
                        new Set([
                          ...participanteHR.documentosEnLosQueParticipe,
                          documento.id,
                        ])
                      )
                    : [documento.id]),
                ],
                participeEnHojaRuta: true,
                estado: EstadoParticipanteHojaRuta.ACTIVO,
              },
              usuarioAuditoria,
              transaction
            )
          } else {
            // CREAMOS EL REGISTRO CON LA NUEVA HOJA DE RUTA
            await this.participanteHojaRutaServicio.crearParticipanteHojaRuta(
              {
                tareasHR: {
                  pendientes: [],
                  ultimaTareaCompletada:
                    TareasCompletadasEnum.DOCUMENTO_REVISADO,
                  documentosEnRevision: [],
                },
                idHojaRuta: nuevaHojaRuta.id,
                idTipoParticipante: participante.idCargo || '0',
                tipoParticipante: ParamTipoParticipanteHR.CARGO,
                participanteInterino: participante.participanteInterino,
                idUsuario: participante.idUsuario,
                participeEnHojaRuta: true,
                estaConmigo: false,
                bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
                documentosEnLosQueParticipe: [documento.id],
                derivacionAutomaticaConfigurada: false,
              },
              usuarioAuditoria,
              transaction
            )

            // ELIMINAMOS EL DOCUMENTO EN EL QUE PARTICIPO EN LA HOJA DE RUTA ANTERIOR
            await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
              participanteHR.id,
              {
                documentosEnLosQueParticipe: documentoQueParticipe,
              },
              usuarioAuditoria,
              transaction
            )
          }
        } else {
          // CREAMOS EL REGISTRO CON LA NUEVA HOJA DE RUTA
          await this.participanteHojaRutaServicio.crearParticipanteHojaRuta(
            {
              tareasHR: {
                pendientes: [],
                ultimaTareaCompletada: TareasCompletadasEnum.DOCUMENTO_REVISADO,
                documentosEnRevision: [],
              },
              idHojaRuta: nuevaHojaRuta.id,
              idTipoParticipante: participante.idCargo || '0',
              tipoParticipante: ParamTipoParticipanteHR.CARGO,
              participanteInterino: participante.participanteInterino,
              idUsuario: participante.idUsuario,
              participeEnHojaRuta: true,
              estaConmigo: false,
              bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
              documentosEnLosQueParticipe: [documento.id],
              derivacionAutomaticaConfigurada: false,
            },
            usuarioAuditoria,
            transaction
          )
        }
      }
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }

  /**
   * Método que se encarga de solicitar la asociación del documento a otra hoja de ruta existente.
   * @param idDocumento Identificador del documento.
   * @param datos Datos de la nueva hoja de ruta.
   * @param participante Participante que solicita la asociación del documento.
   * @param usuarioAuditoria Usuario que realiza la acción.
   * @param transaction
   */
  async solicitarAsociacionDocumentoAOtraHojaRuta(
    idDocumento: string,
    datos: AsociarDocumentoHojaRutaExistenteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para solicitar la asociación del documento a otra hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const { documento } =
        await this.verificarAsociacionDocumentoCuandoFueRechazado(
          idDocumento,
          idTipoParticipante,
          usuarioAuditoria,
          transaction
        )

      const idHojaRutaAntigua = documento.hojaRutaDoc.idHojaRuta

      if (datos.idHojaRuta === idHojaRutaAntigua) {
        throw new PreconditionFailedException(
          'No se puede solicitar la asociación del documento a la hoja de ruta debido a que es la misma hoja de ruta que se solicito anteriormente.'
        )
      }

      const nuevaHojaRutaParaAsociar =
        await this.hojaRutaServicio.buscarHojaRutaPorId(
          datos.idHojaRuta,
          transaction
        )

      if (!nuevaHojaRutaParaAsociar) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      if (
        nuevaHojaRutaParaAsociar.estado !== EstadoHojaRuta.CREADO &&
        nuevaHojaRutaParaAsociar.estado !== EstadoHojaRuta.EN_PROCESO
      ) {
        throw new PreconditionFailedException(
          'No se puede solicitar la asociación del documento a la hoja de ruta debido a que se encuentra en un estado no permitido.'
        )
      }

      // VERIFICAMOS QUE EL USUARIO AL QUE SE SOLICITARA LA ASOCIACIÓN TENGA UN CARGO ACTIVO
      const participanteConHojaRuta =
        await this.participanteHojaRutaServicio.buscarParticipanteQueTieneHojaRuta(
          nuevaHojaRutaParaAsociar.id,
          transaction
        )

      if (
        !participanteConHojaRuta ||
        participanteConHojaRuta.tipoParticipante !==
          ParamTipoParticipanteHR.CARGO ||
        !participanteConHojaRuta.idUsuario
      ) {
        throw new PreconditionFailedException(
          'No se puede solicitar la asociación del documento a la hoja de ruta debido a que no se encontró un usuario con cargo en la hoja de ruta.'
        )
      }

      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        participanteConHojaRuta.idUsuario,
        participanteConHojaRuta.idTipoParticipante,
        'solicitar la asociación del documento, la hoja de ruta a la que se quiere asociar debe estar con un usuario con cargo "ACTIVO"',
        transaction
      )

      this.verificarComponentesDocumento(
        documento.plantillaDoc.datosPlantilla,
        nuevaHojaRutaParaAsociar.origen
      )

      await this.hojaRutaServicio.actualizarAsociacionHojaRutaDocumento(
        {
          idDocumento,
          idHojaRuta: nuevaHojaRutaParaAsociar.id,
          idDerivacion: null,
          estado: EstadoHojaRutaDocumento.PENDIENTE,
        },
        usuarioAuditoria,
        transaction
      )

      // ACTUALIZAMOS LOS DATOS DEL DOCUMENTO EN EL COMP CITE
      const compCite = documento.plantillaDoc.datosPlantilla.componentes.find(
        (item) => item.componente.etiqueta === EtiquetaComponente.cite
      )

      const valorCompCite = documento.datos.find(
        (dato) =>
          dato.clave ===
          `${compCite?.componente.etiqueta}_${compCite?.posicion}`
      )

      if (valorCompCite) {
        await this.componentesDocumentoServicio.actualizarValorComponente(
          valorCompCite.id,
          {
            valor: {
              ...valorCompCite.valor,
              hojaRuta: nuevaHojaRutaParaAsociar.cite?.cite,
            },
            tipo: 'object',
          },
          usuarioAuditoria,
          transaction
        )
      }

      // ACTUALIZAMOS LA BANDEJA DE LOS PARTICIPANTES
      const participanteDocumento = documento.participantes
      for (const participante of participanteDocumento) {
        if (
          participante.tipoParticipacion ===
            ParamTipoParticipacionDoc.PARA_ASOCIACION ||
          participante.tipoParticipacion ===
            ParamTipoParticipacionDoc.PROPIETARIO
        )
          continue

        const participanteHR =
          await this.participanteHojaRutaServicio.buscarParticipanteHojaRutaSimple(
            idHojaRutaAntigua,
            {
              idTipo: participante.idCargo || '0',
              tipo: ParamTipoParticipanteHR.CARGO,
              idUsuario: participante.idUsuario,
            },
            transaction
          )

        if (participanteHR) {
          const documentosQueParticipe =
            participanteHR.documentosEnLosQueParticipe?.filter(
              (doc) => doc !== idDocumento
            )

          const { inactivarParticipante } =
            this.participanteHojaRutaServicio.verificarSiParticipeEnHojaDeRuta(
              documentosQueParticipe || [],
              participanteHR
            )

          const tareasActuales =
            participanteHR.tareasHojaRuta?.pendientes.filter(
              (tarea) => tarea.idDocumento !== idDocumento
            )

          await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
            participanteHR.id,
            {
              tareasHojaRuta: inactivarParticipante
                ? null
                : {
                    pendientes: tareasActuales || [],
                    ultimaTareaCompletada:
                      participanteHR.tareasHojaRuta?.ultimaTareaCompletada ||
                      null,
                    documentosEnRevision:
                      participanteHR.tareasHojaRuta?.documentosEnRevision.filter(
                        (item) => item !== idDocumento
                      ) || [],
                  },
              estado: inactivarParticipante
                ? EstadoParticipanteHojaRuta.INACTIVO
                : participanteHR.estado,
              bandeja:
                tareasActuales && tareasActuales.length > 0
                  ? ParamBandeja.HOJAS_RUTA_PENDIENTES
                  : ParamBandeja.HOJAS_RUTA_ATENDIDAS,
              documentosEnLosQueParticipe: documentosQueParticipe,
            },
            usuarioAuditoria,
            transaction
          )

          const participanteExisteEnNuevaHojaRuta =
            await this.participanteHojaRutaServicio.buscarParticipanteHojaRuta(
              nuevaHojaRutaParaAsociar.id,
              {
                idTipo: participante.idCargo || '0',
                tipo: ParamTipoParticipanteHR.CARGO,
                idUsuario: participante.idUsuario,
              },
              transaction
            )

          const participanteHRAuditoria =
            usuarioAuditoria === participanteHR.idUsuario &&
            idTipoParticipante === participanteHR.idTipoParticipante

          if (!participanteExisteEnNuevaHojaRuta) {
            await this.participanteHojaRutaServicio.crearParticipanteHojaRuta(
              {
                tareasHR: {
                  pendientes: [],
                  ultimaTareaCompletada:
                    TareasCompletadasEnum.DOCUMENTO_REVISADO,
                  documentosEnRevision: participanteHRAuditoria
                    ? [idDocumento]
                    : [],
                },
                idHojaRuta: nuevaHojaRutaParaAsociar.id,
                idTipoParticipante: participante.idCargo || '0',
                tipoParticipante: ParamTipoParticipanteHR.CARGO,
                participanteInterino: participante.participanteInterino,
                idUsuario: participante.idUsuario,
                participeEnHojaRuta: false,
                estaConmigo: false,
                bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
                documentosEnLosQueParticipe: [documento.id],
                derivacionAutomaticaConfigurada: false,
              },
              usuarioAuditoria,
              transaction
            )
          } else {
            await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
              participanteExisteEnNuevaHojaRuta.id,
              {
                documentosEnLosQueParticipe: [
                  ...(participanteExisteEnNuevaHojaRuta.documentosEnLosQueParticipe
                    ? Array.from(
                        new Set([
                          ...participanteExisteEnNuevaHojaRuta.documentosEnLosQueParticipe,
                          documento.id,
                        ])
                      )
                    : [documento.id]),
                ],
                tareasHojaRuta: {
                  pendientes:
                    participanteExisteEnNuevaHojaRuta.tareasHojaRuta
                      ?.pendientes || [],
                  ultimaTareaCompletada:
                    TareasCompletadasEnum.DOCUMENTO_REVISADO,
                  documentosEnRevision: participanteHRAuditoria
                    ? [idDocumento]
                    : [],
                },
                estado: EstadoParticipanteHojaRuta.ACTIVO,
              },
              usuarioAuditoria,
              transaction
            )
          }
        }
      }

      // CREAMOS LA REVISIÓN EN EL SEGUIMIENTO DEL DOCUMENTO
      const participanteDocHr = {
        tipo: ParamTipoParticipanteHR.CARGO,
        idTipo: idTipoParticipante,
      }

      await this.flujoDocumentoServicio.participanteAsociacionHojaRuta(
        {
          id: documento.id,
          estadoHojaRutaDoc: EstadoHojaRutaDocumento.PENDIENTE,
          idHojaRuta: nuevaHojaRutaParaAsociar.id,
        },
        participanteDocHr,
        usuarioAuditoria,
        transaction
      )

      await this.flujoDocumentoServicio.enviarDocumentoAsociacionRechazado(
        {
          idHojaRuta: nuevaHojaRutaParaAsociar.id,
          idDocumento: idDocumento,
          estado: documento.estado as EstadoDocumento, // DEBE SER ASOCIACION_RECHAZADA
          cicloActual: documento.revisionDoc?.cicloActual || 0,
          idRevisionDoc: documento.revisionDoc?.id,
        },
        participanteDocHr,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }

  private async verificarAsociacionDocumentoCuandoFueRechazado(
    idDocumento: string,
    idTipoParticipante: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // VERIFICAMOS QUE EL CARGO DEL USUARIO ESTE ACTIVO
    const usuario = await this.consultaUsuarioInterno.buscarUsuarioInternoPorId(
      usuarioAuditoria,
      transaction
    )

    if (!usuario) {
      throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
    }

    // VERIFICAMOS QUE TENGA EL CARGO ACTIVO
    const cargoActivo = usuario.cargos.find(
      (cargo) =>
        cargo.idCargo === idTipoParticipante &&
        cargo.estado === UsuarioCargoEstado.ACTIVO &&
        (!cargo.fechaFin || dayjs(cargo.fechaFin).isAfter(dayjs())) &&
        dayjs(cargo.fechaInicio).isBefore(dayjs())
    )

    if (!cargoActivo) {
      throw new PreconditionFailedException(
        'Su cargo se encuentra inactivo por lo que no puede realizar la acción.'
      )
    }

    const documento =
      await this.documentoServicio.obtenerDocumentoParaAsociacion(
        idDocumento,
        transaction
      )

    if (!documento) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    if (
      documento.estado !== EstadoDocumento.ASOCIACION_RECHAZADA &&
      documento.hojaRutaDoc.estado !== EstadoHojaRutaDocumento.RECHAZADO
    ) {
      throw new PreconditionFailedException(
        Messages.DOCUMENTO_NOT_ASOCIACION_RECHAZADA
      )
    }

    if (documento.idUsuarioPropietario !== usuarioAuditoria) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NO_PROPIETARIO)
    }

    // VERIFICAMOS QUE LAS REVISIONES DEL DOCUMENTO SE ENCUENTREN TODAS COMPLETADAS
    const cicloActual = documento.revisionDoc?.cicloActual
    const revisionesPendientes = documento.revisionDoc?.revisiones.filter(
      (revision) =>
        revision.estado === EstadoRevision.PENDIENTE &&
        revision.nroCiclo === cicloActual
    )

    if (revisionesPendientes && revisionesPendientes?.length > 0) {
      throw new PreconditionFailedException(
        'No se puede realizar la acción debido a que existen revisiones pendientes.'
      )
    }

    return {
      documento,
      usuario,
    }
  }

  verificarComponentesDocumento(
    datosPlantilla: DatosPlantillaDocumentoDto,
    origenHR: OrigenHojaRuta
  ) {
    const componenteRespuestaCiudadano = datosPlantilla.componentes.find(
      (comp) =>
        comp.componente.etiqueta === EtiquetaComponente.respuestaCiudadano
    )

    if (
      componenteRespuestaCiudadano &&
      componenteRespuestaCiudadano.config['requerido'] &&
      origenHR !== OrigenHojaRuta.EXTERNO_DIGITAL
    ) {
      throw new PreconditionFailedException(
        'No se puede asociar el documento a esta hoja de ruta debido a que la hoja de ruta no es de origen externo digital y el documento contiene el componente de respuesta al ciudadano requerido.'
      )
    }
  }
}
