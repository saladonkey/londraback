import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { AgrupacionHojaRuta } from '../entity'

@Injectable()
export class AgrupacionHojaRutaRepository extends BaseRepository<AgrupacionHojaRuta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, AgrupacionHojaRuta)
  }

  async crear(
    datos: Partial<AgrupacionHojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new AgrupacionHojaRuta({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarHojaRutaAgrupada(
    idHojaRutaAgrupada: string,
    transaction?: EntityManager
  ) {
    return await this.dbBuscarRegistro(
      {
        where: { idHojaRutaFinalizada: idHojaRutaAgrupada },
        relations: [
          'hojaRutaFinalizada',
          'hojaRutaFinalizada.cite',
          'hojaRuta',
          'hojaRuta.cite',
        ],
      },
      transaction
    )
  }

  async listarAgrupacionesPorHojaRuta(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(AgrupacionHojaRuta)
      : this.dataSource.getRepository(AgrupacionHojaRuta)

    const query = repo
      .createQueryBuilder('agrupacionHojaRuta')
      .leftJoinAndSelect(
        'agrupacionHojaRuta.hojaRutaFinalizada',
        'hojaRutaFinalizada'
      )
      .leftJoinAndSelect('hojaRutaFinalizada.cite', 'citeHR')
      .select([
        'agrupacionHojaRuta.idHojaRutaFinalizada',
        'agrupacionHojaRuta.id',
        'agrupacionHojaRuta.fechaCreacion',
        'hojaRutaFinalizada.id',
        'citeHR.cite',
      ])
      .where('agrupacionHojaRuta.idHojaRuta = :idHojaRuta', { idHojaRuta })

    return await query.getMany()
  }
}
