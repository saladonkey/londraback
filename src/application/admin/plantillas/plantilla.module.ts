import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Componente, ComponentePlantilla, Plantilla } from './entity'
import { PlantillaController } from './controller'
import { PlantillaService } from './service'
import { PlantillaRepository } from './repository'
import { ParametroModule } from '../../parametricas/parametro.module'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import { ComponentePlantillaRepository } from './repository/componente_plantilla.repository'
import { ComponenteRepository } from './repository/componente.repository'
import { ReferenciaDocRepository } from '../../correspondencia/documentos/repository'
import { ConfigModule } from '@nestjs/config'
import { PlantillaDocumentoRepository } from '../../correspondencia/documentos/repository/plantilla-documento.repository'
import { ComponentesEjs } from './entity'
import { ContenidoHtmlService } from '../../componentes/contenido-html/contenido-html.service'
import { ReporteadorModule } from '../../../core/external-services/reporteador/reporteador.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Plantilla,
      Componente,
      ComponentePlantilla,
      ComponentesEjs,
    ]),
    ParametroModule,
    UsuarioModule,
    ConfigModule,
    ReporteadorModule,
  ],
  exports: [PlantillaService],
  controllers: [PlantillaController],
  providers: [
    PlantillaService,
    PlantillaRepository,
    ComponentePlantillaRepository,
    ComponenteRepository,
    ReferenciaDocRepository,
    PlantillaDocumentoRepository,
    ContenidoHtmlService,
  ],
})
export class PlantillaModule {}
