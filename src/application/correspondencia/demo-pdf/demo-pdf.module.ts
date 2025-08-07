import { Module } from '@nestjs/common'
import { DemoPDFController } from './demo-pdf.controller'
import { DemoPDFService } from './demo.pdf.service'
import { ReporteadorModule } from '../../../core/external-services/reporteador/reporteador.module'

@Module({
  imports: [ReporteadorModule],
  controllers: [DemoPDFController],
  providers: [DemoPDFService],
  exports: [],
})
export class DemoPDFModule {}
