import { Module } from '@nestjs/common'
import { MensajeriaModule } from './mensajeria/mensajeria.module'
import { IopModule } from './iop/iop.module'
import { iopEntidadesServiceModule } from './entidades/entidades.module'
import { AprobacionCiudadaniaModule } from './iop/aprobaciones-ciudadania/aprobacion-ciudadania.module'
import { FirmaDigitalModule } from './firma-digital/firma-digital.module'
import { PlantillasModule } from './plantillas/plantillas.module'
import { NidoLondrasModule } from './nido-londras/nido-londras.module'
import { ReporteadorModule } from './reporteador/reporteador.module'

@Module({
  imports: [
    MensajeriaModule,
    IopModule,
    iopEntidadesServiceModule,
    AprobacionCiudadaniaModule,
    FirmaDigitalModule,
    PlantillasModule,
    NidoLondrasModule,
    ReporteadorModule,
  ],
  providers: [],
  exports: [
    MensajeriaModule,
    IopModule,
    iopEntidadesServiceModule,
    AprobacionCiudadaniaModule,
    FirmaDigitalModule,
    PlantillasModule,
    NidoLondrasModule,
  ],
})
export class ExternalServicesModule {}
