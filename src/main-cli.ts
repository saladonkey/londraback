import 'dotenv/config'
import { CommandFactory } from 'nest-commander'
import { AppModule } from './app.module'
import { LoggerService } from './core/logger'
const logger = LoggerService.getInstance()

async function bootstrap() {
  await CommandFactory.run(AppModule, ['warn', 'error'])
}

bootstrap()
  .then(() => {
    logger.info('Comando ejecutado.')
    process.exit(0)
  })
  .catch((err) => {
    logger.error('El servidor no pudo iniciar el comando.', err)
    process.exit(1)
  })
  .finally(() => {
    logger.info('finalizado.')
    return
  })
