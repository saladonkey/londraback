// response messages
export enum Messages {
  // Excepciones genéricas
  EXCEPTION_BAD_REQUEST = 'La solicitud no se puede completar debido a errores de validación.',
  EXCEPTION_UNAUTHORIZED = 'Usuario no autorizado.',
  EXCEPTION_FORBIDDEN = 'No tienes permiso para realizar la acción sobre el recurso solicitado.',
  EXCEPTION_NOT_FOUND = 'Recurso no encontrado.',
  EXCEPTION_PRECONDITION_FAILED = 'La solicitud no cumple con una condición previa.',
  EXCEPTION_DEFAULT = 'Ocurrió un error desconocido.',
  EXCEPTION_REFRESH_TOKEN_NOT_FOUND = 'Sesión finalizada.',
  EXCEPTION_REFRESH_TOKEN_EXPIRED = 'Sesión expirada por inactividad.',
  EXCEPTION_INTERNAL_SERVER_ERROR = 'Ocurrió un error interno.',
  EXCEPTION_OWN_ACCOUNT_ACTION = 'No tienes permiso para realizar esta acción en tu propia cuenta.',

  // Mensajes de éxito genéricos
  SUCCESS_DEFAULT = '¡Tarea completada con éxito!',
  SUCCESS_LIST = 'Registros obtenidos con éxito.',
  SUCCESS_CREATE = 'Registro creado con éxito.',
  SUCCESS_UPDATE = 'Registro actualizado con éxito.',
  SUCCESS_DELETE = 'Registro eliminado con éxito.',

  // Mensajes de lógica de negocios
  SUCCESS_RESTART_PASSWORD = 'Se ha enviado una nueva contraseña por correo.',
  SUCCESS_RESEND_MAIL_ACTIVATION = 'Se ha enviado un nuevo correo de activación.',
  SUCCESS_ACCOUNT_UNLOCK = 'Cuenta desbloqueada exitosamente.',
  INVALID_USER_CREDENTIALS = 'Credenciales de usuario inválidas.',
  NO_PERMISSION_USER = 'El usuario no tiene roles asignados.',
  INVALID_USER = 'El usuario no existe o no tiene un estado válido.',
  INVALID_CREDENTIALS = 'Credenciales incorrectas.',
  INACTIVE_USER = 'Tu cuenta está inactiva. Por favor, contacta a los administradores del sistema para más información.',
  PENDING_USER = 'El usuario está pendiente de activación. Revisa tu correo electrónico.',
  INACTIVE_PERSON = 'El registro de persona está inactivo.',
  INVALID_PASSWORD_SCORE = 'La nueva contraseña no cumple con el nivel de seguridad necesario.',
  USER_BLOCKED = 'El usuario ha sido bloqueado debido a demasiados intentos fallidos de inicio de sesión. Revisa tu correo electrónico.',
  SUBJECT_EMAIL_ACCOUNT_ACTIVE = 'Generación de credenciales.',
  SUBJECT_EMAIL_ACCOUNT_RECOVERY = 'Revisa tu bandeja de correo. Enviamos un enlace para que puedas recuperar tu cuenta.',
  SUBJECT_EMAIL_ACCOUNT_RESET = 'Restauración de contraseña.',
  SUBJECT_EMAIL_ACCOUNT_LOCKED = 'Bloqueo temporal de cuenta.',
  EXISTING_USER = 'Ya existe un usuario registrado con el mismo número de documento.',
  EXISTING_EMAIL = 'Ya existe un usuario registrado con el mismo correo electrónico.',
  DOMINIO_EMAIL = 'El correo electrónico no contiene un dominio válido.',
  NEW_USER_ACCOUNT = '¡Usuario creado exitosamente!',
  NEW_USER_ACCOUNT_VERIFY = 'Activación de cuenta.',
  ACCOUNT_ACTIVED_SUCCESSFULLY = '¡Activación de cuenta exitosa!',
  NO_PERMISSION_FOUND = 'Rol no encontrado.',

  // Parámetros
  REPEATED_PARAMETER = 'Parámetro repetido.',

