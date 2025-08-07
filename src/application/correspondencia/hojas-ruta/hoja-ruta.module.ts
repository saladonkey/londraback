import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { HojaRutaService, ParticipanteHojaRutaService } from './service'
import {
  AgrupacionHojaRuta,
  HojaRuta,
  HojaRutaDocumento,
  ParticipanteHojaRuta,
  ReferenciaHojaRuta,
  RespuestaSolicitud,
} from './entity'
import {
  AgrupacionHojaRutaRepository,
  HojaRutaDocumentoRepository,
  HojaRutaRepository,
  ParticipanteHojaRutaRepository,
  ReferenciaHojaRutaRepository,
} from './repository'
import { DocumentoModule } from '../documentos/documento.module'
import { ConsultasHojaRutaService } from './service/consultas-hoja-ruta.service'
import { ParametroModule } from '../../parametricas/parametro.module'
import { RespuestaSolicitudRepository } from './repository/respuesta-solicitud.repository'
import { UsuarioInternoModule } from '../../admin/usuarios-internos/usuario-interno.module'
import { UsuarioModule } from '../../../core/usuario/usuario.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AgrupacionHojaRuta,
      HojaRutaDocumento,
      HojaRuta,
      ParticipanteHojaRuta,
      ReferenciaHojaRuta,
      RespuestaSolicitud,
    ]),
    DocumentoModule,
    ParametroModule,
    UsuarioInternoModule,
    UsuarioModule,
  ],
  exports: [
    HojaRutaService,
    ConsultasHojaRutaService,
    ParticipanteHojaRutaService,
  ],
  controllers: [],
  providers: [
    HojaRutaService,
    ConsultasHojaRutaService,
    ParticipanteHojaRutaService,
    AgrupacionHojaRutaRepository,
    HojaRutaDocumentoRepository,
    HojaRutaRepository,
    ParticipanteHojaRutaRepository,
    ReferenciaHojaRutaRepository,
    RespuestaSolicitudRepository,
  ],
})
export class HojaRutaModule {}
