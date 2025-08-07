import { MigrationInterface, QueryRunner } from 'typeorm'
import { FileService } from '../../src/common/lib/file.service'
import {
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
  STORAGE_NFS_PATH_TEMPORAL,
  STORAGE_NFS_PATH_LOGO_ENTIDAD,
  STORAGE_NFS_PATH_FOTO_PERFIL,
  STORAGE_NFS_PATH_IMAGE_HTML,
} from '../../src/common/constants'
import { resolve } from 'path'

export class VerificarPathDocumentos1708552595308
  implements MigrationInterface
{
  private async verificarCrearCarpeta(path: string) {
    const existeCarpeta = await FileService.existDirectory(path)
    if (!existeCarpeta) {
      await FileService.createDir(path)
    }
  }

  public async up(): Promise<void> {
    await this.verificarCrearCarpeta(STORAGE_NFS_PATH_ADJUNTOS)
    await this.verificarCrearCarpeta(STORAGE_NFS_PATH_DOCUMENTOS)
    await this.verificarCrearCarpeta(STORAGE_NFS_PATH_IMAGE_HTML)
    await this.verificarCrearCarpeta(STORAGE_NFS_PATH_TEMPORAL)
    await this.verificarCrearCarpeta(STORAGE_NFS_PATH_LOGO_ENTIDAD)
    await this.verificarCrearCarpeta(STORAGE_NFS_PATH_FOTO_PERFIL)
    await this.verificarCrearCarpeta(
      resolve(STORAGE_NFS_PATH_TEMPORAL, 'cabeceras')
    )
    await this.verificarCrearCarpeta(
      resolve(STORAGE_NFS_PATH_TEMPORAL, 'footer')
    )
    await this.verificarCrearCarpeta(
      resolve(STORAGE_NFS_PATH_TEMPORAL, 'documentos')
    )
  }

  // eslint-disable-next-line
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
