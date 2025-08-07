import { Module } from '@nestjs/common'
import { FirmaDigitalService } from './firma-digital.service'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { HttpModule } from '@nestjs/axios'

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        baseURL: configService.get('URL_FIRMA_DIGITAL'),
      }),
    }),
  ],
  providers: [FirmaDigitalService],
  exports: [FirmaDigitalService],
})
export class FirmaDigitalModule {}
