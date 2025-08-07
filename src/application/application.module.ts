import { Module } from '@nestjs/common'
import { AdminModule } from './admin/admin.module'
import { StorageModule } from './storage/storage.module'
import { ComponenteModule } from './componentes/componente.module'
import { ApiExternoNidoLondrasModule } from './api-externo-nido-londras/api-externo-nido-londras.module'
import { CorrespondenciaModule } from './correspondencia/correspondencia.module'
import { ParametroModule } from './parametricas/parametro.module'
import { DashboardModule } from './dashboard/dashboard.module'
import { CredentialModule } from './credential/credential.module'
import { PublicoModule } from './publico/publico.module'
import { CompartidosModule } from './compartidos/compartidos.module'
import { ApiExternoPlantillasModule } from './api-externo-plantillas/api-externo-plantillas.module'

@Module({
  imports: [
    AdminModule,
    ApiExternoNidoLondrasModule,
    ApiExternoPlantillasModule,
    ComponenteModule,
    CorrespondenciaModule,
    ParametroModule,
    StorageModule,
    DashboardModule,
    CredentialModule,
    PublicoModule,
    CompartidosModule,
  ],
})
export class ApplicationModule {}
