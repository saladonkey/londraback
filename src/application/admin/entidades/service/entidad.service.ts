import { EntityManager } from 'typeorm'
import { BaseService } from '../../../../common/base'
import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
  forwardRef,
} from '@nestjs/common'
import { ConfiguracionInicialDto } from '../dto'
import { EntidadRepository } from '../repository'
import { Messages } from '../../../../common/constants/response-messages'
import { IopEntidadesService } from '../../../../core/external-services/entidades/entidades.service'
import {
  ActualizarLogoEntidadDto,
  EditarEntidadDto,
} from '../dto/configuracion-inicial.dto'
import { casbinRulesRegional, TipoInstancia } from '../constant'
import { AuthorizationService } from '../../../../core/authorization/controller/authorization.service'
import {
  GESTOR_CORRESPONDENCIA_CERO,
  LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO,
  REGIONAL_CERO,
  STORAGE_NFS_PATH_LOGO_ENTIDAD,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../../common/constants'
import dayjs from 'dayjs'
import { ParamColorRegional } from '../../../../common/constants/parametro.enum'
import { UsuarioInternoService } from '../../usuarios-internos/service'
import { OrganismoService } from '../../organismos/service'
import { GestorCorrespondenciaService } from '../../gestores-correspondencia/service'
import { RegionalService } from '../../regionales/service'
import { VentanillaService } from '../../ventanillas/service'
import { FileService } from '../../../../common/lib/file.service'
import path from 'path'
import { UtilService } from '../../../../common/lib/util.service'
import { GestorCorrespondenciaEstado } from '../../gestores-correspondencia/constant'
import { HojaRutaRepository } from '../../../correspondencia/hojas-ruta/repository'
import {
  ESTADOS_HOJAS_RUTA_PENDIENTES,
  OrigenHojaRuta,
} from '../../../correspondencia/hojas-ruta/constant'
import { DocumentoRepository } from '../../../correspondencia/documentos/repository'
import { ESTADOS_DOCUMENTOS_PENDIENTES_CAMBIO_ENTIDAD } from '../../../correspondencia/documentos/constant'
import { obtenerConfigGlobal } from '../../../../common/constants/config-global'
import { EntidadContactosDto } from '../dto/editar-entidad-contactos.dto'

@Injectable()
export class EntidadService extends BaseService {
  constructor(
    @Inject(EntidadRepository)
    private entidadRepositorio: EntidadRepository,
    @Inject(forwardRef(() => UsuarioInternoService))
    private usuarioInternoServicio: UsuarioInternoService,
    @Inject(forwardRef(() => OrganismoService))
    private organismoServicio: OrganismoService,
    private iopEntidadesService: IopEntidadesService,
    private authorizationServicio: AuthorizationService,
    private gestorCorrespondenciaServicio: GestorCorrespondenciaService,
    private regionalServicio: RegionalService,
    @Inject(forwardRef(() => VentanillaService))
    private ventanillaServicio: VentanillaService,

    @Inject(HojaRutaRepository)
    private hojaRutaRepositorio: HojaRutaRepository,
    @Inject(DocumentoRepository)
    private documentoRepositorio: DocumentoRepository
  ) {
    super()
  }

  async runTransaction<T>(op: (entityManager: EntityManager) => Promise<T>) {
    return await this.entidadRepositorio.runTransaction<T>(op)
  }

  /**
   * Finaliza el registro de la entidad principal (Entidad para la cual se instaló el sistema)
   * @param datos
   * @param usuarioAuditoria
   * @param transaction
   * @returns
   */
  private async crearEntidadPrincipal(
    datos: {
      idEntidadGobBo: string
      nombre: string
      sigla: string
      tipoInstancia: TipoInstancia
      logo?: string
      colorTema?: string
      contactos: EntidadContactosDto | null
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    /// VALIDACIONES
    const entidadExiste = await this.buscarEntidadConfigurada(transaction)
    if (entidadExiste) {
      throw new PreconditionFailedException(Messages.ENTIDAD_ALREADY_EXISTS)
    }

    /// OPERACIONES
    await this.entidadRepositorio.crearActualizarEntidadPrincipal(
      {
        idEntidadGobBo: datos.idEntidadGobBo,
        nombre: datos.nombre,
        sigla: datos.sigla,
        tipoInstancia: datos.tipoInstancia,
        logo: datos.logo,
        colorTema: datos.colorTema,
        contactos: datos.contactos,
      },
      usuarioAuditoria,
      transaction
    )

    const organismo = await this.organismoServicio._crearOrganismo(
      {
        nombre: datos.nombre,
        sigla: datos.sigla,
        idOrganismoPadre: null,
      },
      usuarioAuditoria,
      transaction
    )

    if (datos.tipoInstancia === TipoInstancia.NACIONAL) {
      await this.regionalServicio.actualizarRegional(
        REGIONAL_CERO,
        {
          nombre: 'Regional Principal',
          sigla: 'R0',
          color: ParamColorRegional.COLOR_1,
          estadoGestor: GestorCorrespondenciaEstado.ACTIVO,
        },
        usuarioAuditoria,
        transaction
      )

      await this.eliminarCasbin(casbinRulesRegional)
    }

    if (datos.tipoInstancia === TipoInstancia.REGIONAL) {
      await this.registrarCasbin(casbinRulesRegional)
    }

    return organismo
  }

  /**
   * Crea una entidad secundaria (Entidad para envío de correspondencia externa)
   * @param datos
   * @param usuarioAuditoria
   * @param transaction
   * @returns
   */
  async crearEntidadParaNido(
    datos: { idEntidadGobBo: string; nombre: string; sigla: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    /// OPERACIONES
    const op = async (transaction: EntityManager) => {
      const nuevaEntidad =
        await this.entidadRepositorio.crearCrearEntidadSecundaria(
          {
            idEntidadGobBo: datos.idEntidadGobBo,
            nombre: datos.nombre,
            sigla: datos.sigla,
          },
          usuarioAuditoria,
          transaction
        )

      return { id: nuevaEntidad.id }
    }

    return transaction
      ? await op(transaction)
      : await this.entidadRepositorio.runTransaction(op)
  }

  async crearEntidadConfig(
    datos: ConfiguracionInicialDto,
    usuarioAuditoria: string,
    contrastarUsuario = true
  ) {
    /// VALIDACIONES

    const entidadConfigurada = await this.buscarEntidadConfigurada()
    if (entidadConfigurada) {
      throw new PreconditionFailedException(Messages.ENTIDAD_ALREADY_EXISTS)
    }

    const entidadGobBo = await this.buscarEntidadPorIdGobBo(
      datos.entidad.idEntidad
    )
    if (!entidadGobBo) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }

    if (
      entidadGobBo.nombre?.length > LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO
    ) {
      throw new PreconditionFailedException(
        `El nombre de la entidad no puede ser mayor a ${LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO} caracteres`
      )
    }

    /// OPERACIONES
    const op = async (transaction: EntityManager) => {
      const crearOrganismo = await this.crearEntidadPrincipal(
        {
          idEntidadGobBo: datos.entidad.idEntidad,
          contactos: datos.entidad.contactos ? datos.entidad.contactos : null,
          nombre: entidadGobBo.nombre,
          sigla: entidadGobBo.sigla,
          tipoInstancia: datos.entidad.tipo,
          colorTema: datos.entidad.colorTema,
        },
        usuarioAuditoria,
        transaction
      )
      const nuevoUsuario =
        await this.usuarioInternoServicio.crearUsuarioAdministradorEntidad(
          {
            nroDocumento: datos.administrador.persona.nroDocumento,
            fechaNacimiento: dayjs(
              datos.administrador.persona.fechaNacimiento
            ).format('YYYY-MM-DD'),
            nombres: datos.administrador.persona.nombres,
            primerApellido: datos.administrador.persona.primerApellido || '',
            segundoApellido: datos.administrador.persona.segundoApellido || '',
            genero: datos.administrador.persona.genero || '',
            correoElectronico: datos.administrador.correoElectronico,
            telefono: datos.administrador.persona.telefono,
            tipoDocumento: datos.administrador.persona.tipoDocumento,
          },
          usuarioAuditoria,
          transaction,
          contrastarUsuario
        )
      return { entidad: crearOrganismo, usuario: nuevoUsuario.id }
    }

    return await this.entidadRepositorio.runTransaction(op)
  }

  async actualizarEntidadConfig(
    datos: EditarEntidadDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const entidad = await this.entidadRepositorio.buscarEntidad()
    if (!entidad) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }
    if (JSON.stringify(entidad) === JSON.stringify(datos)) {
      return true
    }

    if (datos.tipoInstancia !== entidad.tipoInstancia) {
      await this.verificarPendientesEntidad()
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      await this.entidadRepositorio.actualizar(
        entidad.id,
        {
          tipoInstancia: datos.tipoInstancia,
          logo: datos.logo,
        },
        usuarioAuditoria,
        transaction
      )

      if (
        datos.tipoInstancia === TipoInstancia.REGIONAL &&
        entidad.tipoInstancia === TipoInstancia.NACIONAL
      ) {
        await this.cambiarEntidadATipoRegional(usuarioAuditoria, transaction)
      }

      if (
        datos.tipoInstancia === TipoInstancia.NACIONAL &&
        entidad.tipoInstancia === TipoInstancia.REGIONAL
      ) {
        await this.cambiarEntidadATipoNacional(usuarioAuditoria, transaction)
      }

      return { id: entidad.id }
    }

    return transaction
      ? await op(transaction)
      : await this.entidadRepositorio.runTransaction(op)
  }

  async buscarEntidadPorId(id: string, transaction?: EntityManager) {
    return await this.entidadRepositorio.buscarPorId(id, transaction)
  }

  async buscarEntidadEnLocal(
    idEntidadGobBo: string,
    transaction?: EntityManager
  ) {
    return await this.entidadRepositorio.buscarPorIdGobBo(
      idEntidadGobBo,
      transaction
    )
  }

  async buscarEntidadConfigurada(transaction?: EntityManager) {
    const entidad = await this.entidadRepositorio.buscarEntidad(transaction)
    if (entidad?.completado) {
      return entidad
    }
  }

  async buscarPerfilEntidad() {
    const entidad = await this.entidadRepositorio.buscarEntidad()
    if (!entidad) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }
    if (!entidad.completado) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_CONFIGURED)
    }

    const datosEntidad = {
      ...entidad,
      urlLogo: entidad.logo
        ? UtilService.armarURLSegura(
            String(process.env.URL_BACKEND),
            `storage/archivo/logo`,
            entidad.logo
          )
        : undefined,
    }
    return datosEntidad
  }

  async editarEntidadContactos(
    data: EntidadContactosDto,
    usuarioAuditoria: string
  ) {
    const entidad = await this.entidadRepositorio.buscarEntidad()
    if (!entidad) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }
    if (!entidad.completado) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_CONFIGURED)
    }

    await this.entidadRepositorio.actualizarContactos(
      entidad.id,
      data,
      usuarioAuditoria
    )
    return { id: entidad.id }
  }

  async entidadesGobBo() {
    const listaEntidades = await this.iopEntidadesService.listarEntidades()
    return listaEntidades
      .sort((a, b) => a.denominacion.localeCompare(b.denominacion))
      .map((item) => {
        return {
          id: `${item.id_entidad}`,
          nombre: item.denominacion,
          sigla: item.sigla,
        }
      })
  }

  async buscarEntidadPorIdGobBo(id: string) {
    const entidades = await this.entidadesGobBo()
    return entidades.find((item) => item.id === id)
  }

  private async existeImagen(ruta: string) {
    const existe = await FileService.existFile(ruta)

    if (!existe) {
      throw new NotFoundException(
        `La ruta de la foto actual a actualizar no se encontró.`
      )
    }
  }

  private async existenArchivosImagenes(
    nombreImagenNuevo: string,
    tipoImagen: string,
    nombreImagenActual: string | null
  ) {
    const temp = STORAGE_NFS_PATH_TEMPORAL
    const imgTemporal = path.resolve(temp, tipoImagen, nombreImagenNuevo)
    await this.existeImagen(imgTemporal)

    const ruta = STORAGE_NFS_PATH_LOGO_ENTIDAD

    const imgNuevo = path.resolve(ruta, nombreImagenNuevo)

    if (nombreImagenActual) {
      const imgActual = path.resolve(ruta, nombreImagenActual)
      return {
        rutaTemporal: imgTemporal,
        rutaNuevo: imgNuevo,
        rutaActual: imgActual,
      }
    }
    return { rutaTemporal: imgTemporal, rutaNuevo: imgNuevo, rutaActual: null }
  }

  private async removerLogoEntidad(imgActual: string) {
    try {
      await FileService.removeFile(imgActual)
    } catch (err) {
      throw new NotFoundException(`No se pudo remover la foto.`)
    }
  }

  private async renombrarLogoEntidad(imgTemporal: string, rutaNuevo: string) {
    try {
      await FileService.rename(imgTemporal, rutaNuevo)
    } catch (err) {
      throw new NotFoundException(
        `La ruta de la foto a actualizar no se encontró.`
      )
    }
  }

  async actualizarLogoEntidad(
    data: ActualizarLogoEntidadDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { archivo, nombreImagenActual } = data

    const { nombreImagenNuevo, tipoImagen, tamanioBytes } = archivo

    if (!(nombreImagenNuevo && tipoImagen && tamanioBytes)) {
      throw new NotFoundException(`No existe la foto a actualizar.`)
    }

    const { rutaTemporal, rutaNuevo, rutaActual } =
      await this.existenArchivosImagenes(
        nombreImagenNuevo,
        tipoImagen,
        nombreImagenActual
      )
    const entidad = await this.buscarPerfilEntidad()

    if (!entidad) {
      throw new NotFoundException(Messages.USER_NOT_FOUND)
    }

    if (entidad.logo !== nombreImagenActual) {
      if (!entidad.logo) {
        throw new NotFoundException(
          'El logo actual no existe o no coincide con lo esperado.'
        )
      }
    }

    const config = obtenerConfigGlobal()
    const max = config.logoEntidad.tamanioMaximo
    if (tamanioBytes > max) {
      throw new NotFoundException(
        `El logo es demasiado grande. El tamaño máximo permitido es ${max / (1024 * 1024)} MB.`
      )
    }

    const op = async (transaction: EntityManager) => {
      await this.entidadRepositorio.actualizar(
        entidad.id,
        {
          tipoInstancia: entidad.tipoInstancia,
          logo: nombreImagenNuevo,
        },
        usuarioAuditoria,
        transaction
      )

      //manejo de archivos
      if (rutaActual) {
        await this.removerLogoEntidad(rutaActual)
      }

      await this.renombrarLogoEntidad(rutaTemporal, rutaNuevo)

      return {
        mensaje: 'El logo de la entidad ha sido actualizado con éxito.',
      }
    }
    return transaction
      ? await op(transaction)
      : await this.entidadRepositorio.runTransaction(op)
  }

  private async cambiarEntidadATipoNacional(
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.gestorCorrespondenciaServicio.activar(
      GESTOR_CORRESPONDENCIA_CERO,
      usuarioAuditoria,
      transaction
    )

    await this.regionalServicio.activar(
      REGIONAL_CERO,
      usuarioAuditoria,
      transaction
    )

    // inactivamos las otras regionales
    await this.regionalServicio.inactivarRegionalesExceptoUna(
      REGIONAL_CERO,
      usuarioAuditoria,
      transaction
    )

    await this.moverOrganismosARegionalCERO(usuarioAuditoria, transaction)
    await this.moverVentanillasARegionalCERO(usuarioAuditoria, transaction)

    await this.actualizarUsuarioGestorCorrespondencia(
      usuarioAuditoria,
      REGIONAL_CERO,
      transaction
    )

    await this.eliminarCasbin(casbinRulesRegional)
  }

  private async cambiarEntidadATipoRegional(
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.regionalServicio.inactivar(
      REGIONAL_CERO,
      usuarioAuditoria,
      transaction,
      true
    )

    await this.registrarCasbin(casbinRulesRegional)
  }

  private async moverOrganismosARegionalCERO(
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.organismoServicio.actualizarRegionalOrganismos(
      REGIONAL_CERO,
      usuarioAuditoria,
      transaction
    )
  }

  private async moverVentanillasARegionalCERO(
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.ventanillaServicio.actualizarRegionalVentanillas(
      REGIONAL_CERO,
      usuarioAuditoria,
      transaction
    )
  }

  private async actualizarUsuarioGestorCorrespondencia(
    usuarioAuditoria: string,
    idGestorCorrespondencia: string,
    transaction: EntityManager
  ) {
    return await this.usuarioInternoServicio.inactivarUsuariosGestorCorrespondencia(
      idGestorCorrespondencia,
      usuarioAuditoria,
      transaction
    )
  }

  private async registrarCasbin(valoresCasbin: string[][]) {
    await this.authorizationServicio.crearPoliticas(valoresCasbin)
  }

  private async eliminarCasbin(valoresCasbin: string[][]) {
    await this.authorizationServicio.eliminarPoliticas(valoresCasbin)
  }

  private async verificarPendientesEntidad() {
    const hojasRutaPendientes =
      await this.hojaRutaRepositorio.obtenerTotalHojasRuta(
        [
          OrigenHojaRuta.EXTERNO_DIGITAL,
          OrigenHojaRuta.INTERNO,
          OrigenHojaRuta.EXTERNO_FISICO,
        ],
        ESTADOS_HOJAS_RUTA_PENDIENTES,
        undefined,
        undefined
      )

    if (hojasRutaPendientes > 0) {
      throw new PreconditionFailedException(
        'No es posible actualizar la entidad debido a que existen hojas de ruta pendientes.'
      )
    }

    const documentosPendientes =
      await this.documentoRepositorio.obtenerTotalDocumentos(
        ESTADOS_DOCUMENTOS_PENDIENTES_CAMBIO_ENTIDAD
      )

    if (documentosPendientes > 0) {
      throw new PreconditionFailedException(
        'No es posible actualizar la entidad debido a que existen documentos pendientes.'
      )
    }
  }
}