  // Ventanillas
  VENTANILLA_ACTIVE = 'Se activó la ventanilla exitosamente.',
  VENTANILLA_INACTIVE = 'Se inactivó la ventanilla exitosamente.',
  VENTANILLA_UPDATE = 'Se actualizó la información de la ventanilla correctamente.',
  VENTANILLA_NOT_FOUND = 'La ventanilla no existe o no contiene un estado válido.',
  VENTANILLA_DIGITAL_INACTIVE = 'Lo sentimos, nuestro portal de Ventanilla Digital se encuentra en mantenimiento, por favor contacta con la administración de la entidad.',

  // Destinatarios
  DESTINATARIO_NOT_FOUND = 'El destinatario no existe o no contiene un estado válido.',
  DESTINATARIO_DELETE = 'Se eliminó al destinatario exitosamente.',
  DESTINATARIOS_NOT_FOUND = 'No hay elementos en la lista de entidades obtenida, por favor vuelva a intentar más tarde.',

  // Organismos
  ORGANISMO_NOT_FOUND = 'Organismo no encontrado o no contiene un estado válido.',
  ORGANISMO_DE_USUARIO = 'No es posible inactivar tu propia Unidad Organizacional.',
  ORGANISMO_ALREADY_INACTIVE = 'El organismo ya se encuentra inactivo.',
  ORGANISMO_ALREADY_ACTIVE = 'El organismo ya se encuentra activo.',
  NAME_ALREADY_EXISTS_ORGANISMO = 'Ya existe un organismo con el mismo nombre.',
  SIGLA_ALREADY_EXISTS_ORGANISMO = 'Ya existe un organismo con la misma sigla.',
  ORGANISMO_INICIAL_ALREADY_EXISTS = 'Ya se configuró un organismo inicial.',
  ORGANISMO_SUCCESS_INACTIVE = 'Se inactivó la unidad organizacional exitosamente.',
  ORGANISMO_SUCCESS_INACTIVE_DEPENDENCIAS_CONTADOR = 'Se inactivó la unidad organizacional y sus dependencias exitosamente. Contador: ',
  ORGANISMO_SUCCESS_ACTIVE = 'Se activó la unidad organizacional exitosamente.',
  ORGANISMO_PADRE_INACTIVO = 'La unidad organizacional de nivel superior se encuentra inactiva.',
  ORGANISMO_ERROR_INACTIVAR_TIENE_USUARIOS_ACTIVOS = 'No es posible desactivar el organismo debido a la presencia de usuarios activos dentro o dependientes del mismo.',
  ORGANISMO_ERROR_PADRE_TIENE_DEPENDENCIA_CIRCULAR = 'El organismo actual no puede tener como padre a su propia dependencia (dependencia circular).',
  ORGANISMO_ERROR_INACTIVAR_PADRE = 'No es posible inactivar al organismo padre.',

  // Regionales
  REGIONAL_NOT_FOUND = 'Regional no encontrada o no contiene un estado válido.',

  // Entidad
  SUCCESS_UPDATE_ENTIDAD = 'Se actualizó la información de la entidad exitosamente.',
  ENTIDAD_ALREADY_EXISTS = 'Ya existe una entidad configurada.',
  ENTIDAD_NOT_FOUND = 'Entidad no encontrada en GobBo.',
  ENTIDAD_NOT_CONFIGURED = 'Entidad no configurada.',
  ENTIDAD_UPDATE_LOGO = 'El logo de la entidad ha sido actualizado con éxito.',

  // Usuarios
  SUCCESS_CREATE_USUARIO = 'Se registró al usuario exitosamente.',
  SUCCESS_UPDATE_USUARIO = 'La información del usuario fue actualizada correctamente.',
  USUARIO_INACTIVE = 'Se inactivó al usuario exitosamente.',
  USUARIO_BAJA = 'Se dio de baja al usuario exitosamente.',
  USUARIO_ACTIVE = 'Se activó al usuario exitosamente.',
  USUARIO_DELETE = 'Se eliminó el rol al usuario exitosamente.',
  USUARIO_CARGO_DELETE = 'Se finalizó el cargo al usuario exitosamente.',
  USUARIO_COMISION_DELETE = 'Se finalizó la comisión al usuario exitosamente.',
  VALID_USER_CIUDADANIA = 'Verificación exitosa.',
  INVALID_USER_CIUDADANIA = 'El usuario no se encuentra registrado en Ciudadanía Digital.',
  INVALID_USER_SEGIP = 'Los datos introducidos no corresponden a una persona registrada en SEGIP, verifique y vuelva a intentar',
  CIUDADANO_ROLE_ENABLED_SUCCESSFULLY = 'Su rol de Ciudadano ha sido activado de manera exitosa.',

