import path from 'path'
import { BaseException, LoggerService } from '../../logger'

const logger = LoggerService.getInstance()

export const ejecutarTareas = async (files: string[]) => {
  for (const filePath of files) {
    const originalPath = path.resolve(process.cwd(), filePath)
    const fileImport = await import(originalPath)
    if (fileImport.default) {
      const relativePath = originalPath.replace(process.cwd(), '').substring(1)
      process.stdout.write(
        `\n[\x1b[36mweb-session\x1b[0m]\x1b[36m ${relativePath}\x1b[0m\n`
      )
      await fileImport
        .default()
        .then(() =>
          process.stdout.write(
            `\n[\x1b[32mweb-session\x1b[0m] ${relativePath} \x1b[32msuccess\x1b[0m\n\n`
          )
        )
        .catch((err: Error) => {
          const errorInfo = new BaseException(err, {
            modulo: 'web-session',
          })
          logger.error(errorInfo)
          process.stdout.write(
            `\n[\x1b[31mweb-session\x1b[0m] ${relativePath} \x1b[31mfailed\x1b[0m ${err.toString()}\n\n`
          )
          process.exit(1)
        })
    }
  }
}
