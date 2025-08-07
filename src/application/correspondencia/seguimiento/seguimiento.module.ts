import { Module } from '@nestjs/common'
import { SeguimientoController } from './controller'
import {
  SeguimientoDocumentoService,
  SeguimientoHojaRutaService,
} from './services'
import { EntidadModule } from '../../admin/entidades/entidad.module'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import { HojaRutaModule } from '../hojas-ruta/hoja-ruta.module'
import { DerivacionModulo } from '../derivaciones/derivacion.module'
import { BandejaHojaRutaModule } from '../bandeja-hojas-ruta/bandeja-hoja-ruta.module'
import { ComponenteModule } from '../../componentes/componente.module'
import { HttpModule } from '@nestjs/axios'
import { RevisionDocModule } from '../revisiones-doc/revision-doc.module'
import { AprobacionFirmaModulo } from '../aprobaciones-firmas/aprobacion-firma.module'
import { BandejaDocumentoModule } from '../bandeja-documentos/bandeja-documento.module'

@Module({
  imports: [
    EntidadModule,
    UsuarioModule,
    HojaRutaModule,
    DerivacionModulo,
    BandejaHojaRutaModule,
    ComponenteModule,
    HttpModule,
    RevisionDocModule,
    AprobacionFirmaModulo,
    BandejaDocumentoModule,
  ],
  exports: [],
  controllers: [SeguimientoController],
  providers: [SeguimientoHojaRutaService, SeguimientoDocumentoService],
})
export class SeguimientoModule {}