  USER_NOT_FOUND = 'Usuario no encontrado o no contiene un estado válido.',
  USER_VERIFICAR_CIUDADANIA = 'Los datos introducidos no corresponden a una persona registrada en Ciudadanía Digital, revisa y vuelve a intentar.',
  USUARIO_UPDATE_FOTO_PERFIL = 'Foto de perfil actualizada exitosamente.',
  USUARIO_DELETE_FOTO_PERFIL = 'Foto de perfil eliminado exitosamente.',
  USUARIO_UPDATE_PREFERENCIAS = 'Preferencia actualizado exitosamente.',

  // Cargos
  CARGO_ACTIVE = 'Se activó el cargo exitosamente.',
  CARGO_INACTIVE = 'Se inactivó el cargo exitosamente.',
  SUCCESS_UPDATE_CARGO = 'Los datos del cargo se actualizaron exitosamente.',
  SUCCESS_CREATE_CARGO = 'Nuevo cargo registrado exitosamente.',
  // CARGO_NAME_REPEATED_REGIONAL = 'Ya existe un cargo registrado con el mismo nombre y número de asignación en la regional que seleccionaste.',
  // CARGO_NAME_REPEATED_NACIONAL = 'Ya existe un cargo registrado con el mismo nombre y número de asignación en la entidad.',
  CARGO_MAE_REPEATED = 'Ya existe un cargo de tipo "MAE" configurado.',
  CARGO_NOT_FOUND = 'Cargo no encontrado o no contiene un estado válido.',
  ASIGNACION_CARGOS_EMPTY = 'No se puede asignar un usuario sin cargos.',
  FECHA_FIN_MENOR_FECHA_INICIO = 'La fecha fin no puede ser mayor a la fecha inicio.',
  FECHA_INICIO_MAYOR_FECHA_FIN = 'La fecha de inicio no puede ser mayor a la fecha fin.',
  INVALID_LOW = 'No se puede dar de baja el cargo debido a que la fecha de inicio es menor a la fecha actual, elimine el cargo.',

  // Asignación de roles
  ASIGNACION_ROLES_EMPTY = 'No se puede asignar un usuario sin roles.',
  ASIGNACION_ROL_SUCCESS = 'El usuario fue registrado exitosamente.',

  // Gestor correspondencia
  GESTOR_CORRESPONDENCIA_NOT_FOUND = 'Gestor de correspondencia no encontrado o no contiene un estado válido.',

  // Solicitudes Ventanilla Digital
  SOLICITUD_MAXIMA_CREADAS = 'Tienes una solicitud sin completar en tu bandeja, por favor envíala para crear una nueva solicitud.',
  SOLICITUD_CERRADA_SUCCESS = 'Se cerró la solicitud exitosamente.',

  // PLANTILLAS
  PLANTILLA_CREATE = 'Plantilla registrada exitosamente',
  PLANTILLA_UPDATE = 'Se actualizó la información de la plantilla exitosamente',
  PLANTILLA_NOT_FOUND = 'Plantilla no encontrada o no contiene un estado valido',
  PLANTILLA_NOT_ELIMINABLE = 'No se puede eliminar la plantilla, debido a que esta no cuenta con un estado valido.',
  PLANTILLA_DELETE = 'Se eliminó la plantilla exitosamente.',
  PLANTILLA_PUBLISH = 'Se publicó la plantilla exitosamente',
  PLANTILLA_UNPUBLISH = 'Se despublicó la plantilla exitosamente',
  PLANTILLA_EXTERNA_DIGITAL_NOT_ACTIVE = 'De momento la entidad no acepta solicitudes externas digitales.',
  PLANTILLA_EXTERNA_FISICA_NOT_ACTIVE = 'De momento la entidad no acepta solicitudes externas físicas.',
  PLANTILLA_NO_TIENE_FLUJO_APROBACION = 'Para publicar la plantilla se debe agregar un componente de "Flujo de aprobación".',
  PLANTILLA_NO_TIENE_FLUJO_APROBACION_INVISIBLE = 'Para publicar la plantilla se debe agregar un componente de "Flujo de aprobación invisible".',

