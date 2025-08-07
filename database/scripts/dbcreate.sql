-- eliminamos la base actual (si existe)
DROP DATABASE IF EXISTS correspondencia_db;

-- creamos la nueva base
CREATE DATABASE correspondencia_db ENCODING 'UTF-8';

-- configuramos la zona horaria (solo es necesario si utilizamos docker)
ALTER ROLE postgres SET TIMEZONE TO 'America/La_Paz';

-- nos conectamos a la nueva base
\c correspondencia_db;

-- creamos los esquemas correspondientes
CREATE SCHEMA IF NOT EXISTS  proyecto;
CREATE SCHEMA IF NOT EXISTS  usuarios;
CREATE SCHEMA IF NOT EXISTS  parametricas;
CREATE SCHEMA IF NOT EXISTS  administracion;
CREATE SCHEMA IF NOT EXISTS  documentos;
CREATE SCHEMA IF NOT EXISTS  hojas_ruta;
CREATE SCHEMA IF NOT EXISTS  historico_administracion;
CREATE SCHEMA IF NOT EXISTS  historico_usuarios;
CREATE SCHEMA IF NOT EXISTS  historico_documentos;

-- creamos las extensiones
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
