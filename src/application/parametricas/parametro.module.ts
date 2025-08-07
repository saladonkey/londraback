import { Module } from '@nestjs/common'
import {
  ParametroController,
  ParametroValidacionController,
} from './controller'
import {
  ParametroService,
  ParametroValidacionService,
  ProveidoService,
} from './service'
import { TypeOrmModule } from '@nestjs/typeorm'
import {
  ParametroRepository,
  ParametroValidacionRepository,
} from './repository'
import { Parametro, ParametroValidacion, Proveido } from './entity'
import {
  ConsultaParametroService,
  ConsultaParametroValidacionService,
  ConsultaProveidoService,
} from './service/consulta'
import {
  ConsultaParametroRepository,
  ConsultaParametroValidacionRepository,
  ConsultaProveidoRepository,
} from './repository/consulta'
import { ProveidoController } from './controller/proveido.controller'

@Module({
  controllers: [
    ParametroController,
    ParametroValidacionController,
    ProveidoController,
  ],
  providers: [
    ParametroService,
    ParametroValidacionService,
    ParametroRepository,
    ParametroValidacionRepository,
    ConsultaParametroValidacionService,
    ConsultaParametroValidacionRepository,
    ConsultaProveidoService,
    ProveidoService,
    ConsultaProveidoService,
    ConsultaProveidoRepository,
    ConsultaParametroRepository,
    ConsultaParametroService,
  ],
  exports: [ParametroService],
  imports: [
    TypeOrmModule.forFeature([Parametro, ParametroValidacion, Proveido]),
  ],
})
export class ParametroModule {}
