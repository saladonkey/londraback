export type SendMailRequetsParamsType = {
  para: string[]
  asunto: string
  contenido: string
  de: string
}

export type SendMailResponseType = {
  finalizado: boolean
}
