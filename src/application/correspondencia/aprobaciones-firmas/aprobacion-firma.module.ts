import { Module, forwardRef } from '@nestjs/common'
import { AprobacionFirmaService } from './service'
import {
  FirmaAprobArchivoAdjuntoRepository,
  FirmaAprobDocumentoRepository,
} from './repository'
import { TypeOrmModule } from '@nestjs/typeorm'
import { FirmaAprobArchivoAdjunto, FirmaAprobDocumento } from './entity'
import { DocumentoModule } from '../documentos/documento.module'
import { ParticipanteDocRepository } from '../documentos/repository'

@Module({
  imports: [
    TypeOrmModule.forFeature([FirmaAprobArchivoAdjunto, FirmaAprobDocumento]),
    forwardRef(() => DocumentoModule),
  ],
  exports: [
    AprobacionFirmaService,
    FirmaAprobDocumentoRepository,
    FirmaAprobArchivoAdjuntoRepository,
  ],
  providers: [
    AprobacionFirmaService,
    FirmaAprobArchivoAdjuntoRepository,
    FirmaAprobDocumentoRepository,
    ParticipanteDocRepository,
  ],
})
export class AprobacionFirmaModulo {}
