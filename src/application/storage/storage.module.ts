import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { StorageService, StorageCronService } from './service'
import { StorageController } from './controller'
import { BullModule } from '@nestjs/bullmq'
import { WorkersEnum } from '../../common/constants'
import { StorageRepository } from './reposittory/storage.repository'

@Module({
  imports: [
    ConfigModule,
    BullModule.registerQueue({
      name: WorkersEnum.CRONJOB,
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
  ],
  exports: [StorageCronService],
  controllers: [StorageController],
  providers: [StorageService, StorageCronService, StorageRepository],
})
export class StorageModule {}
