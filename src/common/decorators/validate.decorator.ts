import { applyDecorators, UsePipes, ValidationPipe } from '@nestjs/common'

export const UseDtoValidator = () => {
  return applyDecorators(
    UsePipes(
      new ValidationPipe({
        transform: true, // convierte objeto plano en un dto
        whitelist: true, // en el body solo aparecen las propiedades descritas en el dto
        forbidNonWhitelisted: true, // emite un error al no declararse en el dto
      })
    )
  )
}
