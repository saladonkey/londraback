import { DataSource, EntityManager } from 'typeorm'
import { Persona } from '../entity/persona.entity'
import { PersonaDto } from '../dto/persona.dto'
import { Injectable } from '@nestjs/common'
import { Status } from '../../../common/constants'

@Injectable()
export class PersonaRepository {
  constructor(private dataSource: DataSource) {}

  async crear(
    personaDto: PersonaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource).getRepository(Persona).save(
      new Persona({
        nombres: personaDto?.nombres,
        primerApellido: personaDto?.primerApellido,
        segundoApellido: personaDto?.segundoApellido,
        nroDocumento: personaDto?.nroDocumento,
        fechaNacimiento: personaDto?.fechaNacimiento,
        genero: personaDto?.genero,
        telefono: personaDto?.telefono,
        tipoDocumento: personaDto.tipoDocumento,
        usuarioCreacion: usuarioAuditoria,
        uuidCiudadano: personaDto.uuidCiudadano,
      })
    )
  }

  async actualizar(
    idPersona: string,
    personaDto: PersonaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Persona)
      : this.dataSource.getRepository(Persona)
    const datosACtualizar = new Persona({
      nombres: personaDto?.nombres,
      primerApellido: personaDto?.primerApellido,
      segundoApellido: personaDto?.segundoApellido,
      nroDocumento: personaDto?.nroDocumento,
      fechaNacimiento: personaDto?.fechaNacimiento,
      genero: personaDto?.genero,
      telefono: personaDto?.telefono,
      tipoDocumento: personaDto.tipoDocumento,
      usuarioModificacion: usuarioAuditoria,
    })

    return await repo.update(idPersona, datosACtualizar)
  }

  async buscarPersonaPorCI(nroDocumento: string, transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(Persona)
      : this.dataSource.getRepository(Persona)
    const query = repo
      .createQueryBuilder('persona')
      .where('persona.nro_documento = :ci', { ci: nroDocumento })

    return await query.getOne()
  }

  async buscarPersonaPorDocumento(
    tipoDocumento: string,
    numeroDocumento: string
  ) {
    return await this.dataSource
      .getRepository(Persona)
      .createQueryBuilder('p')
      .where('p.nro_documento = :numeroDocumento', { numeroDocumento })
      .andWhere('p.tipo_documento = :tipoDocumento', { tipoDocumento })
      .andWhere('p.estado = :estado', { estado: Status.ACTIVE })
      .getOne()
  }

  async buscarPersonaId(id: string, transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(Persona)
      .createQueryBuilder('persona')
      .where('persona.id = :id', { id: id })
      .getOne()
  }
}
