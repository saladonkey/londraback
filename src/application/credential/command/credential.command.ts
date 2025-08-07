import { JwtService } from '@nestjs/jwt'
import { LoggerService } from '../../../core/logger'
import { Command, CommandRunner } from 'nest-commander'
import { ConfigService } from '@nestjs/config'
import { randomBytes } from 'crypto'
import dayjs from 'dayjs'
import {
  JWT_ISSUER,
  JWT_AUDIENCE_SISTEMAS_EXTERNOS,
  SistemasExternosEnum,
} from '../../../common/constants'
import { COLOR } from '../../../core/logger/constants'
import { CredencialService } from '../service/credencial.service'

const logger = LoggerService.getInstance()

@Command({
  name: 'token',
  description: 'external applications',
})
export class CredentialCommand extends CommandRunner {
  protected logger = LoggerService.getInstance()

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly credencialService: CredencialService
  ) {
    super()
  }

  /**
   * npm run command token plantillas 30/01/2030
   * @param params
   */
  async run(params: string[]): Promise<void> {
    if (!params[0] && !params[1]) {
      throw new Error(
        `\n\n${COLOR.RED}Comando inválido.${COLOR.RESET} Ejemplo: npm run command token <nombre_sistema> <fecha_expiración>\n\n`
      )
    }

    const sistema = params[0] as SistemasExternosEnum
    const fechaExpiracion = params[1] as string
    if (!Array.from(Object.values(SistemasExternosEnum)).includes(sistema)) {
      throw new Error(
        `\n\n${COLOR.RED}El nombre del sistema no es válido.${COLOR.RESET} Valores permitidos: ${Object.values(SistemasExternosEnum).join(', ')}\n\n`
      )
    }

    const FORMATO_FECHA = 'DD/MM/YYYY'
    if (!dayjs(fechaExpiracion, FORMATO_FECHA, true).isValid()) {
      throw new Error(
        `\n\n${COLOR.RED}La fecha no tiene el formato correcto.${COLOR.RESET} Formato: DD/MM/YYYY\n\n`
      )
    }

    const jti = randomBytes(16).toString('hex')

    const idEntidadCero =
      await this.credencialService.obtenerIdGoboBoParaEntidadCero()
    const payload = {
      scope: sistema,
      jti,
      id: idEntidadCero,
    }
    const expiresInSeconds = Math.floor(
      dayjs(params[1], 'DD/MM/YYYY').endOf('day').diff(dayjs(), 'seconds') // ⬅️ Convertimos a segundos
    )

    const token = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: expiresInSeconds > 0 ? expiresInSeconds : 1, // ⬅️ Asegurar que sea > 0
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE_SISTEMAS_EXTERNOS[sistema],
    })

    logger.info(`TOKEN JWT creado exitosamente:`)

    process.stdout.write(`\n\n${token}\n\n`)

    await Promise.resolve(1)
  }
}
