import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { VerificacionDocumentoController } from './controller'
import { DocumentoModule } from '../documentos/documento.module'
import { VerificacionDocumentoService } from './service/verificacion-documentos.service'
import { DocumentoRepository } from '../documentos/repository'
import { FirmaAprobDocumentoRepository } from '../aprobaciones-firmas/repository'
import { AprobacionDocumentoService } from '../../aprobacion-documento/service/aprobacion-documento.service'
import { AprobacionDocumentoRepository } from '../../aprobacion-documento/repository/aprobacion-documento.repository'
import { AprobacionCiudadaniaModule } from '../../../core/external-services/iop/aprobaciones-ciudadania/aprobacion-ciudadania.module'
import { HttpModule } from '@nestjs/axios'

@Module({
  imports: [
    TypeOrmModule.forFeature([]),
    ConfigModule,
    DocumentoModule,
    AprobacionCiudadaniaModule,
    HttpModule,
  ],
  exports: [],
  controllers: [VerificacionDocumentoController],
  providers: [
    VerificacionDocumentoService,
    DocumentoRepository,
    FirmaAprobDocumentoRepository,
    AprobacionDocumentoService,
    AprobacionDocumentoRepository,
  ],
})
export class VerificacionDocumentoModule {}
