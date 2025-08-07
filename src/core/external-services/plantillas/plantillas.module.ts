import { Module } from '@nestjs/common'
import { PlantillasService } from './plantillas.service'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { HttpModule } from '@nestjs/axios'

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        baseURL: configService.get('PLANTILLAS_URL'),
        headers: {
          authorization: `Bearer ${configService.get('PLANTILLAS_TOKEN')}`,
        },
      }),
    }),
  ],
  providers: [PlantillasService],
  exports: [PlantillasService],
})
export class PlantillasModule {}
