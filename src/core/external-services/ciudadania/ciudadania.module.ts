import { HttpModule } from '@nestjs/axios'
import { CiudadaniaService } from './ciudadania.service'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { Module } from '@nestjs/common'

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        baseURL: configService.get('IOP_CIUDADANIA_URL'),
        headers: {
          Authorization: `Bearer ${configService.get('IOP_CIUDADANIA_TOKEN')}`,
        },
      }),
    }),
  ],
  providers: [CiudadaniaService, ConfigService],
  exports: [CiudadaniaService],
})
export class CiudadaniaModule {}
