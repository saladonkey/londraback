import { BaseService } from '../../../../common/base'
import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import {
  ArchivoAdjuntoRepository,
  ArchivoGeneradoRepository,
  DatoDocumentoRepository,
  DocumentoRepository,
  ParticipanteDocRepository,
} from '../repository'
import {
  CrearDocumentoDto,
  CrearParticipanteDocDto,
  FiltroMisDocumentosDto,
  ModificarDocumentoDto,
} from '../dto'
import { EntityManager } from 'typeorm'
import {
  ParamBandeja,
  ParamTipoParticipacionDoc,
} from '../../../../common/constants/parametro.enum'
import { Messages } from '../../../../common/constants/response-messages'
import {
  EstadoDocumento,
  EstadoParticipanteDoc,
  TipoArchivo,
} from '../constant'
import dayjs from 'dayjs'
import { STORAGE_NFS_PATH_TEMPORAL } from '../../../../common/constants'
import path from 'path'
import { FileService } from '../../../../common/lib/file.service'
import { UsuarioInternoService } from '../../../admin/usuarios-internos/service'
import { ArchivoAdjuntoItem } from '../../../componentes/archivo-adjunto/types'
import {
  FiltroDocumentoRepositorioDto,
  FiltroDocumentosHojaRutaDto,
  FiltroDocumentosPendientesAprobacionDto,
  FiltroPermisosDocumentoDto,
  FiltroTablaDocumentosAccesosDto,
  FiltroTablaDocumentosRepositorioDto,
  OpcionesConsultaTablaAprobarFirmarType,
} from '../../bandeja-documentos/dto'
import { ConsultaDocumentoQR } from '../../verificacion-documentos/types/consulta-documento-qr.dto'
import { PlantillaDocumentoRepository } from '../repository/plantilla-documento.repository'
import { Documento } from '../entity'
import { ComponentesDocumentoService } from './componentes-documento.service'
import { EstadosDocumentosEliminar } from '../../bandeja-documentos/constant'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import { PermisoDocumentoFiltroType } from '../../../admin/permisos-documentos/dto/filtro-listar-arbol-permisos-documentos.dto'

@Injectable()
export class DocumentoService extends BaseService {
  constructor(
    @Inject(DocumentoRepository)
    private documentoRepositorio: DocumentoRepository,
    @Inject(DatoDocumentoRepository)
    private datoDocumentoRepositorio: DatoDocumentoRepository,
    @Inject(ParticipanteDocRepository)
    private participanteDocRepositorio: ParticipanteDocRepository,
    @Inject(ArchivoGeneradoRepository)
    private archivoGeneradoRepositorio: ArchivoGeneradoRepository,
    @Inject(PlantillaDocumentoRepository)
    private plantillaDocumentoRepositorio: PlantillaDocumentoRepository,
    @Inject(ArchivoAdjuntoRepository)
    private archivoAdjuntoRepositorio: ArchivoAdjuntoRepository,
    private usuarioInternoServicio: UsuarioInternoService,
    private componentesDocumentoServicio: ComponentesDocumentoService
  ) {
    super()
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.documentoRepositorio.runTransaction(op)
  }

  //#region VERIFICACIÓN DOCUMENTOS
  async verificarPorCodigoCiteDocumento(codigo: string, citeDocumento: string) {
    return await this.documentoRepositorio.buscarPorCodigoCiteDocumento(
      codigo,
      citeDocumento
    )
  }

  async verificarPorCodigo(codigo: ConsultaDocumentoQR) {
    return await this.documentoRepositorio.buscarPorCodigo(codigo)
  }
  //#endregion

