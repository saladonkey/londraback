import { forwardRef, Module } from '@nestjs/common'
import { BandejaHojaRutaController } from './controller'
import {
  BandejaHojaRutaService,
  VerificaAccesoHojaRutaService,
} from './service'
import { DocumentoModule } from '../documentos/documento.module'
import { HojaRutaModule } from '../hojas-ruta/hoja-ruta.module'
import { DerivacionModulo } from '../derivaciones/derivacion.module'
import { GestorCiteModulo } from '../gestor-cites/gestor-cite.module'
import { PermisoDerivacionModule } from '../../admin/permisos-derivacion/permiso-derivacion.module'
import { PlantillaModule } from '../../admin/plantillas/plantilla.module'
import { CargoModule } from '../../admin/cargos/cargo.module'
import { UsuarioInternoModule } from '../../admin/usuarios-internos/usuario-interno.module'
import { VentanillaModule } from '../../admin/ventanillas/ventanilla.module'
import { GestorCorrespondenciaModule } from '../../admin/gestores-correspondencia/gestor-correspondencia.module'
import { ParametroModule } from '../../parametricas/parametro.module'
import { TransferenciaModule } from '../../admin/transferencias/transferencias.module'
import { OrganismoModule } from '../../admin/organismos/organismo.module'
import { HttpModule } from '@nestjs/axios'
import { EtiquetasModule } from '../etiquetas/etiquetas.module'
import { CompartidosModule } from '../../compartidos/compartidos.module'
import { NidoLondrasModule } from '../../../core/external-services/nido-londras/nido-londras.module'

@Module({
  imports: [
    DocumentoModule,
    HojaRutaModule,
    DerivacionModulo,
    GestorCiteModulo,
    PermisoDerivacionModule,
    PlantillaModule,
    forwardRef(() => CargoModule),
    UsuarioInternoModule,
    VentanillaModule,
    GestorCorrespondenciaModule,
    ParametroModule,
    forwardRef(() => TransferenciaModule),
    OrganismoModule,
    HttpModule,
    EtiquetasModule,
    CompartidosModule,
    NidoLondrasModule,
  ],
  exports: [BandejaHojaRutaService, VerificaAccesoHojaRutaService],
  controllers: [BandejaHojaRutaController],
  providers: [BandejaHojaRutaService, VerificaAccesoHojaRutaService],
})
export class BandejaHojaRutaModule {}