  PLANTILLA_VALIDEZ_LEGAL_CHANGED = 'Validez legal actualizado exitosamente',

  REGIONAL_NOT_ACTIVE = 'La regional a la que pertenece no se encuentra activa por lo que no puedo realizar la acción.',
  USER_NOT_ALLOWED = 'El usuario no tiene permisos para realizar la acción.',

  // Documentos
  DOCUMENTO_OBSERVADO = 'El documento se observó.',
  DOCUMENTO_NOT_FOUND = 'Documento no encontrado o no contiene un estado válido',
  DOCUMENTO_NOT_DELETE = 'No se puede eliminar el documento, debido a que este ya se encuentra en proceso.',
  DOCUMENTO_NOT_DELETE_FIRMAS = 'No se puede eliminar el documento, debido a que este ya se encuentra firmado.',
  DOCUMENTO_REVISADO = 'El documento ya fue revisado.',
  DOCUMENTO_ENVIADO_REVISION = 'El documento ya fue enviado a revisión.',
  DOCUMENTO_NOT_REVISIONES_PENDIENTES = 'No se puede realizar la acción, debido a que el documento no tiene revisiones pendientes.',
  DOCUMENTO_NO_PROPIETARIO = 'No puedes realizar la acción, debido a que no eres el propietario del documento.',
  DOCUMENTO_UPDATE = 'Se actualizó la información del documento exitosamente',
  DOCUMENTO_ACTIVE = 'Se activó el documento exitosamente',
  DOCUMENTO_INACTIVE = 'Se inactivó al documento exitosamente.',
  DOCUMENTO_NOT_APROVED = 'El documento no está aprobado por ciudadanía digital',
  DOCUMENTO_NOT_PERMISSION_DELETE = 'No tienes los permisos suficientes para eliminar el documento.',
  DOCUMENTO_NOT_UPDATE = 'No se puede actualizar la información del documento.',
  DOCUMENTO_NOT_ASOCIACION_RECHAZADA = 'No se puede realizar la acción, debido a que el documento no fue rechazado para la asociación.',

  DOCUMENTO_EXTERNO_ENVIADO = 'El documento externo fue enviado exitosamente.',

  REFERENCIAS_DOC_REPEATED = 'Existen referencias repetidas en el documento.',

  // Aprobaciones con Ciudadanía digital
  APROBACION_DOCUMENTO_NO_EXISTE_VALIDO_DOCUMENTO = 'Documento no encontrado o no cumple las condiciones para su aprobación',
  APROBACION_DOCUMENTO_NO_EXISTE_CODIGO_SOLICITUD = 'No existe el código de solicitud para aprobaciones',
  APROBACION_DOCUMENTO_ARCHIVO_APROBADO_CD = 'El documento ya se encuentra aprobado',
  APROBACION_ROLES_EXTERNOS_PERMITIDOS = 'Su cuenta o rol no tiene permisos para aprobar documentos externos',

  // Permisos Derivación
  PERMISOS_NOT_FOUND = 'Permisos de derivación no encontrados o no contienen un estado valido',
  PERMISOS_NOT_CONFIGURADOS = 'No cuenta con permisos para el flujo de documentos configurados.',
  PERMISOS_CREATE = 'Se configuró exitosamente los permisos de derivación.',
  PERMISOS_CREATE_U = 'Se configuró exitosamente los permisos de derivación para la unidad organizacional.',
  PERMISOS_CREATE_C = 'Se configuró exitosamente los permisos de derivación para el usuario seleccionado.',
  PERMISOS_CREATE_V = 'Se configuró exitosamente los permisos de derivación para la ventanilla seleccionada.',
  PERMISOS_CREATE_G = 'Se configuró exitosamente los permisos de derivación para el gestor de correspondencia seleccionado.',
  PERMISOS_CREATE_D = 'Se configuró exitosamente los permisos de derivación para la ventanilla digital.',
  PERMISOS_RESTABLECER = 'Se restablecieron los permisos de derivación exitosamente.',

