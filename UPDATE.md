# Manual de actualización

## Backup de la base de datos

**Es crucial realizar una copia de seguridad de la base de datos(backup) antes de continuar con los pasos siguientes. Esto permitira restablecer la base de datos ante cualquier problema o error que pudiese presentarse.**

## Actualización del backend

Obtener los últimos cambios del repositorio

```
cd correspondencia-backend
git pull origin __RAMA_DESPLIEGUE__
```

Actualizar a `Node 22+`(backend y frontend)

Revisar y actualizar las nuevas variables de entorno comparando `.env.sample` vs `.env`

Posteriormente ejecutar las siguientes instrucciones

```
rm -rf node_modules
rm -rf dist
npm i
npm run build
npm run seeds:run
pm2 restart __NOMBRE_ID_PROCESO__
```

En caso de haber realizado un despliegue automatizado con k8s debe actualizar el dockerfile y manifiestos correspondientes.
