import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { CiudadanoEntidad } from './entity'
import { CiudadanoEntidadService } from './service'
import { CiudadanoEntidadRepository } from './repository/ciudadano-entidad.repository'

@Module({
  imports: [TypeOrmModule.forFeature([CiudadanoEntidad])],
  exports: [CiudadanoEntidadService],
  controllers: [],
  providers: [CiudadanoEntidadService, CiudadanoEntidadRepository],
})
export class CiudadanoEntidadModule {}
