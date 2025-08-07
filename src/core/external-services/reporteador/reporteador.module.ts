import { HttpModule } from '@nestjs/axios'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { Module } from '@nestjs/common'
import { ReporteadorService } from './reporteador.service'

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        baseURL: configService.get('REPORTEADOR_URL'),
        headers: {
          authorization: `Bearer ${configService.get('REPORTEADOR_TOKEN')}`,
        },
      }),
    }),
  ],
  providers: [ReporteadorService, ConfigService],
  exports: [ReporteadorService],
})
export class ReporteadorModule {}
