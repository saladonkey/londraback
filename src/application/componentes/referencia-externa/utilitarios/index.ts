import { SistemasExternosEnum } from '../../../../common/constants'

/**
 * sistema: plantillas idOriginal: 123 => idDocumento = 'plantillas-123'
 */
export const armarIdDocumentoExterno = (
  idOriginal: string,
  sistema: SistemasExternosEnum
) => {
  return `${sistema}-${idOriginal}`
}

/**
 * idDocumento = 'plantillas-123' => sistema: plantillas idOriginal: 123
 */
export const desarmarIdDocumentoExterno = (idDocumentoExterno: string) => {
  const split = idDocumentoExterno.split('-')
  if (split.length !== 2) {
    throw new Error('idDocumentoExterno no tiene el formato correcto')
  }
  const [sistema, id] = split as [SistemasExternosEnum, string]

  if (!esReferenciaExterna(idDocumentoExterno)) {
    throw new Error(
      `No se reconoce el sistema al cual hace referencia el documento externo con identificador = ${idDocumentoExterno}`
    )
  }

  return { sistema, idOriginal: id }
}

export const esReferenciaExterna = (idDocumentoExterno: string) => {
  const split = idDocumentoExterno.split('-')
  if (split.length !== 2) {
    return false
  }
  const [sistema] = split
  return Boolean(
    [
      SistemasExternosEnum.APROBACIONES,
      SistemasExternosEnum.PLANTILLAS,
    ].includes(sistema as SistemasExternosEnum)
  )
}
