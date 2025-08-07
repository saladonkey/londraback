import { BaseService } from '../../../../common/base'
import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { ReferenciaDocExternoRepository } from '../repository'
import { EntityManager } from 'typeorm'
import { desarmarIdDocumentoExterno } from '../../../componentes/referencia-externa/utilitarios'
import { PlantillasService } from '../../../../core/external-services/plantillas/plantillas.service'
import { ReferenciaDocExterno } from '../entity'
import dayjs from 'dayjs'
import { SistemasExternosEnum } from '../../../../common/constants'

@Injectable()
export class ReferenciaDocExternoService extends BaseService {
  constructor(
    @Inject(ReferenciaDocExternoRepository)
    private referenciaDocExternoRepositorio: ReferenciaDocExternoRepository,
    private plantillasServicio: PlantillasService
  ) {
    super()
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.referenciaDocExternoRepositorio.runTransaction(op)
  }

  async obtenerDocumento(
    idDocumentoExterno: string,
    citeExterno: string | undefined,
    ciAuditoria: string
  ) {
    const docExterno = await this.buscarDocumento(
      idDocumentoExterno,
      citeExterno
    )
    const datosServicioExterno =
      await this.plantillasServicio.obtenerDatosDocumento({
        cite: docExterno.citeDocumentoExterno,
        ci: ciAuditoria,
      })

    return {
      datosConsulta: {
        id: docExterno.idDocumentoExterno,
        asunto: docExterno.asuntoDocumentoExterno,
        cite: docExterno.citeDocumentoExterno,
        fecha: dayjs(docExterno.fechaDocumentoExterno).format('DD/MM/YYYY'),
        idDocumentoExterno: `${docExterno.sistema}-${docExterno.idDocumentoExterno}`,
      },
      datosDocumento: datosServicioExterno,
    }
  }

  async buscarDocumento(
    idDocumentoExterno: string,
    citeExterno?: string
  ): Promise<ReferenciaDocExterno> {
    const { idOriginal, sistema } =
      desarmarIdDocumentoExterno(idDocumentoExterno)
    const docExterno =
      await this.referenciaDocExternoRepositorio.getDatosDocExterno({
        idDocumentoExterno: idOriginal,
        sistema: sistema,
      })

    if (!docExterno) {
      if (citeExterno) {
        const datosDesdeServicio =
          await this.plantillasServicio.buscarDocumento({
            cite: citeExterno,
          })

        if (!datosDesdeServicio) {
          throw new PreconditionFailedException(
            'El documento solicitado no existe o ha sido eliminado'
          )
        }

        return {
          citeDocumentoExterno: datosDesdeServicio.cite,
          asuntoDocumentoExterno: datosDesdeServicio.asunto,
          fechaDocumentoExterno: dayjs(
            datosDesdeServicio.fecha,
            'DD/MM/YYYY'
          ).toDate(),
          sistema: SistemasExternosEnum.PLANTILLAS,
        } as ReferenciaDocExterno
      }
      throw new PreconditionFailedException(
        'El documento solicitado no existe o ha sido eliminado'
      )
    }

    return docExterno
  }
}
