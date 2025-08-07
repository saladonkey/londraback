import {
  SuccessResponseDto,
  SuccessResponseNidoDto,
} from '../dto/success-response.dto'
import { applyDecorators } from '@nestjs/common'
import {
  ApiOperation,
  ApiExtraModels,
  ApiOkResponse,
  getSchemaPath,
  ApiHeader,
  ApiHeaderOptions,
  ApiBearerAuth,
} from '@nestjs/swagger'
import { Messages } from '../constants/response-messages'
import { IdRolEnum, RolEnum } from '../../core/authorization/rol.enum'
import {
  CodigosRespuestaLondraEnum,
  InfoCodigosRespuestaLondra,
} from '../constants'

const rolesStr = Object.keys(IdRolEnum)
  .map((rolName) => `${IdRolEnum[rolName]}=${RolEnum[rolName]}`)
  .join(',<br/> ')

const apiHeaderOptions: ApiHeaderOptions = {
  name: 'Rol',
  description: `<strong>Rol actual:</strong> Este valor también se puede enviar por medio de una cookie (Ej: rol=4).<br/><br/> ${rolesStr}`,
  example: '4',
  required: false,
  enum: IdRolEnum,
}

export function getEnumKeyByValue<T extends Record<string, string>>(
  enumObj: T,
  value: string
): string | undefined {
  return Object.entries(enumObj).find(([, val]) => val === value)?.[0]
}

export function describeEnumWithKeyAndInfo<T extends Record<string, string>>(
  enumObj: T,
  info: Record<string, string>,
  filtroCodigos: CodigosRespuestaLondraEnum[]
): string {
  return Object.entries(info)
    .filter(([codigo]) =>
      filtroCodigos.includes(codigo as CodigosRespuestaLondraEnum)
    )
    .map(([valor, descripcion]) => {
      const key = getEnumKeyByValue(enumObj, valor)
      return `<b>${valor}</b> (${key}): ${descripcion}`
    })
    .join('</br>')
}

export const ApiDocSuccessList = (Descripcion = '', ModelDTO: any) => {
  return applyDecorators(
    ApiOperation({ summary: Descripcion }),
    ApiExtraModels(ModelDTO),
    ApiHeader(apiHeaderOptions),
    ApiOkResponse({
      schema: {
        properties: {
          finalizado: {
            type: 'boolean',
            example: true,
          },
          mensaje: {
            type: 'string',
            example: Messages.SUCCESS_LIST,
          },
          datos: {
            type: 'object',
            properties: {
              total: {
                type: 'number',
                example: 1,
              },
              filas: {
                type: 'array',
                items: { $ref: getSchemaPath(ModelDTO) },
              },
            },
          },
        },
      },
    })
  )
}

export const ApiDocSuccessCreate = (Descripcion = '', ModelDTO: any) => {
  return applyDecorators(
    ApiOperation({ summary: Descripcion }),
    ApiExtraModels(SuccessResponseDto),
    ApiExtraModels(ModelDTO),
    ApiHeader(apiHeaderOptions),
    ApiOkResponse({
      schema: {
        properties: {
          finalizado: {
            type: 'boolean',
            example: true,
          },
          mensaje: {
            type: 'string',
            example: Messages.SUCCESS_CREATE,
          },
          datos: {
            $ref: getSchemaPath(ModelDTO),
          },
        },
      },
    })
  )
}

export const ApiDocSuccessUpdate = (Descripcion = '') => {
  return applyDecorators(
    ApiOperation({ summary: Descripcion }),
    ApiExtraModels(SuccessResponseDto),
    ApiHeader(apiHeaderOptions),
    ApiOkResponse({
      schema: {
        properties: {
          finalizado: {
            type: 'boolean',
            example: true,
          },
          mensaje: {
            type: 'string',
            example: Messages.SUCCESS_UPDATE,
          },
        },
      },
    })
  )
}

export const ApiDocSuccessDelete = (Descripcion = '') => {
  return applyDecorators(
    ApiOperation({ summary: Descripcion }),
    ApiExtraModels(SuccessResponseDto),
    ApiHeader(apiHeaderOptions),
    ApiOkResponse({
      schema: {
        properties: {
          finalizado: {
            type: 'boolean',
            example: true,
          },
          mensaje: {
            type: 'string',
            example: Messages.SUCCESS_DELETE,
          },
        },
      },
    })
  )
}

export const ApiDocSuccess = (Descripcion = '', ModelDTO?: any) => {
  if (ModelDTO) {
    return applyDecorators(
      ApiOperation({ summary: Descripcion }),
      ApiExtraModels(SuccessResponseDto),
      ApiExtraModels(ModelDTO),
      ApiHeader(apiHeaderOptions),
      ApiOkResponse({
        schema: {
          properties: {
            finalizado: {
              type: 'boolean',
              example: true,
            },
            mensaje: {
              type: 'string',
              example: Messages.SUCCESS_DEFAULT,
            },
            datos: {
              $ref: getSchemaPath(ModelDTO),
            },
          },
        },
      })
    )
  }
  return applyDecorators(
    ApiOperation({ summary: Descripcion }),
    ApiExtraModels(SuccessResponseDto),
    ApiHeader(apiHeaderOptions),
    ApiOkResponse({
      schema: {
        properties: {
          finalizado: {
            type: 'boolean',
            example: true,
          },
          mensaje: {
            type: 'string',
            example: Messages.SUCCESS_DEFAULT,
          },
        },
      },
    })
  )
}

