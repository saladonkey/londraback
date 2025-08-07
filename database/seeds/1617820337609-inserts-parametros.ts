import { MigrationInterface, QueryRunner } from 'typeorm'
import { Parametro } from '../../src/application/parametricas/entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import {
  GrupoParam,
  ParamBandeja,
  ParamModalidadCargo,
  ParamClasificacion,
  ParamPrioridadDerivacion,
  ParamColorRegional,
  ParamSolicitante,
  ParamTipoAsignacionCargo,
  ParamTipoCargo,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../src/common/constants/parametro.enum'

export class insertsParametros1617820337609 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // TIPO DOCUMENTO
    const items = [
      {
        codigo: 'TD-CI',
        nombre: 'Cédula de identidad',
        grupo: 'TD',
        descripcion: 'Cédula de Identidad',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TD-CIE',
        nombre: 'Cédula de identidad de extranjero',
        grupo: 'TD',
        descripcion: 'Cédula de identidad de extranjero',
        _transaccion: 'SEEDS',
      },
      // APPS
      {
        codigo: 'TAPP-B',
        nombre: 'Backend',
        grupo: 'TAPP',
        descripcion: 'Backend',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TAPP-F',
        nombre: 'Frontend',
        grupo: 'TAPP',
        descripcion: 'Frontend',
        _transaccion: 'SEEDS',
      },
      // ACCIONES
      // FRONTEND
      {
        codigo: 'TACCF-R',
        nombre: 'read',
        grupo: 'TACCF',
        descripcion: 'READ',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TACCF-U',
        nombre: 'update',
        grupo: 'TACCF',
        descripcion: 'UPDATE',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TACCF-C',
        nombre: 'create',
        grupo: 'TACCF',
        descripcion: 'CREATE',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TACCF-D',
        nombre: 'delete',
        grupo: 'TACCF',
        descripcion: 'DELETE',
        _transaccion: 'SEEDS',
      },
      // BACKEND
      {
        codigo: 'TACCB-G',
        nombre: 'GET',
        grupo: 'TACCB',
        descripcion: 'GET',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TACCB-U',
        nombre: 'UPDATE',
        grupo: 'TACCB',
        descripcion: 'UPDATE',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TACCF-P',
        nombre: 'PATCH',
        grupo: 'TACC',
        descripcion: 'PATCH',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TACCB-C',
        nombre: 'POST',
        grupo: 'TACCB',
        descripcion: 'POST',
        _transaccion: 'SEEDS',
      },
      {
        codigo: 'TACCB-D',
        nombre: 'DELETE',
        grupo: 'TACCB',
        descripcion: 'DELETE',
        _transaccion: 'SEEDS',
      },

      // TIPOS DE DOCUMENTOS
      {
        codigo: ParamTipoPlantilla.ESTANDAR,
        nombre: 'Documento estándar',
        grupo: GrupoParam.TIPO_PLANTILLA,
        descripcion: 'Tipo de documento estándar',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoPlantilla.EXTERNO,
        nombre: 'Documento externo',
        grupo: GrupoParam.TIPO_PLANTILLA,
        descripcion: 'Tipo de documento externo',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoPlantilla.ANULACION,
        nombre: 'Documento de anulación',
        grupo: GrupoParam.TIPO_PLANTILLA,
        descripcion: 'Tipo de documento de anulación',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoPlantilla.INTERNO_MASIVO,
        nombre: 'Documento interno masivo',
        grupo: GrupoParam.TIPO_PLANTILLA,
        descripcion: 'Tipo de documento interno masivo',
        _transaccion: 'SEEDS',
      },
      // VALIDEZ LEGAL
      {
        codigo: ParamValidezLegal.CIUDADANIA_DIGITAL,
        nombre: 'Ciudadanía Digital',
        grupo: GrupoParam.VALIDEZ_LEGAL,
        descripcion: 'Validez legal para el documento',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamValidezLegal.FIRMA_DIGITAL,
        nombre: 'Firma Digital',
        grupo: GrupoParam.VALIDEZ_LEGAL,
        descripcion: 'Validez legal para el documento',
        _transaccion: 'SEEDS',
      },

      // CLASIFICACION
      {
        codigo: ParamClasificacion.SECRETO,
        nombre: 'Secreto',
        grupo: GrupoParam.CLASIFICACION,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamClasificacion.CONFIDENCIAL,
        nombre: 'Confidencial',
        grupo: GrupoParam.CLASIFICACION,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamClasificacion.RESERVADO,
        nombre: 'Reservado',
        grupo: GrupoParam.CLASIFICACION,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamClasificacion.PUBLICO,
        nombre: 'Público',
        grupo: GrupoParam.CLASIFICACION,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // COLOR_REGIONAL
      {
        codigo: ParamColorRegional.COLOR_0,
        nombre: 'Color 0',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_1,
        nombre: 'Color 1',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_2,
        nombre: 'Color 2',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_3,
        nombre: 'Color 3',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_4,
        nombre: 'Color 4',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_5,
        nombre: 'Color 5',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_6,
        nombre: 'Color 6',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_7,
        nombre: 'Color 7',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_8,
        nombre: 'Color 8',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_9,
        nombre: 'Color 9',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_10,
        nombre: 'Color 10',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_11,
        nombre: 'Color 11',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_12,
        nombre: 'Color 12',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_13,
        nombre: 'Color 13',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_14,
        nombre: 'Color 14',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_15,
        nombre: 'Color 15',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_16,
        nombre: 'Color 16',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_17,
        nombre: 'Color 17',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_18,
        nombre: 'Color 18',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamColorRegional.COLOR_19,
        nombre: 'Color 19',
        grupo: GrupoParam.COLOR_REGIONAL,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // TIPO_ASIGNACION_CARGO
      {
        codigo: ParamTipoAsignacionCargo.TITULAR,
        nombre: 'Titular',
        grupo: GrupoParam.TIPO_ASIGNACION_CARGO,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoAsignacionCargo.INTERINO,
        nombre: 'Interino',
        grupo: GrupoParam.TIPO_ASIGNACION_CARGO,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // TIPO_PARTICIPACION_DOC
      {
        codigo: ParamTipoParticipacionDoc.DE,
        nombre: 'De',
        grupo: GrupoParam.TIPO_PARTICIPACION_DOC,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipacionDoc.VIA,
        nombre: 'Vía',
        grupo: GrupoParam.TIPO_PARTICIPACION_DOC,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipacionDoc.PARA,
        nombre: 'Para',
        grupo: GrupoParam.TIPO_PARTICIPACION_DOC,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipacionDoc.PROPIETARIO,
        nombre: 'Propietario',
        grupo: GrupoParam.TIPO_PARTICIPACION_DOC,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipacionDoc.PARA_ASOCIACION,
        nombre: 'Para asociación',
        grupo: GrupoParam.TIPO_PARTICIPACION_DOC,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipacionDoc.SISTEMA,
        nombre: 'Sistema',
        grupo: GrupoParam.TIPO_PARTICIPACION_DOC,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // TIPO_PARTICIPANTE_HR
      {
        codigo: ParamTipoParticipanteHR.CARGO,
        nombre: 'Cargo',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipanteHR.ENTIDAD,
        nombre: 'Entidad',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
        nombre: 'GestorCorrespondencia',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipanteHR.USUARIO,
        nombre: 'Usuario',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoParticipanteHR.VENTANILLA,
        nombre: 'Ventanilla',
        grupo: GrupoParam.TIPO_PARTICIPANTE_HR,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // TIPO_CARGO
      {
        codigo: ParamTipoCargo.MAE,
        nombre: 'Máxima Autoridad Ejecutiva',
        grupo: GrupoParam.TIPO_CARGO,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoCargo.SUPERVISOR,
        nombre: 'Supervisor',
        grupo: GrupoParam.TIPO_CARGO,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamTipoCargo.OPERATIVO,
        nombre: 'Operativo',
        grupo: GrupoParam.TIPO_CARGO,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // CARGO_MODALIDAD
      {
        codigo: ParamModalidadCargo.A_PLAZO_FIJO,
        nombre: 'A plazo fijo',
        grupo: GrupoParam.TIPO_MODALIDAD,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamModalidadCargo.CONDICIONAL_EVENTUAL,
        nombre: 'Condicional o Eventual',
        grupo: GrupoParam.TIPO_MODALIDAD,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamModalidadCargo.POR_REALIZACION_SERVICIO,
        nombre: 'Por realización de servicio',
        grupo: GrupoParam.TIPO_MODALIDAD,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamModalidadCargo.POR_TEMPORADA,
        nombre: 'Por temporada',
        grupo: GrupoParam.TIPO_MODALIDAD,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamModalidadCargo.TIEMPO_INDEFINIDO,
        nombre: 'Por temporada',
        grupo: GrupoParam.TIPO_MODALIDAD,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // BANDEJA
      {
        codigo: ParamBandeja.HOJAS_RUTA_PENDIENTES,
        nombre: 'Hojas de ruta - Pendientes',
        grupo: GrupoParam.BANDEJA,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
        nombre: 'Hojas de ruta - Atendidas',
        grupo: GrupoParam.BANDEJA,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamBandeja.HOJAS_RUTA_ARCHIVADAS,
        nombre: 'Hojas de ruta - Archivadas',
        grupo: GrupoParam.BANDEJA,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamBandeja.DOCUMENTOS_PENDIENTES,
        nombre: 'Documentos - Pendientes',
        grupo: GrupoParam.BANDEJA,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamBandeja.DOCUMENTOS_ATENDIDOS,
        nombre: 'Documentos - Atendidos',
        grupo: GrupoParam.BANDEJA,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },

      // SOLICITANTE
      {
        codigo: ParamSolicitante.PERSONA_NATURAL,
        nombre: 'Persona Natural',
        grupo: GrupoParam.SOLICITANTE,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamSolicitante.ENTIDAD_PUBLICA,
        nombre: 'Entidad Pública',
        grupo: GrupoParam.SOLICITANTE,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamSolicitante.ENTIDAD_PRIVADA,
        nombre: 'Entidad Privada',
        grupo: GrupoParam.SOLICITANTE,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamSolicitante.USUARIO_INTERNO,
        nombre: 'Usuario interno',
        grupo: GrupoParam.SOLICITANTE,
        descripcion: '-',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamPrioridadDerivacion.NORMAL,
        nombre: '0',
        grupo: GrupoParam.PRIORIDAD_DERIVACION,
        descripcion: '#118D57',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamPrioridadDerivacion.IMPORTANTE,
        nombre: '3',
        grupo: GrupoParam.PRIORIDAD_DERIVACION,
        descripcion: '#FFAF01',
        _transaccion: 'SEEDS',
      },
      {
        codigo: ParamPrioridadDerivacion.URGENTE,
        nombre: '1',
        grupo: GrupoParam.PRIORIDAD_DERIVACION,
        descripcion: '#BA1B1B',
        _transaccion: 'SEEDS',
      },
    ]

    const parametros = items.map((item) => {
      return new Parametro({
        codigo: item.codigo,
        nombre: item.nombre,
        grupo: item.grupo,
        descripcion: item.descripcion,
        estado: 'ACTIVO',
        transaccion: 'SEEDS',
        usuarioCreacion: USUARIO_SISTEMA,
      })
    })
    await queryRunner.manager.save(parametros)
  }

  /* eslint-disable */
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