  async crearDocumento(
    datos: CrearDocumentoDto,
    cargo: { id: string; esInterino: boolean } | null,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const datosPlantillaDocumento =
        await this.plantillaDocumentoRepositorio.buscarPorVersionPlantilla(
          datos.datosPlantilla.id,
          datos.datosPlantilla.version
        )

      if (!datosPlantillaDocumento) {
        throw new PreconditionFailedException(
          'No se pudo encontrar la información de la plantilla.'
        )
      }

      const nuevoDocumento = await this.documentoRepositorio.crear(
        {
          resumen: datos.resumen,
          idPlantillaDocumento: datosPlantillaDocumento.id,
          idUsuarioPropietario: usuarioAuditoria,
          idOrganismo: datos.idOrganismo,
          config: datos.config || null,
        },
        usuarioAuditoria,
        transaction
      )
      for (const [index, valor] of datos.valores.entries()) {
        await this.datoDocumentoRepositorio.crear(
          {
            clave: `${valor.etiqueta}_${index}`,
            valor: valor.valor,
            idDocumento: nuevoDocumento.id,
          },
          usuarioAuditoria,
          transaction
        )
      }

      // PARTICIPANTE PROPIETARIO
      const participantePropietario =
        await this.participanteDocRepositorio.crear(
          {
            tipoParticipacion: ParamTipoParticipacionDoc.PROPIETARIO,
            ordenParticipacion: 0,
            idUsuario: usuarioAuditoria,
            idCargo: cargo ? cargo.id : null,
            participanteInterino: cargo ? cargo.esInterino : null,
            idDocumento: nuevoDocumento.id,
            bandeja: ParamBandeja.DOCUMENTOS_PENDIENTES,
          },
          usuarioAuditoria,
          transaction
        )

      await this.componentesDocumentoServicio.crearActualizarFlujoDeAprobacion(
        datos.valores,
        {
          idDocumento: nuevoDocumento.id,
          nroCiclo: 1,
        },
        cargo?.id,
        usuarioAuditoria,
        transaction
      )

      return { nuevoDocumento, participantePropietario }
    }

