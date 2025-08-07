import { Parametro } from 'src/application/parametricas/entity'
import {
  GrupoParam,
  ParamTipoParticipanteHR,
} from '../../src/common/constants/parametro.enum'
import { MigrationInterface, QueryRunner } from 'typeorm'
import { USUARIO_SISTEMA } from 'src/common/constants'

export class ActualizarParametros1729001269588 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const itemsModificar = [
      {
        codigo: ParamTipoParticipanteHR.CARGO,
        nombre: 'Servidor público',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
      },
      {
        codigo: ParamTipoParticipanteHR.ENTIDAD,
        nombre: 'Entidad',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
      },
      {
        codigo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
        nombre: 'Gestor de correspondencia',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
      },
      {
        codigo: ParamTipoParticipanteHR.USUARIO,
        nombre: 'Ciudadano',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
      },
      {
        codigo: ParamTipoParticipanteHR.VENTANILLA,
        nombre: 'Ventanilla',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
      },
      {
        codigo: ParamTipoParticipanteHR.UNIDAD,
        nombre: 'Unidad organizacional',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
      },
    ]

    const itemsCrear = [
      {
        codigo: ParamTipoParticipanteHR.UNIDAD,
        nombre: 'Unidad organizacional',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
        descripcion: '-',
      },
    ]

    for (const itemModificar of itemsModificar) {
      const registroActual = await queryRunner.manager.findOne(Parametro, {
        where: {
          codigo: itemModificar.codigo,
          grupo: itemModificar.grupo,
        },
      })
      if (registroActual) {
        registroActual.nombre = itemModificar.nombre
        registroActual.transaccion = 'SEEDS'
        await queryRunner.manager.save(registroActual)
      }
    }

    for (const itemCrear of itemsCrear) {
      const datosItem = new Parametro({
        codigo: itemCrear.codigo,
        nombre: itemCrear.nombre,
        grupo: itemCrear.grupo,
        descripcion: itemCrear.descripcion,
        estado: 'ACTIVO',
        transaccion: 'SEEDS',
        usuarioCreacion: USUARIO_SISTEMA,
      })
      const registroActual = await queryRunner.manager.findOne(Parametro, {
        where: {
          codigo: itemCrear.codigo,
          grupo: itemCrear.grupo,
        },
      })
      if (!registroActual) {
        await queryRunner.manager.save(datosItem)
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
