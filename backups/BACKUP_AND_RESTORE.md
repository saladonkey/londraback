# Copias de seguridad y restauración de bases de datos

Ejemplo si la base de datos es `correspondencia_db`.

## Creando backup (de forma automática con docker)

```bash
# Ejemplo: bash dbbackup_docker.sh <dockerContainer>
bash dbbackup_docker.sh pg17
```

## Restaurando backup (de forma automática con docker)

```bash
# Ejemplo: bash dbrestore_docker.sh <dockerContainer>
bash dbrestore_docker.sh pg17
```

## Creando backup (manualmente)

```bash
# Backup
pg_dump -h localhost -p 5432 -U postgres correspondencia_db | gzip > correspondencia_db.gz
```

## Restaurando backup (manualmente)

Antes que nada debemos crear la nueva base de datos:

```sql
-- eliminamos la base actual (si existe)
DROP DATABASE IF EXISTS correspondencia_db;

-- creamos la nueva base
CREATE DATABASE correspondencia_db ENCODING 'UTF-8';

-- configuramos la zona horaria (solo es necesario si utilizamos docker)
ALTER ROLE postgres SET TIMEZONE TO 'America/La_Paz';
```

Ahora si procedemos a restaurar la base

```bash
# Restore
zcat correspondencia_db.gz | psql -h localhost -U postgres -W correspondencia_db
```
