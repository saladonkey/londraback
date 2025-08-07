import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ConfigService } from '@nestjs/config'
import express, { json, urlencoded } from 'express'
import session from 'express-session'
import passport from 'passport'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { CustomValidationPipe } from './common/pipes'
import { TypeormStore } from 'connect-typeorm'
import { Session } from './core/authentication/entity/session.entity'
import dotenv from 'dotenv'
import { DataSource } from 'typeorm'
import {
  LoggerModule,
  LoggerService,
  printInfo,
  printLogo,
  printRoutes,
} from './core/logger'
import packageJson from '../package.json'
import { createSwagger } from './createSwagger'
import { PUBLIC_PATH } from './common/constants'
import { NestExpressApplication } from '@nestjs/platform-express'
import { UtilService } from './common/lib/util.service'
import verificarConfig from './core/tools/verificar-config'
import { printConfigCronJobs } from './core/tools/print-config-cron'

const logger = LoggerService.getInstance()

dotenv.config()

export const SessionAppDataSource = new DataSource({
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
  entities: [__dirname + '/../src/**/*.entity{.ts,.js}'],
})

const bootstrap = async () => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn'],
  })
  app.set('trust proxy', 1)

  await LoggerModule.initialize(app)

  const configService = app.get(ConfigService)

  app.use(
    json({ limit: `${configService.get('REQUEST_SIZE_IN_MEGABYTES')}mb` })
  )
  app.use(
    urlencoded({
      extended: true,
      limit: `${configService.get('REQUEST_SIZE_IN_MEGABYTES')}mb`,
    })
  )

  // swagger
  if (configService.get('NODE_ENV') !== 'production') {
    createSwagger(app)
    // SWAGGER PARA NIDO LONDRAS
    createSwagger(app, true)
  }

  await SessionAppDataSource.initialize()

  // configuration app
  const repositorySession = SessionAppDataSource.getRepository(Session)

  app.use(
    session({
      secret: configService.get('SESSION_SECRET') || '',
      resave: false,
      saveUninitialized: false,
      rolling: true,
      name: configService.get('SESSION_NAME') || 'londra.cnx.sid',
      cookie: {
        maxAge: 24 * 60 * 60 * 1000, // Tiempo de vida de la sesión en milisegundos (Valor por defecto 1 día)
        httpOnly: true,
        secure: process.env.REFRESH_TOKEN_SECURE === 'true',
        sameSite: 'strict',
      },
      store: new TypeormStore({ ttl: 3600, cleanupLimit: 2 }).connect(
        repositorySession
      ),
    })
  )
  app.use(passport.initialize())
  app.use(passport.session())
  app.use(cookieParser())
  app.use(express.static(PUBLIC_PATH))

  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  })
  app.use(helmet.hidePoweredBy())
  app.use(helmet())

  app.use((req, res, next) => {
    res.header('Cache-Control', 'no-store')
    next()
  })

  app.setGlobalPrefix(configService.get('PATH_SUBDOMAIN') || 'api')
  app.useGlobalPipes(new CustomValidationPipe())

  const port = configService.get('PORT')
  await app.listen(port)

  printRoutes(app)
  verificarConfig()
  printLogo()
  printInfo({
    env: String(process.env.NODE_ENV),
    name: packageJson.name,
    port: port,
    version: packageJson.version,
  })
  printConfigCronJobs()

  if (UtilService.modoPruebaActivado()) {
    logger.info('Modo prueba ACTIVADO')
  }
}

void bootstrap()
