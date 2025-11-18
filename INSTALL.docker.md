# 🐳 Instalación usando Docker

Este documento describe el proceso de instalación del sistema de correspondencia utilizando Docker y Docker Compose.

---

## 📋 Tabla de Contenidos

- [Requerimientos Previos](#-requerimientos-previos)
- [Estructura de Directorios](#-estructura-de-directorios)
- [Configuración Inicial](#-configuración-inicial)
- [Instalación Paso a Paso](#-instalación-paso-a-paso)
- [Verificación Post-Instalación](#-verificación-post-instalación)
- [Recomendaciones](#-recomendaciones)

## 🧩 Requerimientos previos

### Software Necesario

- **Docker**: versión 23 o superior
- **Docker Compose**: versión 2.0 o superior
- **Git**: para clonar los repositorios

### Repositorios Necesarios

Clonar los siguientes repositorios:

    - correspondencia-backend
    - correspondencia-frontend
    - correspondencia-firma (opcional si usa firma digital)

---

## 📂 Estructura de Directorios

```
├── correspondencia-backend
│   ├── docker-compose.yml
│   ├── cli.yml
│   ├── dockerfile
│   ├── .env
│   ├── docker-init/
│   │   ├── init_db.sh
│   │   └── kong.yml
│   └── ...
├── correspondencia-frontend
│   ├── dockerfile
│   ├── .env
│   └── ...
└── correspondencia-firma
    ├── dockerfile
    └── ...
```

## ⚙️ Configuración Inicial

En este paso, configure las variables de entorno (`.env`), el almacenamiento (`storage`) y otros parámetros necesarios para los repositorios de **backend** y **frontend**, siguiendo las indicaciones detalladas en el archivo [INSTALL.md](INSTALL.md).


## 🚀 Instalación Paso a Paso

### Paso 1: Iniciar Servicios Base

Desde el directorio `correspondencia-backend`:

```bash
cd correspondencia-backend

# Iniciar PostgreSQL y Redis
docker compose up -d postgres redis
```

**Verificar estado:**

```bash
# Verificar estado de servicios
docker compose ps

# Revisar si hay algún problema en los logs
docker compose logs postgres
docker compose logs redis
```

### Paso 2: Ejecutar Setup de Base de Datos (CLI)

El CLI se usa una sola vez para crear las tablas iniciales:

```bash
# Iniciar el contenedor CLI en modo interactivo
docker compose -f docker-compose.yml -f cli.yml run --rm correspondencia-cli

# Dentro del contenedor, ejecutar:
npm run setup
exit
```

**Nota:** El contenedor CLI se eliminará automáticamente al salir (flag `--rm`).

**Opcional - Limpiar imagen del CLI:**

```bash
# Ver imágenes
docker images | grep correspondencia-cli

# Eliminar imagen del CLI si deseas (opcional)
docker rmi correspondencia-backend-correspondencia-cli
```

### Paso 3: (Opcional) Desplegar Servicios de Firma Digital

**Solo si necesitas firma digital con token PKCS#11:**

```bash
# Iniciar servicios de firma y Kong
docker compose up -d servicio-firma-digital kong-correspondencia

# Verificar estado
docker compose ps servicio-firma-digital kong-correspondencia

# Ver logs
docker compose logs -f kong-correspondencia
```

⚠️ No olvides configurar el archivo kong.yml con los parámetros correctos antes de ejecutar estos servicios.

**Verificar Kong:**

```bash
curl http://localhost:5001/
```

### Paso 4: Iniciar Backend y Frontend

```bash
# Iniciar servicios principales
docker compose up -d correspondencia-backend correspondencia-frontend

# Ver logs en tiempo real
docker compose logs -f correspondencia-backend correspondencia-frontend
```

---

## ✅ Verificación Post-Instalación

### 1. Verificar Servicios

```bash
# Ver todos los contenedores
docker compose ps

# Debe mostrar algo como:
# NAME                          STATUS
# correspondencia-postgres      Up (healthy)
# correspondencia-redis         Up (healthy)
# correspondencia-backend       Up (healthy)
# correspondencia-frontend      Up (healthy)
# servicio-firma-digital        Up (healthy)  # si aplica
# correspondencia-kong          Up (healthy)  # si aplica
```

### 2. Verificar Backend

```bash
# Test endpoint de estado
curl http://localhost:3000/api/estado

# Debe retornar algo como:
# {"estado":"Servicio funcionando correctamente 🙌","hora"..."}
```

### 3. Verificar Frontend

```bash
# Test frontend
curl -I http://localhost:8080/

# Debe retornar: HTTP/1.1 200 OK
```

Abre en el navegador: http://localhost:8080/

### 4. Verificar Logs

```bash
# Ver logs del backend
docker compose logs --tail=50 correspondencia-backend

# Ver logs de todos los servicios
docker compose logs --tail=20

# Seguir logs en tiempo real
docker compose logs -f
```

## 💡 Recomendaciones

Para entidades que manejan y procesan grandes volúmenes de documentos e información, y cuyos procesos generalmente se ejecutan en escenarios de alta concurrencia, se recomienda evaluar la implementación del despliegue utilizando Kubernetes o Docker Swarm.
