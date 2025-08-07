import { Module } from '@nestjs/common'
import { RevisionDocService } from './service'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Revision, RevisionDoc } from './entity'
import { RevisionDocRepository, RevisionRepository } from './repository'

@Module({
  imports: [TypeOrmModule.forFeature([Revision, RevisionDoc])],
  exports: [RevisionDocService],
  controllers: [],
  providers: [RevisionDocService, RevisionDocRepository, RevisionRepository],
})
export class RevisionDocModule {}
