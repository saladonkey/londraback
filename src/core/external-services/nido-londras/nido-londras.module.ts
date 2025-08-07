import { HttpModule } from '@nestjs/axios'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { Module } from '@nestjs/common'
import { NidoLondrasService } from './nido-londras.service'

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        baseURL: configService.get('NIDO_LONDRAS_URL'),
        headers: {
          authorization: `Bearer ${configService.get('NIDO_LONDRAS_TOKEN')}`,
        },
      }),
    }),
  ],
  providers: [NidoLondrasService, ConfigService],
  exports: [NidoLondrasService],
})
export class NidoLondrasModule {}
