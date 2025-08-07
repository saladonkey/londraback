import { Module } from '@nestjs/common'
import { AuthorizationConfigModule } from './authorization/authorization.module'
import { DataBaseModule } from './database/database.module'
import { CacheManagerModule } from './cache-manager/cacheManager.module'

@Module({
  imports: [DataBaseModule, AuthorizationConfigModule, CacheManagerModule],
})
export class ConfigCoreModule {}
