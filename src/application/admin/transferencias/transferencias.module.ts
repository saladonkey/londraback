import { forwardRef, Module } from '@nestjs/common'
import { TransferenciasController } from './controller'

import { TransferenciaService } from './service/transfrencias.service'
import { ParticipanteHojaRutaRepository } from '../../correspondencia/hojas-ruta/repository'
import { HojaRutaModule } from '../../correspondencia/hojas-ruta/hoja-ruta.module'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import { DerivacionModulo } from '../../correspondencia/derivaciones/derivacion.module'
import { BandejaHojaRutaModule } from '../../correspondencia/bandeja-hojas-ruta/bandeja-hoja-ruta.module'
import { TransferenciasRepository } from './repository/transferencias.repository'
import { DocumentoModule } from '../../correspondencia/documentos/documento.module'
import { RevisionDocModule } from '../../correspondencia/revisiones-doc/revision-doc.module'

@Module({
  imports: [
    HojaRutaModule,
    UsuarioModule,
    DerivacionModulo,
    forwardRef(() => BandejaHojaRutaModule),
    DocumentoModule,
    RevisionDocModule,
  ],
  exports: [TransferenciaService],
  controllers: [TransferenciasController],
  providers: [
    TransferenciaService,
    ParticipanteHojaRutaRepository,
    TransferenciasRepository,
  ],
})
export class TransferenciaModule {}
