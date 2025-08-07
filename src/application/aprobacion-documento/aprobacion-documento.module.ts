import { Module } from '@nestjs/common'
import { AprobacionDocumentoController } from './controller/aprobacion-documento.controller'
import { AprobacionDocumentoService } from './service/aprobacion-documento.service'
import { AprobacionDocumentoRepository } from './repository/aprobacion-documento.repository'
import { AprobacionCiudadaniaModule } from '../../core/external-services/iop/aprobaciones-ciudadania/aprobacion-ciudadania.module'
import { ConfigModule } from '@nestjs/config'

@Module({
  imports: [AprobacionCiudadaniaModule, ConfigModule],
  exports: [AprobacionDocumentoService, AprobacionDocumentoRepository],
  controllers: [AprobacionDocumentoController],
  providers: [AprobacionDocumentoService, AprobacionDocumentoRepository],
})
export class AprobacionDocumentoModule {}
