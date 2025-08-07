import { RolEnum } from '../../../../core/authorization/rol.enum'

export enum EntidadEstado {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum TipoInstancia {
  NACIONAL = 'NACIONAL',
  REGIONAL = 'REGIONAL',
}

export const casbinRulesRegional = [
  [
    RolEnum.ADMINISTRADOR_ENTIDAD,
    '/admin/regionales',
    'read|create|update',
    'frontend',
  ],
  [RolEnum.ADMINISTRADOR_ENTIDAD, '/api/admin/regional', 'GET|POST', 'backend'],
  [
    RolEnum.ADMINISTRADOR_ENTIDAD,
    '/api/admin/regional/:id/inactivacion',
    'PATCH',
    'backend',
  ],
  [
    RolEnum.ADMINISTRADOR_ENTIDAD,
    '/api/admin/regional/:id',
    'PATCH',
    'backend',
  ],
  [
    RolEnum.ADMINISTRADOR_ENTIDAD,
    '/api/admin/regional/:id/activacion',
    'PATCH',
    'backend',
  ],
]
