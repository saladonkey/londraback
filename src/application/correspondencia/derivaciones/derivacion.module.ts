import { Module } from '@nestjs/common'
import { DerivacionService } from './service'
import { DerivacionRepository } from './repository'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Derivacion } from './entity'
import { HojaRutaModule } from '../hojas-ruta/hoja-ruta.module'
import { GestorCiteModulo } from '../gestor-cites/gestor-cite.module'
import { DocumentoModule } from '../documentos/documento.module'
import { OrganismoModule } from '../../admin/organismos/organismo.module'
import { ComponenteModule } from '../../componentes/componente.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([Derivacion]),
    HojaRutaModule,
    GestorCiteModulo,
    DocumentoModule,
    OrganismoModule,
    ComponenteModule,
  ],
  exports: [DerivacionService],
  controllers: [],
  providers: [DerivacionService, DerivacionRepository],
})
export class DerivacionModulo {}
