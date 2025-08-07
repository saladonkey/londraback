import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Regional } from './entity'
import { RegionalController } from './controller'
import { RegionalService } from './service'
import { RegionalRepository } from './repository'
import { GestorCorrespondenciaModule } from '../gestores-correspondencia/gestor-correspondencia.module'
import { ParametroModule } from '../../parametricas/parametro.module'
@Module({
  imports: [
    TypeOrmModule.forFeature([Regional]),
    ConfigModule,
    GestorCorrespondenciaModule,
    ParametroModule,
  ],
  exports: [RegionalService],
  controllers: [RegionalController],
  providers: [RegionalService, RegionalRepository],
})
export class RegionalModule {}
