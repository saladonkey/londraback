# Resumen de funcionalidades

- Existen 2 tipos de entidad: `Nacional` y `Regional`.
- Por cada entidad Regional existen 2 gestores de correspondencia (tabla `gestor_correspondencia`):
  1. **Gestor de Correspondencia**: Deriva una correspondencia ingresada por ventanilla a un usuario interno para su atención.
  2. **Gestor de Salida**: Envía correspondencia a entidades externas registradas en el Nido de Londras. Puede activarse y desactivarse en cualquier momento.

## Términos y palabras clave

- **Participante de Documento**
  Usuario con cargo que participa en el flujo de aprobación de un documento.  
  Tipos: `DE`, `VIA`, `PARA`, `PROPIETARIO`, `PARA_ASOCIACION`, `SISTEMA`.

- **Participante de Hoja de Ruta**
  Usuario al que se le derivó una Hoja de Ruta en algún momento.  
  Tipos: `GESTOR_CORRESPONDENCIA`, `VENTANILLA`, `CARGO`, `USUARIO`, `ENTIDAD`, `UNIDAD`.

- **Usuario Auditoría**
  Contiene información del usuario que realiza la petición: usuario, rol y usuarioRol.

- **Participante Auditoría**
  Información más detallada del usuario que realiza la petición: usuario, rol, cargo, organismo, regional, etc.

- **Realizar Acción Como**
  Indica si el usuario realiza la acción con su cargo `TITULAR` o `INTERINO` cuando tiene múltiples cargos activos.

- **Nido de Londras**
  Sistema que transmite la correspondencia entre dos sistemas Londra (entidades registradas en Gob.Bo).

## Características del sistema

- Crear unidades organizacionales y estructura jerárquica de la entidad (a nivel nacional o regional).
- Crear y asignar cargos y comisiones.
- Crear plantillas.
- Gestionar permisos de derivación (quién puede derivar a quién).

- Crear, revisar y aprobar documentos.
- Derivar hojas de ruta.

- Compartir documentos y hojas de ruta (para que otros usuarios puedan visualizarlos sin haber participado directamente).
- Etiquetar hojas de ruta (para organizar las bandejas).
- Transferir hojas de ruta (para reasignar tareas pendientes de un usuario).

## Reglas de acceso a documentos

### Nivel 0 - Compartido por otro usuario (documento compartido / hoja de ruta compartida)

- Si la hoja de ruta es **secreta**, solo puede acceder el usuario con cargo **MAE**.
- Para documentos **no secretos**, cualquier usuario con acceso compartido puede visualizarlos.

### Nivel 1 - Compartido por el administrador

Acceso concedido directamente por un administrador del sistema.

### Nivel 2 - Por clasificación del documento

- `PUBLICO`: Todos los funcionarios pueden acceder.
- `SECRETO`: Solo la MAE.
- `CONFIDENCIAL`: Solo los participantes del flujo de aprobación.
- `RESERVADO`: Funcionarios que pertenecen a la misma unidad.

**Nota:** Los documentos sin clasificación se consideran `CONFIDENCIALES` por defecto.

### Nivel 3 - Por organigrama (jefe de unidad)

- Aplica a documentos **RESERVADOS**.
- Un jefe de unidad puede acceder a documentos de sus subordinados.

### Nivel 4 - Por participación en hoja de ruta

- Si el usuario participó en la hoja de ruta.
- Si en la derivación el documento fue marcado como **principal**, el usuario podrá visualizarlo.

### Nivel 5 - Documentos sin CITE

- Documentos en estado **borrador**: solo visibles por su propietario.
- Si el usuario participa en la revisión (estado pendiente), puede ver el documento, sus referencias y participantes.

### Nivel 6 - Propietario

- El propietario del documento siempre tiene acceso completo.

## Flujos especiales

- **anulacion**: Flujo de anulación de documentos.
- **envio-masivo**: Flujo de envío masivo.
- **respuesta-ciudadano**: Flujo de respuesta a ciudadano.
- **lista-contactos**: Flujo de envío a entidad. _(Nuevo)_
- **flujo-invisible**: Flujo para personalizar los PDFs sin intervención del usuario.
