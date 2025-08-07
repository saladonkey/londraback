import { Module } from '@nestjs/common'
import { CompartidosController } from './controller'
import { CompartirDocumentoService, CompartirHojaRutaService } from './service'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AccesoDocumento, AccesoHojaRuta } from './entity'
import {
  AccesoDocumentoRepository,
  AccesoHojaRutaRepository,
} from './repository'
import { ConfigDocRepository } from '../correspondencia/documentos/repository'
import { CargoService } from '../admin/cargos/service'
import {
  CargoRepository,
  ConsultaCargoRepository,
} from '../admin/cargos/repository'

@Module({
  imports: [TypeOrmModule.forFeature([AccesoDocumento, AccesoHojaRuta])],
  exports: [CompartirHojaRutaService, CompartirDocumentoService],
  controllers: [CompartidosController],
  providers: [
    CompartirDocumentoService,
    AccesoDocumentoRepository,
    CompartirHojaRutaService,
    AccesoHojaRutaRepository,
    ConfigDocRepository,
    CargoService,
    CargoRepository,
    ConsultaCargoRepository,
  ],
})
export class CompartidosModule {}
