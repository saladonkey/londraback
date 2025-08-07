import dotenv from 'dotenv'
import { DataSource, QueryRunner } from 'typeorm'
import { stdoutWrite } from '../tools'
import { DatabaseParams, RowData } from '../types'
dotenv.config()
export class LoggerDatabase {
  private dbParams: DatabaseParams
  private dataSource: DataSource
  private schema: string

  private static LOGS_AUDITORIA_TABLE_NAME = 'logs_auditoria'
  private static LOGS_BASICOS_TABLE_NAME = 'logs_basicos'

  private gestionLogAuditoriaList = new Set<number>()
  private gestionLogBasicoList = new Set<number>()

  constructor(dbParams: DatabaseParams) {
    this.dbParams = dbParams
    this.dataSource = new DataSource({
      ...dbParams,
      logging: ['error'],
      ssl:
        process.env.DB_USE_SSL === 'true'
          ? { rejectUnauthorized: process.env.DB_VERIFY_SSL === 'true' }
          : false,
    })
    this.schema = this.dbParams.schema || 'public'
  }

  async initialize() {
    await this.dataSource.initialize()
    const queryRunner = this.dataSource.createQueryRunner()

    // LOGS AUDITORIA
    const auditoriaTableName = `${this.schema}.${LoggerDatabase.LOGS_AUDITORIA_TABLE_NAME}`
    if (!(await queryRunner.getTable(auditoriaTableName))) {
      stdoutWrite(`[LoggerDatabase] Creando tabla "${auditoriaTableName}"\n`)
      await queryRunner.query(`
        CREATE TABLE ${auditoriaTableName} (
          id BIGSERIAL,
          fecha_evento TIMESTAMP NOT NULL,
          contexto VARCHAR(50) NOT NULL,
          mensaje VARCHAR(1024) NULL,
          req_id VARCHAR(36) NULL,
          metadata JSONB NULL,
          PRIMARY KEY (id, fecha_evento)
        ) PARTITION BY RANGE (fecha_evento);
      `)
      await this.createPartitionForLogAuditoria(
        queryRunner,
        new Date().getFullYear()
      )
    }

    // LOGS BÁSICOS
    const basicosTableName = `${this.schema}.${LoggerDatabase.LOGS_BASICOS_TABLE_NAME}`
    if (!(await queryRunner.getTable(basicosTableName))) {
      stdoutWrite(`[LoggerDatabase] Creando tabla "${basicosTableName}"\n`)
      await queryRunner.query(`
        CREATE TABLE ${basicosTableName} (
          id BIGSERIAL,
          fecha_evento TIMESTAMP NOT NULL,
          contexto VARCHAR(50) NOT NULL,
          mensaje VARCHAR(1024) NULL,
          req_id VARCHAR(36) NULL,
          metadata JSONB NULL,
          PRIMARY KEY (id, fecha_evento)
        ) PARTITION BY RANGE (fecha_evento);
      `)
      await this.createPartitionForLogBasico(
        queryRunner,
        new Date().getFullYear()
      )
    }
  }

  async saveAudit(rowInfo: RowData) {
    // CREA LA TABLA PARTICIÓN POR GESTIÓN
    const gestionActual = new Date().getFullYear()
    if (!this.gestionLogAuditoriaList.has(gestionActual)) {
      await this.createPartitionForLogAuditoria(this.dataSource, gestionActual)
      this.gestionLogAuditoriaList.add(gestionActual)
    }

    // GUARDA EL REGISTRO DEL LOG
    return await this.dataSource.query(
      `
        INSERT INTO ${this.schema}.${LoggerDatabase.LOGS_AUDITORIA_TABLE_NAME}
        (fecha_evento, contexto, mensaje, req_id, metadata)
        VALUES
        ($1, $2, $3, $4, $5);
      `,
      [
        rowInfo.fechaEvento,
        rowInfo.contexto.substring(0, 50),
        rowInfo.mensaje ? rowInfo.mensaje.substring(0, 1024) : null,
        rowInfo.reqId,
        rowInfo.metadata,
      ]
    )
  }

  async saveBasic(rowInfo: RowData) {
    // CREA LA TABLA PARTICIÓN POR GESTIÓN
    const gestionActual = new Date().getFullYear()
    if (!this.gestionLogBasicoList.has(gestionActual)) {
      await this.createPartitionForLogBasico(this.dataSource, gestionActual)
      this.gestionLogBasicoList.add(gestionActual)
    }

    // GUARDA EL REGISTRO DEL LOG
    return await this.dataSource.query(
      `
        INSERT INTO ${this.schema}.${LoggerDatabase.LOGS_BASICOS_TABLE_NAME}
        (fecha_evento, contexto, mensaje, req_id, metadata)
        VALUES
        ($1, $2, $3, $4, $5);
      `,
      [
        rowInfo.fechaEvento,
        rowInfo.contexto.substring(0, 50),
        rowInfo.mensaje ? rowInfo.mensaje.substring(0, 1024) : null,
        rowInfo.reqId,
        rowInfo.metadata,
      ]
    )
  }

  private async partitionExists(
    queryRunner: QueryRunner | DataSource,
    partitionRelname: string
  ): Promise<boolean> {
    const result = await queryRunner.query(
      `SELECT EXISTS (SELECT 1 FROM pg_class WHERE relname = $1 AND relkind = 'r') AS exists`,
      [partitionRelname]
    )
    return result[0].exists
  }

  private async createPartitionForLogAuditoria(
    queryRunner: QueryRunner | DataSource,
    gestion: number
  ) {
    const tableName = `${this.schema}.${LoggerDatabase.LOGS_AUDITORIA_TABLE_NAME}`
    const partitionRelname = `${LoggerDatabase.LOGS_AUDITORIA_TABLE_NAME}_${gestion}`
    const partitionTableName = `${this.schema}.${partitionRelname}`
    if (await this.partitionExists(queryRunner, partitionRelname)) {
      return
    }
    const SQL_CREATE_PARTITION = `
      DO $$
      BEGIN
        EXECUTE 'CREATE TABLE IF NOT EXISTS ${partitionTableName}
        PARTITION OF ${tableName}
        FOR VALUES FROM (''${gestion}-01-01 00:00:00'') TO (''${gestion + 1}-01-01 00:00:00'')';
      END $$;
    `
    stdoutWrite(`[LoggerDatabase] Creando partición "${partitionTableName}"\n`)
    await queryRunner.query(SQL_CREATE_PARTITION)
  }

  private async createPartitionForLogBasico(
    queryRunner: QueryRunner | DataSource,
    gestion: number
  ) {
    const tableName = `${this.schema}.${LoggerDatabase.LOGS_BASICOS_TABLE_NAME}`
    const partitionRelname = `${LoggerDatabase.LOGS_BASICOS_TABLE_NAME}_${gestion}`
    const partitionTableName = `${this.schema}.${partitionRelname}`
    if (await this.partitionExists(queryRunner, partitionRelname)) {
      return
    }
    const SQL_CREATE_PARTITION = `
      DO $$
      BEGIN
        EXECUTE 'CREATE TABLE IF NOT EXISTS ${partitionTableName}
        PARTITION OF ${tableName}
        FOR VALUES FROM (''${gestion}-01-01 00:00:00'') TO (''${gestion + 1}-01-01 00:00:00'')';
      END $$;
    `
    stdoutWrite(`[LoggerDatabase] Creando partición "${partitionTableName}"\n`)
    await queryRunner.query(SQL_CREATE_PARTITION)
  }
}
