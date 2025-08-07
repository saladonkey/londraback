import { SIGLAS_RESERVADAS } from './'

export function validarCite(valueInput: string, esHojaRuta?: boolean) {
  // Verificamos que no tenga espacios
  const value = valueInput.toUpperCase()

  if (/\s/.test(value)) {
    return 'El CITE no debe contener espacios.'
  }

  // Divide el valor en partes basadas en la barra "/"
  const parts = value.split('/')

  const firstSegment = parts[0]
  const validSegments = SIGLAS_RESERVADAS

  // Verifica el primer segmento del CITE
  if (validSegments.includes(firstSegment)) {
    if (esHojaRuta) {
      return 'Este CITE corresponde a una hoja de ruta. Por favor, ingresa el CITE del documento.'
    }
  } else if (!esHojaRuta) {
    return `El CITE debe comenzar con ${SIGLAS_RESERVADAS.join(', ')}`
  }

  // Verifica que cada parte no esté vacía
  if (parts.slice(0, -1).some((x) => x.trim() === '')) {
    return 'El CITE no es válido, existen segmentos vacíos o barras dobles (//).'
  }

  // Verifica que haya al menos 4 segmentos
  if (parts.length < 4) {
    return 'El CITE no es válido, asegúrate de que esté completo.'
  }

  // Obtén el último segmento
  const lastSegment = parts[parts.length - 1]
  const year = parseInt(lastSegment, 10)

  // Verifica que el último segmento sea un número de 4 dígitos
  if (lastSegment.length !== 4 || isNaN(year) || year <= 2000) {
    return 'El CITE debe terminar con un año que sea válido.'
  }

  return true
}

export function validarCodigoVerificacion(valueInput: string) {
  const value = valueInput.toUpperCase()

  // Verificamos que no tenga espacios
  if (/\s/.test(value)) {
    return 'El código no debe contener espacios.'
  }

  // Verificamos que la longitud mínima sea 6 caracteres
  if (value.length < 6) {
    return 'El código debe tener al menos 6 caracteres.'
  }

  return true
}
