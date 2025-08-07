import { Module } from '@nestjs/common'
import { PublicoController } from './controller/publico.controller'
import { EntidadModule } from '../admin/entidades/entidad.module'

@Module({
  controllers: [PublicoController],
  imports: [EntidadModule],
})
export class PublicoModule {}