  // Permisos Documentos
  PERMISOS_DOCUMEMTOS_NOT_FOUND = 'Permisos de documentos no encontrados o no contienen un estado valido',
  PERMISOS_DOCUMEMTOS_NOT_CONFIGURADOS = 'No cuenta con permisos para acceder a los documentos.',
  PERMISOS_DOCUMEMTOS_CREATE = 'Se configuró exitosamente los permisos de documento.',
  PERMISOS_DOCUMEMTOS_CREATE_U = 'Se configuró exitosamente los permisos de documentos para la unidad organizacional.',
  PERMISOS_DOCUMEMTOS_CREATE_F = 'Se configuró exitosamente los permisos de documentos para el usuario seleccionado.',
  PERMISOS_DOCUMEMTOS_RESTABLECER = 'Se restablecieron los permisos de documentos exitosamente.',

  // Hoja Ruta
  HOJA_RUTA_NOT_FOUND = 'Hoja de ruta no encontrada o no contiene un estado valido',
  HOJA_RUTA_NOT_ANULABLE = 'No se puede anular la hoja de ruta, debido a que esta ya se encuentra en proceso.',
  HOJA_RUTA_NOT_BANDEJA = 'No se puede realizar la acción, debido a que la hoja de ruta no se encuentra en tu bandeja.',
  HOJA_RUTA_NOT_ELIMINABLE = 'No se puede eliminar la hoja de ruta, debido a que esta ya se encuentra en proceso.',
  HOJA_RUTA_LIMIT_ELIMINACION = 'Lo sentimos, excediste el número de solicitudes permitidas por día',
  HOJA_RUTA_NOT_CERRABLE = 'No se puede cerrar la hoja de ruta, debido a que esta no contiene un estado valido.',
  HOJA_RUTA_DOCUMENTOS_PENDIENTES = 'No se puede cerrar la hoja de ruta, debido a que existen documentos pendientes de revisión.',
  HOJA_RUTA_NOT_REABRIR = 'No se puede reabrir la hoja de ruta debido a que no fue cerrada por el usuario actual.',
  HOJA_RUTA_CERRADA_SUCCESS = 'Se cerró la hoja de ruta exitosamente.',
  HOJA_RUTA_ARCHIVADA_SUCCESS = 'Se archivó la hoja de ruta exitosamente.',
  ASUNTO_HOJA_RUTA_MODIFICADO = 'Se actualizó el asunto de la hoja de ruta exitosamente.',
  HOJA_RUTA_DELETE_SUCCESS = 'La hoja de ruta fue eliminada con éxito',
  HOJA_RUTA_REABIERTA_SUCCESS = 'La hoja de ruta ha sido reabierta exitosamente',
  HOJA_RUTA_DOCUMENTO_CREATE = 'La hoja de ruta y el documento han sido registrados exitosamente.',

  // Transferencias
  HOJA_RUTA_NOT_TRANSFERIBLE = 'No se puede transferir la hoja de ruta, debido a que esta no contiene un estado valido.',
  HOJA_RUTA_TRANSFERENCIA_SUCCESS = 'Se transfirieron las hojas de ruta exitosamente',

  // Tipo Participante
  TIPO_PARTICIPANTE_NOT_FOUND = 'Tipo de participante no encontrado o no contiene un estado válido.',

  // Seguimiento solicitudes
  SEGUIMIENTO_SOLICITUD_NOT_FOUND = 'No se pudo encontrar el seguimiento de la solicitud.',