    return transaction
      ? await op(transaction)
      : await this.documentoRepositorio.runTransaction(op)
  }

  async modificarPropietarioDocumento(
    idDocumento: string,
    nuevoParticipante: {
      idUsuario: string
      idCargo: string
      participanteInterino: boolean
    },
    idAntiguoPropietario: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const documento = await this.obtenerPorId(idDocumento, transaction)

    if (!documento) {
      throw new PreconditionFailedException('El documento no existe')
    }

    if (documento.idUsuarioPropietario !== idAntiguoPropietario) {
      throw new PreconditionFailedException(
        'No se pudo encontrar al usuario propietario del documento.'
      )
    }

    // actualizamos el propietario en participantes doc.
    const participantePropActual =
      await this.participanteDocRepositorio.buscarParticipanteDoc(
        idDocumento,
        idAntiguoPropietario,
        ParamTipoParticipacionDoc.PROPIETARIO,
        null,
        EstadoParticipanteDoc.ACTIVO,
        transaction
      )

    if (!participantePropActual) {
      throw new PreconditionFailedException(
        'No se pudo encontrar al participante propietario del documento.'
      )
    }

    await this.participanteDocRepositorio.actualizarParticipanteDoc(
      participantePropActual.id,
      {
        estado: EstadoParticipanteDoc.INACTIVO,
      },
      usuarioAuditoria,
      transaction
    )

    await this.participanteDocRepositorio.crear(
      {
        tipoParticipacion: ParamTipoParticipacionDoc.PROPIETARIO,
        ordenParticipacion: 1,
        idUsuario: nuevoParticipante.idUsuario,
        idCargo: nuevoParticipante.idCargo,
        participanteInterino: nuevoParticipante.participanteInterino,
        idDocumento: idDocumento,
        bandeja: ParamBandeja.DOCUMENTOS_PENDIENTES,
      },
      usuarioAuditoria,
      transaction
    )

    // ELIMINAMOS PARTICIPANTE PROPIETARIO DE
    const participantePropietarioDE = documento.participantes.find(
      (item) =>
        participantePropActual.idCargo === item.idCargo &&
        item.idUsuario === participantePropActual.idUsuario &&
        item.tipoParticipacion === ParamTipoParticipacionDoc.DE &&
        item.estado === EstadoParticipanteDoc.ACTIVO
    )

    if (participantePropietarioDE) {
      this.logger.info('MODIFICANDO PROPIETARIO DOCUMENTO', {
        idDocumento,
        idUsuario: nuevoParticipante.idUsuario,
        idCargo: nuevoParticipante.idCargo,
        participanteInterino: nuevoParticipante.participanteInterino,
      })
      await this.participanteDocRepositorio.actualizarParticipanteDoc(
        participantePropietarioDE.id,
        {
          estado: EstadoParticipanteDoc.INACTIVO,
        },
        usuarioAuditoria,
        transaction
      )
    }

    return await this.actualizarDocumento(
      idDocumento,
      {
        idUsuarioPropietario: nuevoParticipante.idUsuario,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async modificarDocumento(
    idDocumento: string,
    datos: ModificarDocumentoDto,
    idCargoPropietario: string | undefined,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const documento = await this.obtenerPorId(idDocumento, transaction)

    if (!documento) {
      throw new PreconditionFailedException('El documento no existe')
    }

    await this.actualizarDocumento(
      idDocumento,
      {
        resumen: datos.resumen,
        estado: datos.estado,
        idCite: datos.idCite,
        codigoVerificacion: datos.resumen.compCite?.codigo,
      },
      usuarioAuditoria,
      transaction
    )

    const datosDocumento =
      await this.datoDocumentoRepositorio.buscarDatosPorIdDocumento(
        idDocumento,
        transaction
      )

    if (!datosDocumento || datosDocumento?.length === 0) {
      throw new PreconditionFailedException(
        'El documento no tiene datos asociados'
      )
    }

    for (const [index, valor] of datos.valores.entries()) {
      const valorActualizar = datosDocumento.find(
        (item) => item.clave === `${valor.etiqueta}_${index}`
      )

      if (valorActualizar) {
        await this.datoDocumentoRepositorio.actualizar(
          valorActualizar.id,
          {
            valor: valor.valor,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    await this.componentesDocumentoServicio.crearActualizarFlujoDeAprobacion(
      datos.valores,
      {
        idDocumento: documento.id,
        nroCiclo: documento.revisionDoc?.cicloActual || 1,
      },
      idCargoPropietario,
      usuarioAuditoria,
      transaction
    )

    return idDocumento
  }

  async eliminarDocumento(
    idDocumento: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const documento = await this.obtenerPorId(idDocumento, transaction)

    if (!documento) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    if (
      !EstadosDocumentosEliminar.includes(
        documento.estado as EstadoDocumento
      ) ||
      documento.idCite
    ) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_DELETE)
    }

    if (documento.idUsuarioPropietario !== usuarioAuditoria) {
      throw new PreconditionFailedException(
        Messages.DOCUMENTO_NOT_PERMISSION_DELETE
      )
    }

    const documentoTieneFirmas = documento.firmaAprobList?.filter(
      (firma) => firma.estado === EstadoFirmaAprobDocumento.COMPLETADO
    )

    if (documentoTieneFirmas?.length > 0) {
      throw new PreconditionFailedException(
        Messages.DOCUMENTO_NOT_DELETE_FIRMAS
      )
    }

    await this.documentoRepositorio.eliminarDocumento(
      idDocumento,
      usuarioAuditoria,
      transaction
    )

    // ELIMINAMOS SU DOCUMENTO TEMPORAL
    const rutaStorage = path.resolve(
      String(STORAGE_NFS_PATH_TEMPORAL),
      'documentos',
      `${documento.id}`
    )

    await FileService.removeFile(rutaStorage).catch((err) =>
      this.logger.error(err)
    )

    return documento
  }

  async anularDocumento(
    idDocumento: string,
    cargoUsuarioAuditoria: string | undefined,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const documento = await this.obtenerPorId(idDocumento, transaction)

    if (!documento) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    return await this.actualizarDocumento(
      idDocumento,
      {
        estado: EstadoDocumento.ANULADO,
        fechaAnulacion: dayjs().toDate(),
        idUsuarioAnulacion: usuarioAuditoria,
        idCargoAnulacion: cargoUsuarioAuditoria,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async obtenerDatosDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.datoDocumentoRepositorio.buscarDatosPorIdDocumento(
      idDocumento,
      transaction
    )
  }

  async obtenerDocumentoParaAsociacion(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.obtenerDocumentoParaAsociarHojaRuta(
      idDocumento,
      transaction
    )
  }

  async obtenerDocumentoParaEliminar(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.obtenerDocumentoParaEliminar(
      idDocumento,
      transaction
    )
  }

  async obtenerDocumentoParaGenerarPDF(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.obtenerDocumentoParaGenerarPDF(
      idDocumento,
      transaction
    )
  }

  async obtenerPorId(idDocumento: string, transaction?: EntityManager) {
    return await this.documentoRepositorio.buscarDocumentoPorId(
      idDocumento,
      transaction
    )
  }

  async buscarDocumentoPorIdConComponentes(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.buscarDocumentoPorIdConComponentes(
      idDocumento,
      transaction
    )
  }

  async obtenerDocumentoPorIdParaFinalizarProcesoDeRevision(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.obtenerDocumentoPorIdParaFinalizarProcesoDeRevision(
      idDocumento,
      transaction
    )
  }

  async actualizarEstado(
    idDocumento: string,
    nuevoEstado: EstadoDocumento,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.actualizarDocumento(
      idDocumento,
      {
        estado: nuevoEstado,
      },
      usuarioAuditoria,
      transaction
    )
  }

  // #region PARTICIPANTES DOCUMENTO
  async listarParticipantesActivosPorDocumento(
    idDocumento: string,
    cicloActual: number,
    transaction?: EntityManager
  ) {
    return await this.participanteDocRepositorio.listarParticipantesPorDocumento(
      idDocumento,
      cicloActual,
      EstadoParticipanteDoc.ACTIVO,
      transaction
    )
  }

  async crearActualizarParticipanteAsociacionDoc(
    datos: CrearParticipanteDocDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // PARTICIPANTE ASOCIACIÓN EXISTENTE
    const participanteAsociacion =
      await this.participanteDocRepositorio.buscarParticipanteDoc(
        datos.idDocumento,
        undefined,
        ParamTipoParticipacionDoc.PARA_ASOCIACION,
        null,
        undefined,
        transaction
      )

    if (participanteAsociacion) {
      // INACTIVAMOS AL USUARIO ANTERIOR
      await this.participanteDocRepositorio.actualizarParticipanteDoc(
        participanteAsociacion.id,
        {
          ordenParticipacion: datos.ordenParticipacion,
          tipoParticipacion: datos.tipoParticipacion,
          estado: EstadoParticipanteDoc.INACTIVO,
        },
        usuarioAuditoria,
        transaction
      )
    }

    // NUEVO PARTICIPANTE PARA ASOCIACIÓN
    const participanteExiste =
      await this.participanteDocRepositorio.buscarParticipanteDoc(
        datos.idDocumento,
        datos.idUsuario,
        datos.tipoParticipacion,
        datos.idCargo,
        undefined,
        transaction
      )

    if (participanteExiste) {
      return await this.participanteDocRepositorio.actualizarParticipanteDoc(
        participanteExiste.id,
        {
          bandeja: datos.bandeja,
          ordenParticipacion: datos.ordenParticipacion,
          tipoParticipacion: datos.tipoParticipacion,
          estado: EstadoParticipanteDoc.ACTIVO,
        },
        usuarioAuditoria,
        transaction
      )
    }

    return await this.crearParticipanteDoc(datos, usuarioAuditoria, transaction)
  }

  async crearParticipanteDoc(
    datos: CrearParticipanteDocDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.participanteDocRepositorio.crear(
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  // #endRegion

  async guardarArchivosAdjuntos(
    archivosAdjuntos: ArchivoAdjuntoItem[],
    idDocumento: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const idsArchivosAdjuntos: string[] = []
    let tamanioTotalArchivos = 0

    for (const archivo of archivosAdjuntos) {
      const datoGuardar = {
        nombreFisico: archivo.nombreUUID,
        nombreOriginal: archivo.nombreOriginal,
        tamanioArchivo: archivo.tamanioBytes,
        idDocumento: idDocumento,
      }
      const respesta = await this.archivoAdjuntoRepositorio.crear(
        datoGuardar,
        usuarioAuditoria,
        transaction
      )
      idsArchivosAdjuntos.push(respesta.id)

      tamanioTotalArchivos += archivo.tamanioBytes
    }

    // Guardar el tamaño total de los archivos adjuntos

    await this.documentoRepositorio.actualizar(
      idDocumento,
      {
        tamanioArchivosAdjuntos: tamanioTotalArchivos,
      },
      usuarioAuditoria,
      transaction
    )

    return idsArchivosAdjuntos
  }

  async listarDocumentosPendientesFirma(
    filtro: FiltroDocumentosPendientesAprobacionDto,
    opcionesConsulta: OpcionesConsultaTablaAprobarFirmarType,
    rolAuditoria: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.listarDocumentosPendientesFirmaAprobacion(
      filtro,
      opcionesConsulta,
      rolAuditoria,
      usuarioAuditoria,
      transaction
    )
  }

  async listarDocumentosRepositorio(
    filtro: FiltroTablaDocumentosRepositorioDto,
    opcionesConsulta: { ocultarDocumentosEnLosQueParticipe: boolean },
    idsCargos: string[],
    filtroPermisosDoc: FiltroPermisosDocumentoDto | undefined,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.listarDocumentosRepositorio(
      filtro,
      opcionesConsulta,
      idsCargos,
      filtroPermisosDoc,
      usuarioAuditoria,
      transaction
    )
  }

  async listarDocumentosPermitidos(
    filtro: FiltroTablaDocumentosAccesosDto,
    filtroPermisosConf: PermisoDocumentoFiltroType,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.listarDocumentosPermitidos(
      filtro,
      filtroPermisosConf,
      transaction
    )
  }

  async listarMisDocumentos(
    filtros: FiltroMisDocumentosDto,
    idsTipoParticipante: string[],
    usuarioAuditoria: string
  ) {
    return await this.participanteDocRepositorio.listarMisDocumentos(
      filtros,
      { idsTipo: idsTipoParticipante },
      usuarioAuditoria
    )
  }

  async obtenerDocumentosPorHojaRuta(
    idHojaRuta: string,
    paginacionQueryDto: FiltroDocumentosHojaRutaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.documentoRepositorio.obtenerDocumentosPorHojaRuta(
      idHojaRuta,
      paginacionQueryDto,
      usuarioAuditoria,
      transaction
    )
  }

  async obtenerDocumentosCompartidosPorHojaRuta(
    idHojaRuta: string,
    paginacionQueryDto: FiltroDocumentosHojaRutaDto
  ) {
    return await this.documentoRepositorio.obtenerDocumentosCompartidosPorHojaRuta(
      idHojaRuta,
      paginacionQueryDto
    )
  }

  // #region CONSULTAS TOTAL DOCUMENTOS
  async obtenerTotalDocumentosPendientes(idUsuario: string, idCargo: string) {
    return await this.documentoRepositorio.obtenerTotalDocumentosPendientesUsuario(
      idUsuario,
      idCargo
    )
  }

  async obtenerTotalDocumentosCreadosPorUsuarioMes(idUsuario: string) {
    return await this.documentoRepositorio.obtenerTotalDocumentosCreadosPorUsuarioMes(
      idUsuario
    )
  }

  async obtenerTotalDocumentos(
    estados: EstadoDocumento[],
    idOrganismo?: string,
    idRegional?: string
  ) {
    return await this.documentoRepositorio.obtenerTotalDocumentos(
      estados,
      idOrganismo,
      idRegional
    )
  }
  // #endRegion

  async buscarArchivosAdjuntoPorIdDoc(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.archivoAdjuntoRepositorio.buscarArchivosAdjuntosPorIdDocumento(
      idDocumento,
      transaction
    )
  }

  async buscarArchivoPorId(
    idArchivo: string,
    tipoArchivo: TipoArchivo,
    transaction?: EntityManager
  ) {
    const archivoRepositorio =
      tipoArchivo === TipoArchivo.GENERADO
        ? this.archivoGeneradoRepositorio
        : this.archivoAdjuntoRepositorio
    return await archivoRepositorio.buscarArchivoPorId(idArchivo, transaction)
  }

  async actualizarHashArchivo(
    idArchivo: string,
    hashArchivo: string,
    usuarioAuditoria: string,
    tipoArchivo: TipoArchivo,
    transaction?: EntityManager
  ) {
    const archivoRepositorio =
      tipoArchivo === TipoArchivo.GENERADO
        ? this.archivoGeneradoRepositorio
        : this.archivoAdjuntoRepositorio
    return await archivoRepositorio.actualizarHashArchivo(
      idArchivo,
      hashArchivo,
      usuarioAuditoria,
      transaction
    )
  }

  async buscarParticipacionDocumento(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.participanteDocRepositorio.buscarParticipacion(
      idDocumento,
      idUsuario,
      transaction
    )
  }

  async buscarDocumentosFirmados(
    idDocumento: string,
    tipoArchivo: TipoArchivo,
    transaction?: EntityManager
  ) {
    if (tipoArchivo === TipoArchivo.GENERADO) {
      return await this.documentoRepositorio.buscarDocumentosFirmados(
        idDocumento,
        transaction
      )
    }
    return await this.documentoRepositorio.buscarAdjuntosFirmados(
      idDocumento,
      transaction
    )
  }

  async actualizarDocumento(
    id: string,
    datos: Partial<Documento>,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.documentoRepositorio.actualizar(
      id,
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async buscarUsuarioRolPorId(idUsuario: string, transaction?: EntityManager) {
    return await this.usuarioInternoServicio.buscarUsuarioRolPorId(
      idUsuario,
      transaction
    )
  }

  async buscarArchivoPorHash(hashArchivo: string, tipoArchivo: TipoArchivo) {
    const repositorio =
      tipoArchivo === TipoArchivo.GENERADO
        ? this.archivoGeneradoRepositorio
        : this.archivoAdjuntoRepositorio
    let archivo: any = await repositorio.buscarPorHashArchivo(hashArchivo)
    if (archivo) return { archivo, esHistorico: false }
    archivo = await repositorio.buscarPorHashArchivoHistorico(hashArchivo)
    if (archivo) return { archivo, esHistorico: true }
    return null
  }

  async buscarArchivoAdjuntoPorHash(hashArchivo: string) {
    // BUSCAMOS LOS ADJUNTOS REGISTRADOS DEBIDO A QUE PUEDEN TENER EL MISMO HASH
    let archivo: any =
      await this.archivoAdjuntoRepositorio.buscarPorHashArchivo(hashArchivo)
    if (archivo) return { archivo, esHistorico: false }
    archivo =
      await this.archivoAdjuntoRepositorio.buscarPorHashArchivoHistorico(
        hashArchivo
      )
    if (archivo) return { archivo, esHistorico: true }
    return null
  }

  async obtenerFlujoPorIdArchivo(idArchivo: string, tipoArchivo: TipoArchivo) {
    const repositorio =
      tipoArchivo === TipoArchivo.GENERADO
        ? this.archivoGeneradoRepositorio
        : this.archivoAdjuntoRepositorio
    return await repositorio.buscarInformacionPorId(idArchivo)
  }

  async obtenerFlujoPorIdArchivoAdjunto(idArchivo: string) {
    return await this.archivoAdjuntoRepositorio.buscarInformacionPorId(
      idArchivo
    )
  }

  async buscarDocumentoPorCite(cite: string, transaction?: EntityManager) {
    return await this.documentoRepositorio.buscarDocumentoPorCite(
      cite,
      transaction
    )
  }

  async listarDocumentosPorPlantilla(
    paginacionQueryDto: FiltroDocumentoRepositorioDto
  ) {
    return await this.documentoRepositorio.listarDocumentosPorPlantilla(
      paginacionQueryDto,
      paginacionQueryDto?.idOrganismo
    )
  }

  async listarIdsDocumentosPorPlantilla(
    paginacionQueryDto: FiltroDocumentoRepositorioDto
  ) {
    const result =
      await this.documentoRepositorio.listarIdsDocumentosPorPlantilla(
        paginacionQueryDto,
        paginacionQueryDto?.idOrganismo
      )
    return result.map((docs) => docs.id)
  }
}
