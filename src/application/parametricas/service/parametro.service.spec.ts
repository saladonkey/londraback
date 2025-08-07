import { Test, TestingModule } from '@nestjs/testing'
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto'
import { ParametroRepository } from '../repository'
import { ParametroService } from './parametro.service'
import { TextService } from '../../../common/lib/text.service'
import { CrearParametroDto } from '../dto'
import { ConsultaParametroRepository } from '../repository/consulta'
import { ConsultaParametroService } from './consulta'

const resParametro = {
  id: '1e9215f2-47cd-45e4-a593-4289413503e0',
  codigo: 'COD-1',
  nombre: 'CODIGO 1',
  grupo: 'COD',
}

describe('ParametroService', () => {
  let service: ParametroService
  let consultaService: ConsultaParametroService
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ParametroService,
        ConsultaParametroService,
        {
          provide: ParametroRepository,
          useValue: {
            crear: jest.fn(() => resParametro),
          },
        },
        {
          provide: ConsultaParametroRepository,
          useValue: {
            listar: jest.fn(() => [[resParametro], 1]),
            listarPorGrupo: jest.fn(() => [resParametro]),
            buscarCodigo: jest.fn(() => null),
          },
        },
      ],
    }).compile()

    service = module.get<ParametroService>(ParametroService)
    consultaService = module.get<ConsultaParametroService>(
      ConsultaParametroService
    )
  })

  it('[listar] Debería obtener la lista de parametros', async () => {
    const paginacion = new PaginacionQueryDto()
    const parametros = await consultaService.listar(paginacion)

    expect(parametros).toBeInstanceOf(Array)
    expect(parametros.length).toEqual(2)
  })

  it('[listarPorGrupo] Debería obtener la lista de parametros por grupo', async () => {
    const grupo = 'TD'
    const parametros = await consultaService.listarPorGrupo(grupo)
    expect(parametros).toBeInstanceOf(Array)
  })

  it('[crear] Debería crear un nuevo parámetro', async () => {
    const parametro = new CrearParametroDto()
    parametro.codigo = resParametro.codigo
    parametro.nombre = resParametro.nombre
    parametro.grupo = resParametro.grupo
    parametro.descripcion = 'descripcion'

    const usuarioAuditoria = TextService.generateUuid()
    const result = await service.crear(parametro, usuarioAuditoria)
    expect(result).toBeDefined()
    expect(result.codigo).toEqual(parametro.codigo)
  })
})
