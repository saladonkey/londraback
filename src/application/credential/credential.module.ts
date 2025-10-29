import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { CredentialCommand } from './command/credential.command'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { CredencialService } from './service/credencial.service'
import { EntidadModule } from '../admin/entidades/entidad.module'
import { InitializeCommand } from './command/initialize.command'

@Module({
  providers: [
    JwtService,
    ConfigService,
    CredentialCommand,
    InitializeCommand,
    CredencialService,
  ],
  imports: [TypeOrmModule.forFeature([]), EntidadModule],
  exports: [],
  controllers: [],
})
export class CredentialModule {}
