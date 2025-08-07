import { HttpModule } from '@nestjs/axios'
import { IopEntidadesService } from './entidades.service'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { Module } from '@nestjs/common'

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        baseURL: configService.get('IOP_ENTIDADES'),
      }),
    }),
  ],
  providers: [IopEntidadesService, ConfigService],
  exports: [IopEntidadesService],
})
export class iopEntidadesServiceModule {}
