import { HttpModule } from '@nestjs/axios'
import { Test, TestingModule } from '@nestjs/testing'
import { CiudadaniaService } from './ciudadania.service'

describe('CiudadaniaService', () => {
  let service: CiudadaniaService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CiudadaniaService],
      imports: [HttpModule],
    }).compile()

    service = module.get<CiudadaniaService>(CiudadaniaService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })
})
