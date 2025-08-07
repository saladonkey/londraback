import { Module } from '@nestjs/common'
import { DashboardService } from './service'
import { DashboardController } from './controller'
import { UsuarioInternoModule } from '../admin/usuarios-internos/usuario-interno.module'
import { VentanillaModule } from '../admin/ventanillas/ventanilla.module'
import { PlantillaModule } from '../admin/plantillas/plantilla.module'
import { HojaRutaModule } from '../correspondencia/hojas-ruta/hoja-ruta.module'
import { DocumentoModule } from '../correspondencia/documentos/documento.module'
import { DerivacionModulo } from '../correspondencia/derivaciones/derivacion.module'
import { SolicitudesExternasSalidaRepository } from '../correspondencia/documentos/repository/solicitudes-externas-salida.repository'

@Module({
  imports: [
    UsuarioInternoModule,
    VentanillaModule,
    PlantillaModule,
    HojaRutaModule,
    DocumentoModule,
    DerivacionModulo,
  ],
  exports: [],
  controllers: [DashboardController],
  providers: [DashboardService, SolicitudesExternasSalidaRepository],
})
export class DashboardModule {}
