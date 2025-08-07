import { Module } from '@nestjs/common'
import { GestorCiteService } from './service'
import { TypeOrmModule } from '@nestjs/typeorm'
import {
  CiteDocumento,
  CiteHojaRuta,
  CorrelativoDocumento,
  CorrelativoHojaRuta,
} from './entity'
import {
  CiteDocumentoRepository,
  CiteHojaRutaRepository,
  CorrelativoDocumentoRepository,
  CorrelativoHojaRutaRepository,
} from './repository'
import { EntidadModule } from '../../admin/entidades/entidad.module'
import { OrganismoModule } from '../../admin/organismos/organismo.module'
import { PlantillaModule } from '../../admin/plantillas/plantilla.module'
import { RegionalModule } from '../../admin/regionales/regional.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CiteDocumento,
      CorrelativoDocumento,
      CiteHojaRuta,
      CorrelativoHojaRuta,
    ]),
    EntidadModule,
    OrganismoModule,
    PlantillaModule,
    RegionalModule,
  ],
  exports: [GestorCiteService],
  controllers: [],
  providers: [
    GestorCiteService,
    CiteDocumentoRepository,
    CorrelativoDocumentoRepository,
    CiteHojaRutaRepository,
    CorrelativoHojaRutaRepository,
  ],
})
export class GestorCiteModulo {}
