import { DataSource } from 'typeorm'
import dotenv from 'dotenv'
import { LoggerService, SQLLogger } from './src/core/logger'

dotenv.config()

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  schema: process.env.DB_SCHEMA,
  synchronize: false,
  ssl:
    process.env.DB_USE_SSL === 'true'
      ? { rejectUnauthorized: process.env.DB_VERIFY_SSL === 'true' }
      : false,
  extra: {
    max: process.env.DB_EXTRA_MAX,
    min: process.env.DB_EXTRA_MIN,
    idle: process.env.DB_EXTRA_IDLE,
  },
  logger: new SQLLogger({
    logger: LoggerService.getInstance(),
    level: {
      query: true,
      error: true,
    },
  }),
  logging: true,
  entities: ['src/**/*.entity.ts'],
  migrations: ['database/migrations/*.ts'],
})

export default AppDataSource