const codigosRespuestaGenericos = [
  CodigosRespuestaLondraEnum.ERROR_INTERNO,
  CodigosRespuestaLondraEnum.ERROR_TIMEOUT,
  CodigosRespuestaLondraEnum.ERROR_TOKEN_INVALIDO,
  CodigosRespuestaLondraEnum.ERROR_VALIDACION,
]

export const ApiDocSuccessArray = (Descripcion = '', ModelDTO?: any) => {
  if (ModelDTO) {
    return applyDecorators(
      ApiOperation({ summary: Descripcion }),
      ApiExtraModels(SuccessResponseDto),
      ApiExtraModels(ModelDTO),
      ApiHeader(apiHeaderOptions),
      ApiOkResponse({
        schema: {
          properties: {
            finalizado: {
              type: 'boolean',
              example: true,
            },
            mensaje: {
              type: 'string',
              example: Messages.SUCCESS_DEFAULT,
            },
            datos: {
              type: 'array',
              items: { $ref: getSchemaPath(ModelDTO) },
            },
          },
        },
      })
    )
  }
  return applyDecorators(
    ApiOperation({ summary: Descripcion }),
    ApiExtraModels(SuccessResponseDto),
    ApiHeader(apiHeaderOptions),
    ApiOkResponse({
      schema: {
        properties: {
          finalizado: {
            type: 'boolean',
            example: true,
          },
          mensaje: {
            type: 'string',
            example: Messages.SUCCESS_DEFAULT,
          },
        },
      },
    })
  )
}

export const ApiDocSuccessNido = (
  Descripcion = '',
  codigos: CodigosRespuestaLondraEnum[],
  ModelDTO?: any
) => {
  const todosCodigosRespuestaPosibles = codigos.concat(
    codigosRespuestaGenericos
  )
  return applyDecorators(
    ApiOperation({ description: Descripcion }),
    ApiExtraModels(SuccessResponseNidoDto),
    ApiBearerAuth(),
    ApiExtraModels(ModelDTO || {}),
    ApiOkResponse({
      schema: {
        allOf: [
          { $ref: getSchemaPath(SuccessResponseNidoDto) },
          {
            properties: {
              codigoRespuesta: {
                type: 'string',
                enum: todosCodigosRespuestaPosibles,
                example: CodigosRespuestaLondraEnum.SOLICITUD_RECEPCIONADA,
                description: describeEnumWithKeyAndInfo(
                  CodigosRespuestaLondraEnum,
                  InfoCodigosRespuestaLondra,
                  todosCodigosRespuestaPosibles
                ),
              },
              mensaje: {
                type: 'string',
                example:
                  InfoCodigosRespuestaLondra[
                    CodigosRespuestaLondraEnum.SOLICITUD_RECEPCIONADA
                  ],
              },
              ...(ModelDTO ? { datos: { $ref: getSchemaPath(ModelDTO) } } : {}),
            },
          },
        ],
      },
    })
  )
}

export const ApiDocSuccessListNido = (
  Descripcion = '',
  codigos: CodigosRespuestaLondraEnum[],
  ModelDTO?: any
) => {
  const todosCodigosRespuestaPosibles = codigos.concat(
    codigosRespuestaGenericos
  )
  return applyDecorators(
    ApiOperation({ description: Descripcion }),
    ApiBearerAuth(),
    ApiExtraModels(ModelDTO || {}),
    ApiOkResponse({
      schema: {
        allOf: [
          { $ref: getSchemaPath(SuccessResponseNidoDto) },
          {
            properties: {
              codigoRespuesta: {
                type: 'string',
                enum: todosCodigosRespuestaPosibles,
                example: CodigosRespuestaLondraEnum.CONSULTA_EXITOSA,
                description: describeEnumWithKeyAndInfo(
                  CodigosRespuestaLondraEnum,
                  InfoCodigosRespuestaLondra,
                  todosCodigosRespuestaPosibles
                ),
              },
              mensaje: {
                type: 'string',
                example:
                  InfoCodigosRespuestaLondra[
                    CodigosRespuestaLondraEnum.CONSULTA_EXITOSA
                  ],
              },
              datos: {
                type: 'object',
                properties: {
                  total: {
                    type: 'number',
                    example: 1,
                  },
                  filas: {
                    type: 'array',
                    items: { $ref: getSchemaPath(ModelDTO) },
                  },
                },
              },
            },
          },
        ],
      },
    })
  )
}
