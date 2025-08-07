import { Module, forwardRef } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { VentanillaController } from './controller'
import { VentanillaService } from './service'
import { VentanillaRepository } from './repository'
import { Ventanilla } from './entity'
import { RegionalModule } from '../regionales/regional.module'
import { EntidadModule } from '../entidades/entidad.module'
import { EntidadRepository } from '../entidades/repository'
@Module({
  imports: [
    TypeOrmModule.forFeature([Ventanilla]),
    ConfigModule,
    RegionalModule,
    forwardRef(() => EntidadModule),
  ],
  exports: [VentanillaService],
  controllers: [VentanillaController],
  providers: [VentanillaService, VentanillaRepository, EntidadRepository],
})
export class VentanillaModule {}
