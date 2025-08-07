import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { BaseRepository } from '../../../common/base'
import { Destinatario } from '../../admin/destinatarios/entity'
import { FiltroListaHojasRutaNidoDto } from '../dto'
import { SolicitudesExternasEntrada } from '../../correspondencia/documentos/entity'

@Injectable()
export class ApiExternoNidoLondrasRepository extends BaseRepository<Destinatario> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Destinatario)
  }

  async listarHojasRutaNido(filtro: FiltroListaHojasRutaNidoDto) {
    const { gestion, mes, remitente, citeHojaRuta, saltar, limite } = filtro
    const repo = this.dataSource.getRepository(SolicitudesExternasEntrada)

    const query = repo
      .createQueryBuilder('solicitudesExternasEntrada')
      .select([
        'solicitudesExternasEntrada.id',
        'solicitudesExternasEntrada.idTransaccion',
        'solicitudesExternasEntrada.datosRecibidos',
        'solicitudesExternasEntrada.datosRespuesta',
        'solicitudesExternasEntrada.citeHR',
        'solicitudesExternasEntrada.remitente',
        'solicitudesExternasEntrada.origenEntrada',
        'solicitudesExternasEntrada.fechaCreacion',
        'solicitudesExternasEntrada.estaCon',
      ])
      .where('solicitudesExternasEntrada.citeHR IS NOT NULL')
      .take(limite)
      .skip(saltar)

    if (mes) {
      // BUSCAMOS POR EL MES DE LA FECHA DE CREACIÓN
      query.andWhere(
        'EXTRACT(MONTH FROM solicitudesExternasEntrada.fechaCreacion) = :mes',
        {
          mes: mes,
        }
      )
    }

    if (gestion) {
      // BUSCAMOS POR EL ANIO DE LA FECHA DE CREACIÓN
      query.andWhere(
        'EXTRACT(YEAR FROM solicitudesExternasEntrada.fechaCreacion) = :gestion',
        {
          gestion,
        }
      )
    }

    if (remitente) {
      query.andWhere('solicitudesExternasEntrada.remitente ILIKE :remitente', {
        remitente: `%${remitente}%`,
      })
    }

    if (citeHojaRuta) {
      query.andWhere('solicitudesExternasEntrada.citeHR = :citeHojaRuta', {
        citeHojaRuta: citeHojaRuta,
      })
    }

    return await query.getManyAndCount()
  }
}
