import { Command, CommandRunner, Option } from 'nest-commander'
import { plainToClass } from 'class-transformer'
import { validate, ValidationError } from 'class-validator'
import { LoggerService } from '../../../core/logger'
import { COLOR } from '../../../core/logger/constants'
import {
  ConfiguracionInicialDto,
  CrearEntidadConfigDto,
  CrearUsuarioAdminEntidadDto,
} from '../../admin/entidades/dto'
import { EntidadService } from '../../admin/entidades/service'
import {
  EntidadInitializeDto,
  AdministradorInitializeDto,
} from '../dto/initialize.dto'
import { USUARIO_SISTEMA } from '../../../common/constants'

const logger = LoggerService.getInstance()

interface CommandOptions {
  entidad?: string
  administrador?: string
}

@Command({
  name: 'initialize',
  description:
    'Inicializar el sistema con datos de la entidad y el usuario administrador',
})
export class InitializeCommand extends CommandRunner {
  protected logger = LoggerService.getInstance()

  constructor(private readonly entidadService: EntidadService) {
    super()
  }

  @Option({
    flags: '-e, --entidad <entidad>',
    required: true,
  })
  parseEntidad(value: string): string {
    return value
  }

  @Option({
    flags: '-a, --administrador <administrador>',
    required: true,
  })
  parseAdministrador(value: string): string {
    return value
  }

  async run(params: string[], options: CommandOptions): Promise<void> {
    if (!options.entidad || !options.administrador) {
      throw new Error(`\n\n${COLOR.RED}Comando inválido.${COLOR.RESET} `)
    }

    let entidadData: EntidadInitializeDto
    let administradorData: AdministradorInitializeDto

    try {
      // Parsear datos de entidad
      const plainEntidadData = JSON.parse(options.entidad)
      entidadData = plainToClass(EntidadInitializeDto, plainEntidadData)
      logger.info('📋 Datos JSON de entidad recibidos y transformados')

      // Parsear datos de administrador
      const plainAdministradorData = JSON.parse(options.administrador)
      administradorData = plainToClass(
        AdministradorInitializeDto,
        plainAdministradorData
      )
      logger.info('📋 Datos JSON de administrador recibidos y transformados')
    } catch (parseError) {
      throw new Error(
        `\n\n${COLOR.RED}Error: Formato JSON inválido${COLOR.RESET}\nError: ${parseError.message}\n\n`
      )
    }

    // Validar DTO de entidad
    const entidadValidationErrors = await validate(entidadData, {
      whitelist: true,
      forbidNonWhitelisted: true,
    })

    if (entidadValidationErrors.length > 0) {
      const message = this.formatValidationErrors(entidadValidationErrors)
      throw new Error(
        `\n\n${COLOR.RED}Error de validación de datos de entidad:${COLOR.RESET}\n${message}\n\n`
      )
    }
    logger.info('✅ Validación de datos de entidad exitosa')

    // Validar DTO de administrador
    const administradorValidationErrors = await validate(administradorData, {
      whitelist: true,
      forbidNonWhitelisted: true,
    })

    if (administradorValidationErrors.length > 0) {
      const message = this.formatValidationErrors(administradorValidationErrors)
      throw new Error(
        `\n\n${COLOR.RED}Error de validación de datos de administrador:${COLOR.RESET}\n${message}\n\n`
      )
    }
    logger.info('✅ Validación de datos de administrador exitosa')

    try {
      logger.info('🚀 Iniciando inicialización del sistema...')

      const entidadExistente =
        await this.entidadService.buscarEntidadConfigurada()
      if (entidadExistente) {
        logger.warn(`⚠️  El sistema ya está inicializado`)
        logger.info(
          `   Entidad: ${entidadExistente.nombre} (${entidadExistente.sigla})`
        )
        return
      }

      // Mapear datos para el DTO de configuración inicial
      const configuracionDto: ConfiguracionInicialDto = {
        entidad: {
          idEntidad: entidadData.idEntidad,
          tipo: entidadData.tipo,
          colorTema: entidadData.colorTema || 'purple',
        } as CrearEntidadConfigDto,
        administrador: {
          correoElectronico: administradorData.correoElectronico,
          persona: {
            nroDocumento: administradorData.nroDocumento,
            tipoDocumento: administradorData.tipoDocumento,
            nombres: administradorData.nombres,
            primerApellido: administradorData.primerApellido,
            segundoApellido: administradorData.segundoApellido,
            fechaNacimiento: administradorData.fechaNacimiento,
            genero: administradorData.genero,
            telefono: administradorData.telefono,
          },
        } as CrearUsuarioAdminEntidadDto,
      }

      logger.info('📄 Creando entidad y usuario administrador...')

      const resultado = await this.entidadService.crearEntidadConfig(
        configuracionDto,
        USUARIO_SISTEMA,
        false
      )

      logger.info(
        `\n✅ ${COLOR.GREEN}¡Inicialización completada exitosamente!${COLOR.RESET}`
      )
      logger.info(`📦 Entidad creada con ID: ${resultado.entidad.id}`)
      logger.info(
        `👤 Usuario administrador creado con ID: ${resultado.usuario}`
      )
      logger.info(`📧 Correo: ${administradorData.correoElectronico}`)
      logger.info(
        `🆔 Documento: ${administradorData.tipoDocumento} ${administradorData.nroDocumento}`
      )
      logger.info(
        `👥 Nombre: ${administradorData.nombres} ${
          administradorData.primerApellido || ''
        } ${administradorData.segundoApellido || ''}`.trim()
      )
      logger.info(
        `🎨 Color tema: ${entidadData.colorTema || 'No especificado'}`
      )
      logger.info(
        `\n🎉 ${COLOR.GREEN}El sistema está listo para usar${COLOR.RESET}\n`
      )
    } catch (error) {
      logger.error(`❌ Error en la inicialización: ${error.message}`)

      if (error.message.includes('ENTIDAD_ALREADY_EXISTS')) {
        logger.info('💡 El sistema ya ha sido configurado previamente')
      } else if (error.message.includes('ENTIDAD_NOT_FOUND')) {
        logger.info('💡 Verifique que el ID de entidad en gob.bo sea válido')
      }

      throw new Error(
        `\n\n${COLOR.RED}La inicialización falló:${COLOR.RESET} ${error.message}\n\n`
      )
    }
  }

  /**
   * Formatea los errores de validación de manera legible
   */
  private formatValidationErrors(errors: ValidationError[]): string {
    return errors
      .map((error) => {
        if (error.constraints) {
          return `${error.property}: ${Object.values(error.constraints).join(',\n ')}`
        }
        // Manejo de errores anidados
        if (error.children && error.children.length > 0) {
          const childErrors = this.formatValidationErrors(error.children)
          return `${error.property} -> ${childErrors}`
        }
        return `${error.property}: Error de validación desconocido`
      })
      .join('; ')
  }
}
