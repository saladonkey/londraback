import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { CiteHojaRuta } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { HojaRuta } from '../../hojas-ruta/entity'

@Injectable()
export class CiteHojaRutaRepository extends BaseRepository<CiteHojaRuta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, CiteHojaRuta)
  }

  async guardarCite(
    datos: {
      cite: string
      copia: boolean
    },
    usuarioAuditoria: string,
    transaccion?: EntityManager
  ) {
    const cite: QueryDeepPartialEntity<CiteHojaRuta> = new CiteHojaRuta({
      cite: datos.cite,
      copia: datos.copia,
      usuarioCreacion: usuarioAuditoria,
    })

    return await this.dbCrearRegistro(cite, transaccion)
  }

  async verificaSiTieneCite(idHojaRuta: string, transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(HojaRuta)
      .createQueryBuilder('hojaRuta')
      .select(['hojaRuta.id', 'hojaRuta.idCite'])
      .where('hojaRuta.idCite IS NOT NULL')
      .andWhere('hojaRuta.id = :idHojaRuta', { idHojaRuta })
      .getExists()
  }
}