  // Derivaciones
  INVALID_ESTIMATED_TIME = 'Ingrese un plazo de atención válido.',
  DERIVACION_NOT_FOUND = 'No se pudo encontrar la última derivación.',
  PERMISO_DERIVACION_NOT_FOUND = 'Permiso de derivación no encontrado o no contiene un estado válido.',
  DERIVACIONES_REPEAT = 'No se puede derivar dos veces a un mismo usuario.',
  DERIVACION_ORIGINAL_REPEATED = 'Solo debe existir una derivación de tipo ORIGINAL.',

  // Revisiones
  PARTICIPANTE_NOT_FOUND = 'Participante no encontrado o no contiene un estado válido.',
  PARTICIPANTES_FLUJO_REPEATED = 'Existen participantes repetidos en el flujo de revisión.',
  PARTICIPANTE_HOJA_RUTA_NOT_FOUND = 'No se pudo encontrar su participación en la hoja de ruta.',

  // Asunto de correo
  ASUNTO_CORREO = '¡Bienvenido/a al Sistema de Correspondencia Londra!',

  // Componentes
  COMPONENTE_NOT_FOUND = 'Componente no encontrado o no contiene un estado válido.',

  // Firma digital
  DOCUMENT_ALREADY_SIGNED = 'El documento ya fue firmado por el usuario.',
  DOCUMENTS_WITH_ERRORS = 'Ocurrió un error al registrar los documentos firmados.',
  DOCUMENT_WITHOUT_SIGN = 'El documento no está firmado o no tiene una firma válida.',

  // Verificación documentos
  OLD_VERSION = 'El documento no es válido, existe una versión más reciente. Por favor, ingrese al sistema para obtener la versión actual.',
  MISSING_APPROVEMENT = 'El documento fue emitido por el sistema de correspondencia, pero aún no fue aprobado o firmado digitalmente.',
  DOCUMENT_ANULADO = 'El documento fue emitido por el sistema de correspondencia, pero el mismo fue anulado.',

  // Etiquetas
  ETIQUETA_MODIFICADA = 'La etiqueta ha sido modificada exitosamente',
  ETIQUETA_CREADA = 'La etiqueta ha sido creada exitosamente',
  ETIQUETA_SIN_SUBETIQUETAS_ELIMINADA = 'La etiqueta ha sido eliminado exitosamente',
  ETIQUETA_CON_SUBETIQUETAS_ELIMINADA = 'La etiqueta y todas sus subetiquetas se han eliminado exitosamente',
  HOJA_RUTA_ETIQUETA_ASIGNADA = 'La etiqueta se ha agregado exitosamente',
  HOJA_RUTA_ETIQUETA_ELIMINADA = 'Se quitó la etiqueta de esta hoja de ruta exitosamente',

  // Compartir
  CREAR_USUARIO_COMPARTIDO_SUCCESS = 'Documento compartido exitosamente',
  ACTUALIZAR_USUARIO_COMPARTIDO_SUCCESS = 'Se actualizó la fecha de expiración para el usuario {nombreUsuario}.',
  ACTUALIZAR_PERMISOS_COMPARTIDO_SUCCESS = 'Se actualizó permisos de compartir de los participantes.',
  ELIMINAR_TODOS_USUARIOS_COMPARTIDOS_SUCCESS = 'Se eliminaron a todos los usuarios compartidos.',

  // ACCESO A DCUMENTOS
  NO_TIENE_PERMISO_PARA_VISUALIZAR_EL_DOCUMENTO = 'No tiene permiso para visualizar el documento.',

  // Para servicios externos
  DOCUMENTO_CONSULTADO_ENCONTRADO_EXITOSAMENTE = 'El documento consultado fué encontrado correctamente',
  DOCUMENTO_CONSULTADO_NO_ENCONTRADO = 'El documento consultado no se encontró',
  DOCUMENTO_CONSULTADO_CONFIDENCIAL = 'Documento no habilitado para su visualización, está clasificado como Confidencial',
  DOCUMENTO_CONSULTADO_SECRETO = 'Documento no habilitado para su visualización, está clasificado como Secreto',

  // DESTINATARIOS
  DESTINATARIO_SYNC = 'Entidades sincronizadas correctamente.',
}
