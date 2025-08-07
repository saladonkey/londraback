import { EntityManager } from 'typeorm'
import { BaseService } from '../../../../common/base'
import {
  ActualizarPlantillaDto,
  CrearPlantillaDto,
  FiltroPlantillasDto,
  RespuestaPlantillasDto,
} from '../dto'
import {
  Inject,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { PlantillaRepository } from '../repository'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import {
  ConfigComponenteJSON,
  DatoJSON,
  DEFAULT_PAGE_CONFIG,
  EstadoComponentePlantilla,
  EstadoPlantilla,
} from '../constant'
import { FileService } from '../../../../common/lib/file.service'
import ejs from 'ejs'
import { UtilService } from '../../../../common/lib/util.service'
import * as process from 'process'
import { QrService } from '../../../../common/lib/qr.service'

import { ComponentePlantillaRepository } from '../repository/componente_plantilla.repository'
import { ComponenteRepository } from '../repository/componente.repository'
import { GenerarPdfItem } from '../dto/generar-pdf-plantilla.dto'
import {
  ComponentesNoMostrarCuandoElDocumentoTieneCite,
  ComponentesQueNoSeMuestranEnPDF,
  EtiquetaComponente,
} from '../../../componentes'
import { v4 as uuid } from 'uuid'
import {
  EJS_TEMPLATES_PATH,
  PUBLIC_PATH,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../../common/constants'
import { Messages } from '../../../../common/constants/response-messages'
import path from 'path'
import {
  CrearComponenteDto,
  DatosGenerarHashPlantilla,
} from '../dto/crear-plantilla.dto'
import {
  DatosPlantillaDocumentoDto,
  ValorComponentesDto,
} from '../../../correspondencia/documentos/dto'
import { TextoHTMLConfig } from '../../../componentes/texto-html/types'
import {
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { createHash } from 'crypto'
import {
  ConfigComponenteCite,
  VALOR_CITE_DOCUMENTO,
  VALOR_CITE_HOJA_RUTA,
  VALOR_CODIGO,
  VALOR_FECHA,
  ValorCite,
} from '../../../componentes/cite/types'
import { sanitizarTexto } from '../../../../common/lib/sanitizarHTML.service'
import { ValorFormInputFecha } from '../../../componentes/form-input-fecha/types'
import dayjs from 'dayjs'
import { ConfigFormInputOpciones } from '../../../componentes/form-input-opciones/types'
import { ConfigTitulo } from '../../../componentes/titulo/types'
import { ConfigFlujoAprobacionType } from '../../../componentes/flujo-aprobacion/types'
import { ConfigArchivoAdjunto } from '../../../componentes/archivo-adjunto/types'
import { ConfiguracionDocumentoMasivoType } from '../../../componentes/documento-masivo/types'
import { ConfigFormInputLista } from '../../../componentes/form-input-lista/types'
import { ConfigFormInputTexto } from '../../../componentes/form-input-texto/types'
import { ConfigFormInputFecha } from '../../../componentes/form-input-fecha/types'
import { ValorDerivacionAutomatica } from '../../../componentes/derivacion-automatica/types'
import { esReferenciaExterna } from '../../../componentes/referencia-externa/utilitarios'
import { ClasificacionConfigType } from '../../../componentes/clasificacion/types'
import { AsuntoConfigType } from '../../../componentes/asunto/types'
import { PlantillaDocumentoRepository } from '../../../correspondencia/documentos/repository/plantilla-documento.repository'
import { ContenidoHtmlService } from '../../../componentes/contenido-html/contenido-html.service'
import { ConfigPiePagina } from '../../../componentes/pie-pagina/types'
import { PlantillasService } from '../../../../core/external-services/plantillas/plantillas.service'
import { configPorOrigen } from '../../../../common/constants/config-global'
import { OrigenUploadFile } from '../../../storage/dto/subir-archivos.dto'
import { ReporteadorService } from '../../../../core/external-services/reporteador/reporteador.service'
import { PdfService } from 'src/common/lib/pdf.service'

const regexSiglaPlantilla = /^[A-Z-]+$/

export class PlantillaService extends BaseService {
  private globalStyleTag: string | null = null
  private watermarkStyleTag: string | null = null

  constructor(
    @Inject(PlantillaRepository)
    private plantillaRepositorio: PlantillaRepository,
    @Inject(ComponentePlantillaRepository)
    private componentePlantillaRepositorio: ComponentePlantillaRepository,
    @Inject(ComponenteRepository)
    private componenteRepositorio: ComponenteRepository,
    @Inject(PlantillaDocumentoRepository)
    private plantillaDocumentoRepositorio: PlantillaDocumentoRepository,
    private contenidoHtmlServicio: ContenidoHtmlService,
    private reporteadorServicio: ReporteadorService
  ) {
    super()
  }

  async crearPlantilla(
    datos: CrearPlantillaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const plantillasEncontradas =
      await this.plantillaRepositorio.buscarPorSigla(
        { sigla: datos.sigla, idExcluir: datos.id },
        transaction
      )

    if (plantillasEncontradas.length > 0) {
      throw new PreconditionFailedException(
        'Ya existe una plantilla con la misma sigla'
      )
    }

    const plantillasEncontradasPorNombre =
      await this.plantillaRepositorio.buscarPorNombre(
        { nombre: datos.nombre, idExcluir: datos.id },
        transaction
      )

    if (plantillasEncontradasPorNombre.length > 0) {
      throw new PreconditionFailedException(
        'Ya existe una plantilla con el mismo nombre'
      )
    }

    // validaciones de sigla
    if (!regexSiglaPlantilla.test(datos.sigla)) {
      throw new PreconditionFailedException(
        'La sigla de la plantilla no es válido'
      )
    }

    // sanitizar html
    const imagenesHTMLNuevas: string[] = []
    const imagenesHTMLEliminar: string[] = []
    if (datos.componentes) {
      datos.componentes.forEach((comp) => {
        if (comp.etiqueta === EtiquetaComponente.textoHTML) {
          const textoHTMLConfig = comp.config as TextoHTMLConfig
          const htmlSanitizado = sanitizarTexto(textoHTMLConfig.texto)
          const { nuevasImagenes, imagenesEliminar, newDataModificado } =
            UtilService.obtenerImagenesEliminadasHTML('', htmlSanitizado)
          textoHTMLConfig.texto = newDataModificado
          comp.config = textoHTMLConfig
          imagenesHTMLNuevas.push(...nuevasImagenes)
          imagenesHTMLEliminar.push(...imagenesEliminar)
        }
        if (comp.etiqueta === EtiquetaComponente.piePagina) {
          const textoHTMLConfig = comp.config as ConfigPiePagina
          const htmlSanitizado = sanitizarTexto(textoHTMLConfig.piePagina)
          const { nuevasImagenes, imagenesEliminar, newDataModificado } =
            UtilService.obtenerImagenesEliminadasHTML('', htmlSanitizado)
          textoHTMLConfig.piePagina = newDataModificado
          comp.config = textoHTMLConfig
          imagenesHTMLNuevas.push(...nuevasImagenes)
          imagenesHTMLEliminar.push(...imagenesEliminar)
        }
        if (comp.etiqueta === EtiquetaComponente.archivoAdjunto) {
          // PONEMOS LA VARIABLE DE CONFIGURACIÓN DE ARCHIVO ADJUNTO
          const configFiles = configPorOrigen()[OrigenUploadFile.FUNCIONARIO]
          comp.config = {
            ...comp.config,
            cantidad:
              !comp.config['cantidad'] ||
              comp.config['cantidad'] > configFiles.cantidadMaximaArchivos
                ? configFiles.cantidadMaximaArchivos
                : comp.config['cantidad'],
            tamanioMaximoBytes: configFiles.tamanioMaximo,
          } as ConfigArchivoAdjunto
        }
      })
    }

    const hashDatosPlantilla = this.generarClavePlantilla({
      tipo: datos.tipo,
      nombre: datos.nombre,
      sigla: datos.sigla,
      validezLegal: datos.validezLegal,
      componentes: datos.componentes.map((comp) => ({
        etiqueta: comp.etiqueta,
        config: comp.config,
        posicion: comp.posicion,
      })),
      multiplesPara: datos.multiplesPara,
      configPagina: datos.configPagina,
    })

    const nuevosComponentes = this.ordenarComponentesPlantilla(
      datos.componentes || []
    )

    // #region VALIDACIONES CREAR PLANTILLA
    this.validacionesTipoPlantilla(datos.tipo, nuevosComponentes)

    this.verificarComponentes(nuevosComponentes)
    // #endregion

    const op = async (transaction: EntityManager) => {
      const nuevaPlantilla = await this.plantillaRepositorio.crear(
        {
          tipo: datos.tipo,
          nombre: datos.nombre,
          sigla: datos.sigla,
          validezLegal: datos.validezLegal,
          multiplesPara: datos.multiplesPara,
          version: 1,
          estado: EstadoPlantilla.BORRADOR,
          hashPlantilla: hashDatosPlantilla,
          configPagina: datos.configPagina,
        },
        usuarioAuditoria,
        transaction
      )

      for (const data of nuevosComponentes) {
        const existeComponente =
          await this.componenteRepositorio.buscarComponentePorEtiqueta(
            data.etiqueta,
            transaction
          )

        if (!existeComponente) {
          throw new PreconditionFailedException(Messages.COMPONENTE_NOT_FOUND)
        }

        // buscamos componentes duplicados
        const existeComponenteDuplicado = nuevosComponentes.find(
          (comp) =>
            comp.etiqueta === data.etiqueta &&
            comp.posicion !== data.posicion &&
            existeComponente.unico
        )

        if (existeComponenteDuplicado) {
          throw new PreconditionFailedException(
            `El componente ${existeComponente.nombre} no puede ser duplicado.`
          )
        }

        this.verificarConfiguracionComponente(
          data.config,
          data.etiqueta,
          existeComponente.nombre
        )

        await this.componentePlantillaRepositorio.crear(
          {
            idComponente: existeComponente.id,
            idPlantilla: nuevaPlantilla.id,
            config: data.config,
            posicion: data.posicion,
          },
          usuarioAuditoria,
          transaction
        )
      }
      await this.contenidoHtmlServicio.procesarImagenesHTML(
        imagenesHTMLEliminar,
        imagenesHTMLNuevas
      )

      return nuevaPlantilla
    }

    return transaction
      ? await op(transaction)
      : await this.plantillaRepositorio.runTransaction(op)
  }

  async duplicarPlantilla(idPlantilla: string, usuarioAuditoria: string) {
    const existePlantilla =
      await this.plantillaRepositorio.buscarPorID(idPlantilla)

    if (!existePlantilla) {
      throw new PreconditionFailedException('No existe la plantilla')
    }

    const nuevaVersion = await this.plantillaRepositorio.calcularNuevaVersion(
      existePlantilla.sigla
    )

    const hashDatosPlantilla = this.generarClavePlantilla({
      tipo: existePlantilla.tipoPlantilla,
      nombre: existePlantilla.nombre,
      sigla: existePlantilla.sigla,
      validezLegal: existePlantilla.validezLegal,
      componentes: existePlantilla.componentePlantillaList.map((comp) => ({
        etiqueta: comp.componente.etiqueta,
        config: comp.config,
        posicion: comp.posicion,
        contenidoEJS: comp.componente.componentesEjsList?.find((ejs) => ejs)
          ?.contenido,
      })),
      multiplesPara: existePlantilla.multiplesPara,
      configPagina: existePlantilla.configPagina,
    })

    const op = async (transaction: EntityManager) => {
      const nuevaPlantilla = await this.plantillaRepositorio.crear(
        {
          tipo: existePlantilla.tipoPlantilla,
          nombre: existePlantilla.nombre,
          sigla: existePlantilla.sigla,
          validezLegal: existePlantilla.validezLegal,
          multiplesPara: existePlantilla.multiplesPara,
          version: nuevaVersion,
          hashPlantilla: hashDatosPlantilla,
          estado: EstadoPlantilla.BORRADOR,
          configPagina: existePlantilla.configPagina,
        },
        usuarioAuditoria,
        transaction
      )

      const nuevosComponentes =
        existePlantilla.componentePlantillaList.filter(
          (comp) => comp.estado === EstadoComponentePlantilla.ACTIVO
        ) || []

      for (const data of nuevosComponentes) {
        await this.componentePlantillaRepositorio.crear(
          {
            idComponente: data.idComponente,
            idPlantilla: nuevaPlantilla.id,
            config: data.config,
            posicion: data.posicion,
          },
          usuarioAuditoria,
          transaction
        )
      }

      return nuevaPlantilla
    }

    return await this.plantillaRepositorio.runTransaction(op)
  }

  async crearYPublicarPlantilla(
    idPlantilla: string,
    datos: CrearPlantillaDto,
    usuarioAuditoria: string
  ) {
    const op = async (transaction: EntityManager) => {
      let idPlantillaPublicar: string | null

      // CREAR PLANTILLA
      if (idPlantilla === '0') {
        const nuevaPlantilla = await this.crearPlantilla(
          datos,
          usuarioAuditoria,
          transaction
        )
        idPlantillaPublicar = nuevaPlantilla.id
      }

      // MODIFICAR PLANTILLA
      else {
        await this.actualizarPlantilla(
          idPlantilla,
          datos,
          usuarioAuditoria,
          transaction
        )
        idPlantillaPublicar = idPlantilla
      }
      await this.publicar(idPlantillaPublicar, usuarioAuditoria, transaction)

      return { id: idPlantillaPublicar }
    }

    return await this.plantillaRepositorio.runTransaction(op)
  }

  async listarPlantillas(paginacionQueryDto: FiltroPlantillasDto) {
    const [listaPlantillas, count] =
      await this.plantillaRepositorio.listar(paginacionQueryDto)

    const response = listaPlantillas.map((plantilla) => {
      return {
        id: plantilla.id,
        nombre: plantilla.nombre,
        tipo: plantilla.paramTipoPlantilla.nombre,
        sigla: plantilla.sigla,
        version: plantilla.version,
        validezLegal: plantilla.paramValidezLegal.nombre,
        validezLegalCodigo: plantilla.paramValidezLegal.codigo,
        multiplesPara: plantilla.multiplesPara,
        estado: plantilla.estado as EstadoPlantilla,
      } as RespuestaPlantillasDto
    })

    const respuesta: [RespuestaPlantillasDto[], number] = [response, count]

    return respuesta
  }

  async listarIdsPlantillas(paginacionQueryDto: FiltroPlantillasDto) {
    const listaPlantillas =
      await this.plantillaRepositorio.listarIds(paginacionQueryDto)

    const response = listaPlantillas.map((plantilla) => {
      return plantilla.id
    })

    return response
  }

  async listarPlantillasParaFuncionario(filtro?: string) {
    const plantillas =
      await this.plantillaRepositorio.listarPlantillasParaFuncionario(filtro)

    return plantillas.map((plantilla) => {
      return {
        id: plantilla.id,
        nombre: plantilla.nombre,
        sigla: plantilla.sigla,
        tipo: plantilla.tipoPlantilla,
        validezLegal: plantilla.validezLegal,
        multiplesPara: plantilla.multiplesPara,
        estado: plantilla.estado,
      }
    })
  }

  async obtenerPlantillaPorId(id: string) {
    const plantilla = await this.plantillaRepositorio.buscarPorID(id)
    if (!plantilla) {
      throw new PreconditionFailedException(
        'La plantilla del documento no existe o no contiene un estado valido'
      )
    }

    return {
      id: plantilla.id,
      tipo: plantilla.tipoPlantilla,
      nombre: plantilla.nombre,
      sigla: plantilla.sigla,
      validezLegal: plantilla.validezLegal,
      multiplesPara: plantilla.multiplesPara,
      estado: plantilla.estado,
      hashDatosPlantilla: plantilla.hashDatosPlantilla,
      componentesPlantilla: plantilla.componentePlantillaList
        .filter((item) => item.estado === EstadoComponentePlantilla.ACTIVO)
        .map((compPlantilla) => ({
          id: compPlantilla.id,
          config: compPlantilla.config,
          posicion: compPlantilla.posicion,
          componente: {
            id: compPlantilla.idComponente,
            etiqueta: compPlantilla.componente.etiqueta,
            nombre: compPlantilla.componente.nombre,
            icono: '',
            descripcion: '',
            valorInicial: compPlantilla.componente.valorInicial,
            valorEjemplo: compPlantilla.componente.valorEjemplo,
            configInicial: compPlantilla.componente.configInicial,
            unico: compPlantilla.componente.unico,
          },
        })),
      configPagina: plantilla.configPagina || DEFAULT_PAGE_CONFIG,
    }
  }

  async obtenerPlantillaComponentes(id: string, transaction?: EntityManager) {
    const plantilla = await this.plantillaRepositorio.buscarPorID(
      id,
      transaction
    )
    if (!plantilla) {
      throw new PreconditionFailedException(
        'La plantilla del documento no existe o no contiene un estado valido'
      )
    }

    const plantillaDatos: DatosPlantillaDocumentoDto = {
      id: plantilla.id,
      tipo: plantilla.tipoPlantilla,
      nombre: plantilla.nombre,
      sigla: plantilla.sigla,
      estado: plantilla.estado,
      validezLegal: plantilla.validezLegal,
      version: plantilla.version,
      multiplesPara: plantilla.multiplesPara,
      hashDatosPlantilla: plantilla.hashDatosPlantilla,
      componentes: plantilla.componentePlantillaList
        .filter((item) => item.estado === EstadoComponentePlantilla.ACTIVO)
        .map((compPlantilla) => ({
          id: compPlantilla.id,
          config: compPlantilla.config,
          posicion: compPlantilla.posicion,
          componente: {
            idComponente: compPlantilla.idComponente,
            unico: compPlantilla.componente.unico,
            nombre: compPlantilla.componente.nombre,
            etiqueta: compPlantilla.componente.etiqueta,
            valorInicial: compPlantilla.componente.valorInicial,
            valorEjemplo: compPlantilla.componente.valorEjemplo,
            contenidoEJS:
              compPlantilla.componente.componentesEjsList?.find((ejs) => ejs)
                ?.contenido || '',
          },
        })),
      configPagina: plantilla.configPagina,
    }

    return plantillaDatos
  }

  async actualizarPlantilla(
    id: string,
    datos: ActualizarPlantillaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const existePlantilla = await this.plantillaRepositorio.buscarPorID(
      id,
      transaction
    )
    if (!existePlantilla) {
      throw new PreconditionFailedException(
        'La plantilla del documento no existe o no contiene un estado valido'
      )
    }

    if (
      !(
        existePlantilla.estado === EstadoPlantilla.BORRADOR ||
        existePlantilla.estado === EstadoPlantilla.DESPUBLICADO
      )
    ) {
      throw new PreconditionFailedException(
        'No puede realizar cambios mientras la plantilla se encuentre publicada'
      )
    }

    if (
      existePlantilla.estado !== EstadoPlantilla.BORRADOR &&
      datos.sigla &&
      existePlantilla.sigla !== datos.sigla
    ) {
      throw new PreconditionFailedException(
        'La sigla no puede ser modificado posterior a su publicación'
      )
    }

    if (datos.sigla && !regexSiglaPlantilla.test(datos.sigla)) {
      throw new PreconditionFailedException('La sigla no es válido')
    }

    // sanitizar html
    const imagenesHTMLNuevas: string[] = []
    const imagenesHTMLEliminar: string[] = []
    datos.componentes.map((comp) => {
      if (comp.etiqueta === EtiquetaComponente.textoHTML) {
        const textoHTMLConfig = comp.config as TextoHTMLConfig
        const htmlSanitizado = sanitizarTexto(textoHTMLConfig.texto)
        const htmlAntiguo = existePlantilla.componentePlantillaList.find(
          (item) => item.componente.etiqueta === EtiquetaComponente.textoHTML
        )?.config as TextoHTMLConfig
        const { nuevasImagenes, imagenesEliminar, newDataModificado } =
          UtilService.obtenerImagenesEliminadasHTML(
            htmlAntiguo ? htmlAntiguo.texto : '',
            htmlSanitizado
          )
        textoHTMLConfig.texto = newDataModificado
        comp.config = textoHTMLConfig
        imagenesHTMLNuevas.push(...nuevasImagenes)
        imagenesHTMLEliminar.push(...imagenesEliminar)
      }
      if (comp.etiqueta === EtiquetaComponente.piePagina) {
        const textoHTMLConfig = comp.config as ConfigPiePagina
        const htmlSanitizado = sanitizarTexto(textoHTMLConfig.piePagina)
        const htmlAntiguo = existePlantilla.componentePlantillaList.find(
          (item) => item.componente.etiqueta === EtiquetaComponente.piePagina
        )
        const { nuevasImagenes, imagenesEliminar, newDataModificado } =
          UtilService.obtenerImagenesEliminadasHTML(
            htmlAntiguo
              ? (htmlAntiguo.config as ConfigPiePagina).piePagina
              : '',
            htmlSanitizado
          )
        textoHTMLConfig.piePagina = newDataModificado
        comp.config = textoHTMLConfig
        imagenesHTMLNuevas.push(...nuevasImagenes)
        imagenesHTMLEliminar.push(...imagenesEliminar)
      }
      if (comp.etiqueta === EtiquetaComponente.archivoAdjunto) {
        // PONEMOS LA VARIABLE DE CONFIGURACIÓN DE ARCHIVO ADJUNTO
        const configFiles = configPorOrigen()[OrigenUploadFile.FUNCIONARIO]
        comp.config = {
          ...comp.config,
          cantidad:
            !comp.config['cantidad'] ||
            comp.config['cantidad'] > configFiles.cantidadMaximaArchivos
              ? configFiles.cantidadMaximaArchivos
              : comp.config['cantidad'],
          tamanioMaximoBytes: configFiles.tamanioMaximo,
        } as ConfigArchivoAdjunto
      }
    })

    const componentesActuales = existePlantilla.componentePlantillaList
    const nuevosComponentes = this.ordenarComponentesPlantilla(
      datos.componentes
    )

    const componentesCrear = nuevosComponentes.filter(
      (comp) =>
        !componentesActuales.some(
          (c) =>
            `${c.componente.etiqueta}_${c.posicion}` ===
            `${comp.etiqueta}_${comp.posicion}`
        )
    )

    const componentesActivar: Array<
      CrearComponenteDto & { idComponentePlantilla: string }
    > = []

    for (const comp of nuevosComponentes) {
      const existeComponente = componentesActuales.find(
        (c) =>
          `${c.componente.etiqueta}_${c.posicion}` ===
          `${comp.etiqueta}_${comp.posicion}`
      )
      if (existeComponente) {
        componentesActivar.push({
          ...comp,
          idComponentePlantilla: existeComponente.id,
        })
      }
    }

    const nuevosComponentesCodigo = nuevosComponentes.map(
      (comp) => `${comp.etiqueta}_${comp.posicion}`
    )

    const componentesInactivar = existePlantilla.componentePlantillaList
      .filter(
        (compPlantilla) =>
          !nuevosComponentesCodigo.includes(
            `${compPlantilla.componente.etiqueta}_${compPlantilla.posicion}`
          )
      )
      .map((compPlantilla) => compPlantilla.id)

    const componentesPlantilla = [...componentesCrear, ...componentesActivar]

    // #region VALIDACIONES ACTUALIZAR PLANTILLA
    this.validacionesTipoPlantilla(datos.tipo, componentesPlantilla)

    this.verificarComponentes(nuevosComponentes)
    // #endregion

    const op = async (transaction: EntityManager) => {
      // verificamos que no hayan duplicados
      for (const comp of componentesPlantilla) {
        const busquedaComponente =
          await this.componenteRepositorio.buscarComponentePorEtiqueta(
            comp.etiqueta,
            transaction
          )

        if (!busquedaComponente) {
          throw new PreconditionFailedException(Messages.COMPONENTE_NOT_FOUND)
        }

        const existeComponenteDuplicado = nuevosComponentes.find(
          (c) =>
            c.etiqueta === comp.etiqueta &&
            busquedaComponente.unico &&
            c.posicion !== comp.posicion
        )

        if (existeComponenteDuplicado) {
          throw new PreconditionFailedException(
            `El componente ${existeComponenteDuplicado.etiqueta} no puede ser duplicado.`
          )
        }

        this.verificarConfiguracionComponente(
          comp.config,
          comp.etiqueta,
          busquedaComponente.nombre
        )
      }

      for (const data of componentesCrear) {
        const comp =
          await this.componenteRepositorio.buscarComponentePorEtiqueta(
            data.etiqueta,
            transaction
          )
        if (!comp) return
        await this.componentePlantillaRepositorio.crear(
          {
            idComponente: comp.id,
            idPlantilla: existePlantilla.id,
            config: data.config,
            posicion: data.posicion,
          },
          usuarioAuditoria,
          transaction
        )
      }

      for (const data of componentesActivar) {
        await this.componentePlantillaRepositorio.activar(
          String(data.idComponentePlantilla),
          {
            config: data.config,
            posicion: data.posicion,
          },
          usuarioAuditoria,
          transaction
        )
      }

      for (const idComponentePlantilla of componentesInactivar) {
        await this.componentePlantillaRepositorio.inactivar(
          idComponentePlantilla,
          usuarioAuditoria,
          transaction
        )
      }

      const hashDatosPlantilla = this.generarClavePlantilla({
        tipo: existePlantilla.tipoPlantilla,
        nombre: existePlantilla.nombre,
        sigla: existePlantilla.sigla,
        validezLegal: existePlantilla.validezLegal,
        componentes: componentesPlantilla.map((comp) => ({
          etiqueta: comp.etiqueta,
          config: comp.config,
          posicion: comp.posicion,
        })),
        multiplesPara: existePlantilla.multiplesPara,
        configPagina: existePlantilla.configPagina,
      })

      await this.plantillaRepositorio.actualizar(
        id,
        {
          tipo: datos.tipo,
          nombre: datos.nombre,
          ...(existePlantilla.estado === EstadoPlantilla.BORRADOR && {
            sigla: datos.sigla,
          }),
          validezLegal: datos.validezLegal,
          multiplesPara: datos.multiplesPara,
          hashPlantilla: hashDatosPlantilla,
          configPagina: datos.configPagina,
        },
        usuarioAuditoria,
        transaction
      )

      await this.contenidoHtmlServicio.procesarImagenesHTML(
        imagenesHTMLEliminar,
        imagenesHTMLNuevas,
        !(existePlantilla.documentos.length > 0)
      )
    }

    return transaction
      ? await op(transaction)
      : await this.plantillaRepositorio.runTransaction(op)
  }

  async cambiarValidezLegal(idPlantilla: string, usuarioAuditoria: string) {
    const datosPlantilla = await this.obtenerPlantillaPorId(idPlantilla)
    if (!datosPlantilla) {
      throw new NotFoundException('No se encontró la plantilla solicitada')
    }
    const nuevaValidezLegal =
      datosPlantilla.validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL
        ? ParamValidezLegal.FIRMA_DIGITAL
        : ParamValidezLegal.CIUDADANIA_DIGITAL

    const op = async (transaction: EntityManager) => {
      await this.plantillaRepositorio.modificarValidezLegal(
        datosPlantilla.id,
        nuevaValidezLegal,
        usuarioAuditoria,
        transaction
      )
    }
    return await this.plantillaRepositorio.runTransaction(op)
  }

  async despublicar(idPlantilla: string, usuarioAuditoria: string) {
    const existePlantilla =
      await this.plantillaRepositorio.buscarPorID(idPlantilla)

    if (!existePlantilla) {
      throw new PreconditionFailedException(
        `La plantilla no existe o no tiene un estado válido.`
      )
    }

    const op = async (transaction: EntityManager) => {
      return await this.plantillaRepositorio.despublicar(
        idPlantilla,
        usuarioAuditoria,
        transaction
      )
    }

    return await this.plantillaRepositorio.runTransaction(op)
  }

  async publicar(
    idPlantilla: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const existePlantilla = await this.obtenerPlantillaComponentes(
      idPlantilla,
      transaction
    )

    if (!existePlantilla) {
      throw new PreconditionFailedException(
        `La plantilla no existe o no tiene un estado válido.`
      )
    }

    const plantillasEncontradas =
      await this.plantillaRepositorio.buscarPorSigla(
        { sigla: existePlantilla.sigla },
        transaction
      )

    const op = async (transaction: EntityManager) => {
      for (const plantilla of plantillasEncontradas) {
        if (plantilla.id !== idPlantilla) {
          await this.plantillaRepositorio.despublicar(
            plantilla.id,
            usuarioAuditoria,
            transaction
          )
        }
      }

      // VERIFICAMOS QUE LA PLANTILLA TENGA EL COMPONENTE DE FLUJO DE APROBACIÓN
      const compFlujoAprobacion = existePlantilla.componentes.find(
        (comp) =>
          comp.componente.etiqueta === EtiquetaComponente.flujoAprobacion ||
          comp.componente.etiqueta ===
            EtiquetaComponente.flujoAprobacionInvisible
      )

      if (!compFlujoAprobacion) {
        throw new PreconditionFailedException(
          existePlantilla.tipo === ParamTipoPlantilla.INTERNO_MASIVO
            ? Messages.PLANTILLA_NO_TIENE_FLUJO_APROBACION_INVISIBLE
            : Messages.PLANTILLA_NO_TIENE_FLUJO_APROBACION
        )
      }

      this.verificarComponentes(
        existePlantilla.componentes.map((comp) => {
          return {
            etiqueta: comp.componente.etiqueta as EtiquetaComponente,
            posicion: comp.posicion,
            config: comp.config,
          }
        })
      )

      const plantillaVersion =
        await this.plantillaDocumentoRepositorio.buscarPorVersionPlantilla(
          idPlantilla,
          existePlantilla.version
        )

      const hashDatosPlantilla = this.generarClavePlantilla({
        tipo: existePlantilla.tipo,
        nombre: existePlantilla.nombre,
        sigla: existePlantilla.sigla,
        validezLegal: existePlantilla.validezLegal,
        componentes: existePlantilla.componentes
          .sort((a, b) => a.posicion - b.posicion)
          .map((comp) => ({
            etiqueta: comp.componente.etiqueta,
            config: comp.config,
            posicion: comp.posicion,
            contenidoEJS: comp.componente.contenidoEJS,
          })),
        multiplesPara: existePlantilla.multiplesPara,
        configPagina: existePlantilla.configPagina,
      })

      let nuevaVersion = existePlantilla.version
      if (plantillaVersion) {
        if (plantillaVersion.hashDatosPlantilla !== hashDatosPlantilla) {
          nuevaVersion++
        }
      }

      if (plantillaVersion?.version !== nuevaVersion || !plantillaVersion) {
        await this.plantillaDocumentoRepositorio.crear(
          {
            idPlantilla: idPlantilla,
            datosPlantilla: {
              ...existePlantilla,
              version: nuevaVersion,
              hashDatosPlantilla: undefined,
            },
            hashDatosPlantilla: hashDatosPlantilla,
            version: nuevaVersion,
          },
          usuarioAuditoria,
          transaction
        )
      }

      return await this.plantillaRepositorio.publicar(
        idPlantilla,
        nuevaVersion,
        hashDatosPlantilla,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.plantillaRepositorio.runTransaction(op)
  }

  async eliminar(idPlantilla: string) {
    const existePlantilla =
      await this.plantillaRepositorio.buscarPorID(idPlantilla)

    if (!existePlantilla) {
      throw new PreconditionFailedException(Messages.PLANTILLA_NOT_FOUND)
    }

    if (existePlantilla.estado !== EstadoPlantilla.BORRADOR) {
      throw new PreconditionFailedException(Messages.PLANTILLA_NOT_ELIMINABLE)
    }

    const op = async (transaction: EntityManager) => {
      return await this.plantillaRepositorio.eliminar(idPlantilla, transaction)
    }

    return await this.plantillaRepositorio.runTransaction(op)
  }

  async listarComponentes(paginacionQueryDto: PaginacionQueryDto) {
    const todosComponentes =
      await this.componenteRepositorio.listarComponentes(paginacionQueryDto)

    const componentesHabilitados = todosComponentes.filter((comp) => {
      const esCompReferenciaExterna =
        comp.etiqueta === EtiquetaComponente.referenciaExterna

      if (esCompReferenciaExterna && !PlantillasService.estaHabilitado()) {
        return false
      }
      return true
    })

    const componentesValores = componentesHabilitados.map((comp) => {
      if (comp.etiqueta === EtiquetaComponente.archivoAdjunto) {
        const configFiles = configPorOrigen()[OrigenUploadFile.FUNCIONARIO]
        return {
          ...comp,
          configInicial: {
            ...comp.configInicial,
            tamanioMaximoBytes: configFiles.tamanioMaximo,
          },
        }
      }
      return comp
    })

    return componentesValores
  }

  async descargarPlantillaPdf(idPlantilla: string) {
    const datosPlantilla = await this.obtenerPlantillaComponentes(idPlantilla)

    if (!datosPlantilla) {
      throw new PreconditionFailedException(Messages.PLANTILLA_NOT_FOUND)
    }

    if (datosPlantilla.estado === EstadoPlantilla.PUBLICADO) {
      const plantillaPublicada =
        await this.plantillaDocumentoRepositorio.buscarPorVersionPlantilla(
          datosPlantilla.id,
          datosPlantilla.version
        )

      if (!plantillaPublicada) {
        throw new PreconditionFailedException(Messages.PLANTILLA_NOT_FOUND)
      }

      return await this.generarPdfPlantilla(
        true,
        plantillaPublicada.datosPlantilla,
        plantillaPublicada.datosPlantilla.componentes.map((compPlantilla) => ({
          clave: `${compPlantilla.componente.etiqueta}_${compPlantilla.posicion}`,
          valor: compPlantilla.componente.valorEjemplo,
        })),
        false,
        true,
        undefined
      )
    }

    return await this.generarPdfPlantilla(
      true,
      datosPlantilla,
      datosPlantilla.componentes.map((compPlantilla) => ({
        clave: `${compPlantilla.componente.etiqueta}_${compPlantilla.posicion}`,
        valor: compPlantilla.componente.valorEjemplo,
      })),
      false,
      true,
      undefined
    )
  }

  async generarPdfPlantilla(
    valoresEjemplo: boolean,
    plantilla: DatosPlantillaDocumentoDto,
    datosGenerar: Array<{ clave: string; valor: DatoJSON }>,
    documentoTieneCite: boolean,
    marcaDeAgua: boolean,
    nombreArchivo: string | undefined,
    rutaStorage?: string
  ) {
    // Se genera un nombre de archivo por defecto si no se proporciona uno
    nombreArchivo = nombreArchivo || `${uuid()}.pdf`

    const htmlComponentes = await this.generarHTMLPlantilla(
      plantilla,
      datosGenerar,
      documentoTieneCite,
      nombreArchivo,
      valoresEjemplo,
      true
    )

    const ejsTemplate = await FileService.readFile(
      path.resolve(EJS_TEMPLATES_PATH, 'documento/index.ejs'),
      'utf8'
    )
    const cssStyleTag = await this.armarEtiquetaEstilosParaPDF(false)
    const htmlParaPDF = ejs.render(ejsTemplate, {
      datos: htmlComponentes,
      cssStyleTag,
    })

    // Función para crear directorios y verificar existencia de archivos
    const verificarDirectorioArchivo = async (
      folderName: string,
      claveEtiqueta: string
    ) => {
      const folderPath = path.resolve(STORAGE_NFS_PATH_TEMPORAL, folderName)
      await FileService.createDir(folderPath)

      const { name: nombreSinExtension } = path.parse(nombreArchivo)
      const fileName = `${nombreSinExtension}.html`

      const filePath = datosGenerar.find((item) =>
        item.clave.startsWith(claveEtiqueta)
      )
        ? path.resolve(folderPath, fileName)
        : undefined

      const fileExists = filePath
        ? await FileService.existFile(filePath)
        : false
      return { filePath, fileExists }
    }

    // Verificamos las cabeceras y pie de página
    const { filePath: rutaCabecera, fileExists: existFileCabecera } =
      await verificarDirectorioArchivo('cabeceras', EtiquetaComponente.cite)
    const { filePath: rutaFooter, fileExists: existFileFooter } =
      await verificarDirectorioArchivo('footer', EtiquetaComponente.piePagina)

    const pageConfig = plantilla.configPagina || DEFAULT_PAGE_CONFIG

    await PdfService.generarPDF(
      htmlParaPDF,
      existFileCabecera ? rutaCabecera : undefined,
      existFileFooter ? rutaFooter : undefined,
      {
        marginLeft: pageConfig.margenIzquierdo,
        marginRight: pageConfig.margenDerecho,
        marginTop: pageConfig.margenSuperior,
        marginBottom: pageConfig.margenInferior,
      },
      pageConfig.orientacion,
      nombreArchivo,
      pageConfig.tamanio,
      rutaStorage,
      marcaDeAgua,
      this.reporteadorServicio
    )

    // Se elimina los archivos temporales de cabecera y pie de página si existen
    const removeFileIfExists = async (filePath?: string) => {
      if (filePath) {
        try {
          await FileService.removeFile(filePath)
        } catch (err) {
          this.logger.error(err)
        }
      }
    }

    await Promise.all([
      removeFileIfExists(rutaCabecera),
      removeFileIfExists(rutaFooter),
    ])

    return nombreArchivo
  }

  async armarDatosHTMLPlantilla(idPlantilla: string) {
    const datosPlantilla = await this.obtenerPlantillaComponentes(idPlantilla)

    if (!datosPlantilla) {
      throw new PreconditionFailedException(Messages.PLANTILLA_NOT_FOUND)
    }

    if (datosPlantilla.estado === EstadoPlantilla.PUBLICADO) {
      const plantillaPublicada =
        await this.plantillaDocumentoRepositorio.buscarPorVersionPlantilla(
          datosPlantilla.id,
          datosPlantilla.version
        )

      if (!plantillaPublicada) {
        throw new PreconditionFailedException(Messages.PLANTILLA_NOT_FOUND)
      }

      return await this.generarHTMLPlantilla(
        plantillaPublicada.datosPlantilla,
        plantillaPublicada.datosPlantilla.componentes.map((compPlantilla) => ({
          clave: `${compPlantilla.componente.etiqueta}_${compPlantilla.posicion}`,
          valor: compPlantilla.componente.valorEjemplo,
        })),
        false,
        `${idPlantilla}-plantilla`,
        true,
        false
      )
    }

    return await this.generarHTMLPlantilla(
      datosPlantilla,
      datosPlantilla.componentes.map((compPlantilla) => ({
        clave: `${compPlantilla.componente.etiqueta}_${compPlantilla.posicion}`,
        valor: compPlantilla.componente.valorEjemplo,
      })),
      false,
      `${idPlantilla}-plantilla`,
      true,
      false
    )
  }

  async generarHTMLPlantilla(
    plantilla: DatosPlantillaDocumentoDto,
    datosGenerar: Array<{
      clave: string
      valor: DatoJSON
    }>,
    documentoTieneCite: boolean,
    nombreArchivo: string, // idDocumento
    valoresEjemplo: boolean,
    generarPDF: boolean
  ): Promise<string> {
    const datosPorClave = datosGenerar.reduce((prev, curr) => {
      prev[curr.clave] = curr.valor
      return prev
    }, {})

    const datosOrdenados: GenerarPdfItem[] = []
    plantilla.componentes = plantilla.componentes.sort(
      (a, b) => a.posicion - b.posicion
    )
    for (const compPlantilla of plantilla.componentes) {
      if (
        compPlantilla.componente.etiqueta === EtiquetaComponente.clasificacion
      ) {
        const config = compPlantilla.config as ClasificacionConfigType
        if (config.ocultarEnPdf && generarPDF) {
          continue
        }
      }

      if (compPlantilla.componente.etiqueta === EtiquetaComponente.asunto) {
        const config = compPlantilla.config as AsuntoConfigType
        if (config.ocultarEnPdf && generarPDF) {
          continue
        }
      }

      const clave = `${compPlantilla.componente.etiqueta}_${compPlantilla.posicion}`
      let valor = datosPorClave[clave]
      if (valoresEjemplo) {
        valor = compPlantilla.componente.valorEjemplo

        // SI EL COMPONENTE ES DE TIPO TEXTO HTML, EL VALOR DE EJEMPLO SERÁ EL DEFINIDO EN EL CONFIG
        if (
          compPlantilla.componente.etiqueta === EtiquetaComponente.textoHTML
        ) {
          const compConfig = compPlantilla.config as TextoHTMLConfig
          valor.valor = compConfig.texto
        }
      }
      datosOrdenados.push({
        etiqueta: compPlantilla.componente.etiqueta,
        valor,
        posicion: compPlantilla.posicion,
        contenidoEJS: compPlantilla.componente.contenidoEJS,
      })
    }

    let html = ''
    for (const dato of datosOrdenados) {
      if (!dato.contenidoEJS) {
        throw new PreconditionFailedException(
          `No se encontró el template de ${dato.etiqueta}`
        )
      }

      if (dato.etiqueta === EtiquetaComponente.piePagina && !generarPDF) {
        continue
      }

      if (
        generarPDF &&
        ComponentesQueNoSeMuestranEnPDF.includes(
          dato.etiqueta as EtiquetaComponente
        )
      ) {
        continue
      }

      if (
        !generarPDF &&
        documentoTieneCite &&
        ComponentesNoMostrarCuandoElDocumentoTieneCite.includes(
          dato.etiqueta as EtiquetaComponente
        )
      ) {
        continue
      }

      const configuracionTemplate = plantilla.componentes.find(
        (compPlantilla) =>
          compPlantilla.componente.etiqueta === dato.etiqueta &&
          dato.posicion === compPlantilla.posicion
      )

      if (!configuracionTemplate) continue

      const valoresPlantilla = await this.generarDatosPlantilla(
        dato.etiqueta as EtiquetaComponente,
        dato.valor?.valor,
        configuracionTemplate,
        nombreArchivo,
        generarPDF || false
      )

      if (
        (dato.etiqueta !== EtiquetaComponente.cite &&
          dato.etiqueta !== EtiquetaComponente.piePagina) ||
        !generarPDF
      ) {
        // SI NO SE ESTA GENERANDO EL PDF USAMOS EL VALOR DEL ARCHIVO .EJS DEL CITE Y DEL PIE DE PAGINA
        const renderTemplate = await ejs.render(
          dato.contenidoEJS,
          valoresPlantilla
        )

        html += renderTemplate
      }
    }
    return html || '<div>&nbsp;</div>'
  }

  async obtenerTotalPlantillasPorEstado(
    estado: EstadoPlantilla[],
    idsExcluir: string[]
  ) {
    return await this.plantillaRepositorio.obtenerTotalPlantillasPorEstado(
      estado,
      idsExcluir
    )
  }

  private validacionesTipoPlantilla(
    tipoPlantilla: ParamTipoPlantilla,
    componentes: CrearComponenteDto[]
  ) {
    switch (tipoPlantilla) {
      case ParamTipoPlantilla.ANULACION: {
        const componenteAnulacion = componentes.find(
          (comp) => comp.etiqueta === EtiquetaComponente.anulacionDocumento
        )

        if (!componenteAnulacion) {
          throw new PreconditionFailedException(
            `El componente de anulación es requerido para el tipo de plantilla.`
          )
        }
        break
      }
      case ParamTipoPlantilla.INTERNO_MASIVO: {
        const componenteDocumentoMasivo = componentes.find(
          (comp) => comp.etiqueta === EtiquetaComponente.documentoMasivo
        )

        if (!componenteDocumentoMasivo) {
          throw new PreconditionFailedException(
            `El componente "documento masivo" es requerido para el tipo de plantilla.`
          )
        }

        const componenteDerivacionAutomatica = componentes.find(
          (comp) => comp.etiqueta === EtiquetaComponente.derivacionAutomatica
        )
        if (componenteDerivacionAutomatica) {
          throw new PreconditionFailedException(
            `El componente "derivación automática" no se puede agregar a una plantilla de tipo INTERNO MASIVO.`
          )
        }
        break
      }
    }
  }

  private async generarDatosPlantilla(
    etiqueta: EtiquetaComponente,
    valores: any,
    configuracionTemplate: ValorComponentesDto,
    nombreArchivo: string,
    generarPDF: boolean
  ) {
    switch (etiqueta) {
      case EtiquetaComponente.cite: {
        const { valoresCite } = await this.generarCabeceraCite(
          valores,
          configuracionTemplate,
          nombreArchivo,
          generarPDF
        )
        return valoresCite
      }
      case EtiquetaComponente.titulo:
        if (!configuracionTemplate.config) return
        return {
          config: configuracionTemplate.config,
        }
      case EtiquetaComponente.clasificacion:
        return {
          config: configuracionTemplate.config,
          value: valores.item?.nombre || '',
        }
      case EtiquetaComponente.asunto:
        return {
          config: configuracionTemplate.config,
          value: valores || '',
        }
      case EtiquetaComponente.referencia:
        return {
          config: configuracionTemplate.config,
          value: { items: valores?.items, generarPdf: generarPDF },
        }
      case EtiquetaComponente.referenciaExterna:
        return {
          config: configuracionTemplate.config,
          value: {
            items: (valores?.items || []).map((item) => {
              return {
                ...item,
                url: esReferenciaExterna(item.idDocumento)
                  ? `${process.env.URL_FRONTEND}/admin/documentos-externos/${item.idDocumento}`
                  : `${process.env.URL_FRONTEND}/admin/documentos/${item.idDocumento}`,
              }
            }),
            generarPdf: generarPDF,
          },
        }
      case EtiquetaComponente.flujoAprobacion:
        return {
          config: configuracionTemplate.config,
          value: valores,
        }
      case EtiquetaComponente.flujoAprobacionInvisible:
        return {
          config: configuracionTemplate.config,
          value: valores,
        }
      case EtiquetaComponente.derivacionAutomatica: {
        const valorComp = valores as ValorDerivacionAutomatica
        const datosPlantilla = {
          config: configuracionTemplate.config,
          value: {
            derivarA: (valorComp?.derivarA || []).map((derItem) => {
              const nombreCargoAsignado = UtilService.armarNombreCargoAsignado({
                tituloCargo: derItem.destinatario.titulo,
                esInterino: derItem.destinatario.cargoInterino,
              })
              const datosPlantilla = {
                destinatario: {
                  nombre: derItem.destinatario.nombre,
                  cargo: nombreCargoAsignado,
                },
                tipoDerivacion: derItem.tipoDerivacion,
                prioridad: derItem.prioridad || '',
                plazoAtencion: derItem.plazoAtencion
                  ? dayjs(derItem.plazoAtencion).format('YYYY-MM-DD')
                  : 'Sin fecha límite',
                proveido: derItem.proveido,
              }
              return datosPlantilla
            }),
          },
        }
        return datosPlantilla
      }
      case EtiquetaComponente.contenidoHTML:
        return {
          config: configuracionTemplate.config,
          value: valores,
        }
      case EtiquetaComponente.documentoPrincipal:
        return {
          value: valores,
        }
      case EtiquetaComponente.archivoAdjunto:
        return {
          config: configuracionTemplate.config,
          value: { archivos: valores.archivos, generarPdf: generarPDF },
        }
      case EtiquetaComponente.conCopiaArchivo: {
        return {
          value: valores,
        }
      }
      case EtiquetaComponente.saltoPagina:
        return {
          value: {
            saltoPagina: generarPDF ? 'PDF' : 'HTML',
          },
        }
      case EtiquetaComponente.piePagina: {
        const { valorFooter } = await this.generarFooterDocumento(
          configuracionTemplate,
          nombreArchivo,
          generarPDF
        )
        return valorFooter
      }
      case EtiquetaComponente.textoHTML: {
        if (!configuracionTemplate.config) return
        const textoHtmlConfig = configuracionTemplate.config as TextoHTMLConfig
        return {
          config: configuracionTemplate.config,
          value: textoHtmlConfig.editable ? valores : textoHtmlConfig.texto,
        }
      }
      case EtiquetaComponente.listaContactos:
        return {
          config: configuracionTemplate.config,
          value: valores,
        }
      case EtiquetaComponente.anulacionDocumento:
        return {
          config: configuracionTemplate.config,
          value: { items: valores?.items, generarPdf: generarPDF },
        }
      case EtiquetaComponente.documentoMasivo:
        return {
          config: configuracionTemplate.config,
          value: { ...valores, generarPDF },
        }
      case EtiquetaComponente.respuestaCiudadano:
        return {
          config: configuracionTemplate.config,
          value: valores,
        }
      case EtiquetaComponente.formInputOpciones:
        return {
          config: configuracionTemplate.config,
          value: {
            opcionesSeleccionadas: valores?.opcionSeleccionada || [],
          },
        }
      case EtiquetaComponente.formInputLista:
        return {
          config: configuracionTemplate.config,
          value: {
            opcionesSeleccionadas: valores?.opcionSeleccionada || [],
          },
        }
      case EtiquetaComponente.formInputTexto:
        return {
          config: configuracionTemplate.config,
          value: {
            texto: valores,
            label: configuracionTemplate.config['label'],
          },
        }
      case EtiquetaComponente.formInputFecha: {
        const valoresInputFecha: ValorFormInputFecha = valores

        valoresInputFecha.fecha = valoresInputFecha.fecha
          ? dayjs(valoresInputFecha.fecha).format('YYYY-MM-DD')
          : undefined

        valoresInputFecha.fechaInicio = valoresInputFecha.fechaInicio
          ? dayjs(valoresInputFecha.fechaInicio).format('YYYY-MM-DD')
          : undefined

        valoresInputFecha.fechaFin = valoresInputFecha.fechaFin
          ? dayjs(valoresInputFecha.fechaFin).format('YYYY-MM-DD')
          : undefined

        return {
          config: configuracionTemplate.config,
          value: {
            ...valoresInputFecha,
          },
        }
      }
      default:
        return {
          value: {},
        }
    }
  }

  private async generarCabeceraCite(
    valores: ValorCite,
    configuracionTemplate: ValorComponentesDto,
    nombreArchivo: string,
    generarPDF: boolean
  ) {
    const documentoTieneCite = valores.cite !== VALOR_CITE_DOCUMENTO

    const urlSeguimiento = `${UtilService.obtenerUrl(process.env.URL_FRONTEND)}verificar-documento/${valores.codigo}`

    const bufferCodigoQR = await QrService.generateQrCode(
      documentoTieneCite,
      urlSeguimiento
    )
    const codigoQR = `data:image/png;base64,${bufferCodigoQR.toString('base64')}`

    const [ejsTemplate] = await Promise.all([
      FileService.readFile(
        path.resolve(EJS_TEMPLATES_PATH, 'documento/cabecera.ejs'),
        'utf8'
      ),
    ])

    if (!configuracionTemplate.componente.contenidoEJS || !ejsTemplate)
      throw new PreconditionFailedException(
        'No se encontró el template de la cabecera'
      )

    const valoresCabecera = {
      config: configuracionTemplate.config,
      value: {
        cite: valores.cite || VALOR_CITE_DOCUMENTO,
        hojaRuta: valores.hojaRuta || VALOR_CITE_HOJA_RUTA,
        fecha: valores.fecha || VALOR_FECHA,
        codigo: valores.codigo || VALOR_CODIGO,
        codigoQR: codigoQR,
      },
    }

    const datos = await ejs.render(
      configuracionTemplate.componente.contenidoEJS,
      valoresCabecera
    )
    const html = ejs.render(ejsTemplate, { datos })

    // GENERAMOS EL ARCHIVO HTML DE LA CABECERA SOLO SI ES PARA LA VISTA DEL PDF
    if (generarPDF) {
      const { name: nombreSinExtension } = path.parse(nombreArchivo)
      const dirCabecera = path.resolve(
        String(STORAGE_NFS_PATH_TEMPORAL),
        'cabeceras',
        `${nombreSinExtension}.html`
      )
      await FileService.writeFile(dirCabecera, html)
    }
    return { valoresCite: valoresCabecera }
  }

  private async generarFooterDocumento(
    configuracionTemplate: ValorComponentesDto,
    nombreArchivo: string,
    generarPDF: boolean
  ) {
    const [ejsTemplate] = await Promise.all([
      FileService.readFile(
        path.resolve(EJS_TEMPLATES_PATH, 'documento/cabecera.ejs'),
        'utf8'
      ),
    ])

    const cssStyleTag = await this.armarEtiquetaEstilosParaPDF(false)
    const valorFooterHTML = {
      config: configuracionTemplate.config,
      value: {
        piePagina: configuracionTemplate.config['piePagina'] || undefined,
      },
      cssStyleTag,
    }

    const datos = await ejs.render(
      configuracionTemplate.componente.contenidoEJS,
      valorFooterHTML
    )
    const html = ejs.render(ejsTemplate, { datos })

    if (generarPDF) {
      const { name: nombreSinExtension } = path.parse(nombreArchivo)
      const footerPath = path.resolve(
        String(STORAGE_NFS_PATH_TEMPORAL),
        'footer',
        `${nombreSinExtension}.html`
      )
      await FileService.writeFile(footerPath, html)
    }

    return { valorFooter: valorFooterHTML }
  }

  private ordenarComponentesPlantilla(componentes: CrearComponenteDto[]) {
    const nuevosComponentes = componentes
    nuevosComponentes.sort((a, b) => a.posicion - b.posicion)

    const piePaginaIndex = nuevosComponentes.findIndex(
      (comp) => comp.etiqueta === EtiquetaComponente.piePagina
    )

    if (
      piePaginaIndex !== -1 &&
      piePaginaIndex !== nuevosComponentes.length - 1
    ) {
      const piePagina = nuevosComponentes[piePaginaIndex]
      nuevosComponentes.splice(piePaginaIndex, 1)

      // actualizamos la position de los componentes que están después del pie de página
      for (let i = piePaginaIndex; i < nuevosComponentes.length; i++) {
        nuevosComponentes[i].posicion = i
      }

      nuevosComponentes.push({
        ...piePagina,
        posicion: nuevosComponentes.length,
      })
    }

    const compCiteIndex = nuevosComponentes.findIndex(
      (comp) => comp.etiqueta === EtiquetaComponente.cite
    )

    /*/ MOVEMOS A LA POSICIÓN 0 EL COMP. DEL CITE /*/
    if (compCiteIndex !== -1 && compCiteIndex !== 0) {
      const compCite = nuevosComponentes[compCiteIndex]
      nuevosComponentes.splice(compCiteIndex, 1)

      for (let i = 0; i < nuevosComponentes.length; i++) {
        nuevosComponentes[i].posicion = i + 1
      }

      nuevosComponentes.unshift({
        ...compCite,
        posicion: 0,
      })
    }

    return nuevosComponentes
  }

  private verificarComponentes(componentes: CrearComponenteDto[]) {
    // VERIFICAMOS QUE NO EXISTAN COMPONENTES QUE NO PUEDAN CONVIVIR
    const documentoMasivo = componentes.find(
      (comp) => comp.etiqueta === EtiquetaComponente.documentoMasivo
    )

    const flujoDocumento = componentes.find(
      (comp) => comp.etiqueta === EtiquetaComponente.flujoAprobacion
    )

    if (documentoMasivo && flujoDocumento) {
      throw new PreconditionFailedException(
        `El componente "documento masivo" no puede ser agregado a una plantilla con el componente "flujo de aprobación".`
      )
    }

    const anulacionDocumento = componentes.find(
      (comp) => comp.etiqueta === EtiquetaComponente.anulacionDocumento
    )

    if (anulacionDocumento && documentoMasivo) {
      throw new PreconditionFailedException(
        `El componente "documento masivo" no puede ser agregado a una plantilla con el componente "anulación de documento".`
      )
    }

    const referencia = componentes.find(
      (comp) => comp.etiqueta === EtiquetaComponente.referencia
    )

    const referenciaExterna = componentes.find(
      (comp) => comp.etiqueta === EtiquetaComponente.referenciaExterna
    )

    if (referencia && referenciaExterna) {
      throw new PreconditionFailedException(
        `El componente "referencia plantillas" no puede ser agregado a una plantilla con el componente "referencia".`
      )
    }

    const respuestaCiudadano = componentes.find(
      (comp) => comp.etiqueta === EtiquetaComponente.respuestaCiudadano
    )

    const listaContactos = componentes.find(
      (comp) => comp.etiqueta === EtiquetaComponente.listaContactos
    )

    const componentesSeleccionados = [
      anulacionDocumento && 'anulación de documento',
      documentoMasivo && 'documento masivo',
      respuestaCiudadano && 'respuesta al ciudadano',
      listaContactos && 'lista de contactos',
    ].filter(Boolean)

    if (componentesSeleccionados.length > 1) {
      throw new PreconditionFailedException(
        `Los siguientes componentes no pueden estar en la misma plantilla: ${componentesSeleccionados.join(', ')}`
      )
    }
  }

  /**
   * Generamos un hash de la plantilla para identificarla y saber su versión
   * @param datos {CrearPlantillaDto} Datos de la plantilla
   * @returns {string} Hash de la plantilla
   */
  private generarClavePlantilla(datos: DatosGenerarHashPlantilla): string {
    const datosPlantilla: DatosGenerarHashPlantilla = {
      componentes: (datos.componentes || []).sort(
        (a, b) => a.posicion - b.posicion
      ),
      tipo: datos.tipo,
      nombre: datos.nombre,
      sigla: datos.sigla,
      validezLegal: datos.validezLegal,
      multiplesPara: datos.multiplesPara,
      configPagina: datos.configPagina,
    }
    return createHash('sha256')
      .update(JSON.stringify(datosPlantilla))
      .digest('hex')
  }

  /**
   * Verificamos que la configuración de cada componente tenga los que son requeridos
   * @param config Configuración del componente
   * @param etiqueta Etiqueta del componente
   * @param nombre Nombre del componente
   * @private
   */
  private verificarConfiguracionComponente(
    config: ConfigComponenteJSON,
    etiqueta: EtiquetaComponente,
    nombre: string
  ) {
    const nombreComponente = nombre || etiqueta
    switch (etiqueta) {
      case EtiquetaComponente.cite: {
        const configCite = config as ConfigComponenteCite
        if (
          !configCite.cite &&
          !configCite.hojaRuta &&
          !configCite.fecha &&
          !configCite.codigo
        ) {
          throw new PreconditionFailedException(
            `El componente ${nombreComponente} debe contar al menos con item seleccionado`
          )
        }
        break
      }
      case EtiquetaComponente.titulo: {
        const configTitulo = config as ConfigTitulo
        if (!configTitulo.titulo || configTitulo.titulo?.trim().length === 0) {
          throw new PreconditionFailedException(
            `El componente ${nombreComponente} debe tener un titulo.`
          )
        }
        break
      }
      case EtiquetaComponente.flujoAprobacion:
      case EtiquetaComponente.flujoAprobacionInvisible: {
        const configFlujoAprobacion = config as ConfigFlujoAprobacionType
        if (
          !configFlujoAprobacion.de &&
          !configFlujoAprobacion.para &&
          !configFlujoAprobacion.via
        ) {
          throw new PreconditionFailedException(
            `El componente ${nombreComponente} debe tener un flujo de aprobación.`
          )
        }
        break
      }
      case EtiquetaComponente.archivoAdjunto: {
        const configArchivoAdjunto = config as ConfigArchivoAdjunto
        if (
          !configArchivoAdjunto.cantidad ||
          configArchivoAdjunto.cantidad < 1
        ) {
          throw new PreconditionFailedException(
            `El componente ${nombreComponente} debe tener una cantidad superior o igual a 1.`
          )
        }
        break
      }
      case EtiquetaComponente.textoHTML: {
        const configTextoHTML = config as TextoHTMLConfig
        if (
          !configTextoHTML.texto ||
          configTextoHTML.texto.trim().length === 0
        ) {
          throw new PreconditionFailedException(
            `El componente ${nombreComponente} debe tener un texto`
          )
        }
        break
      }
      case EtiquetaComponente.documentoMasivo: {
        const configDocumentoMasivo = config as ConfiguracionDocumentoMasivoType
        if (!configDocumentoMasivo.para) {
          throw new PreconditionFailedException(
            `El componente ${nombreComponente} debe tener contar con el campo para seleccionado.`
          )
        }
        break
      }
      case EtiquetaComponente.formInputOpciones: {
        const configOpciones = config as ConfigFormInputOpciones
        if (!configOpciones.opciones || !configOpciones.opciones.length) {
          throw new PreconditionFailedException(
            `El componente "${nombreComponente}" requiere opciones habilitadas  
             para seleccionar una de ellas.`
          )
        }
        break
      }
      case EtiquetaComponente.formInputLista: {
        const configLista = config as ConfigFormInputLista
        if (!configLista.opciones || !configLista.opciones.length) {
          throw new PreconditionFailedException(
            `El componente "${nombreComponente}" requiere opciones habilitadas  
             para seleccionar una de ellas.`
          )
        }
        break
      }
      case EtiquetaComponente.formInputTexto: {
        const configTexto = config as ConfigFormInputTexto
        if (!configTexto.tipo) {
          throw new PreconditionFailedException(
            `Debe seleccionar el tipo del ${nombreComponente}.`
          )
        }
        break
      }
      case EtiquetaComponente.formInputFecha: {
        const configFecha = config as ConfigFormInputFecha
        if (!configFecha.tipo) {
          throw new PreconditionFailedException(
            `Debe seleccionar el tipo del ${nombreComponente}.`
          )
        }
        break
      }
    }
  }

  private async armarEtiquetaEstilosParaPDF(conMarcaAgua: boolean) {
    if (!this.globalStyleTag) {
      const stylesPath = path.resolve(PUBLIC_PATH, 'styles.css')
      const estiloGlobal = await FileService.readFile(stylesPath)
      this.globalStyleTag = estiloGlobal
    }

    const estilos = conMarcaAgua
      ? `
          <style>${this.globalStyleTag}</style>
          <style>${this.watermarkStyleTag}</style>
        `
      : `<style>${this.globalStyleTag}</style>`

    return estilos
  }
}
