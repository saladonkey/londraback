import { diskStorage, memoryStorage } from 'multer'
import { HttpException, HttpStatus } from '@nestjs/common'
import { STORAGE_NFS_PATH_TEMPORAL } from '../../../common/constants'
import { nombreArchivoUID } from '../utils/subir-archivo.utils'

const limits = {
  fileSize: 1024 * 1024 * Number(process.env.LIMIT_FILE_SIZE_MB || 30), // 30 MB en bytes
}

export const MulterOptions = {
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.mimetype.match(/\/(pdf)$/)) {
      cb(null, true)
    } else {
      cb(
        new HttpException(
          'Sólo se permiten archivos PDF',
          HttpStatus.BAD_REQUEST
        ),
        false
      )
    }
  },
  storage: diskStorage({
    destination: STORAGE_NFS_PATH_TEMPORAL,
    filename: nombreArchivoUID,
  }),
  limits,
}

export const MemoryOptions = {
  storage: memoryStorage(),
  limits,
}
