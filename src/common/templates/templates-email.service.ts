export class TemplateEmailService {
  static armarPlantillaActivacionCuenta(
    url: string,
    usuario: string,
    contrasena: string
  ) {
    return `
      <!DOCTYPE html>
      <html lang='es'>
        <head>
          <meta charset='UTF-8'>
          <style>
            .container {
              width: 100%;
              max-width: 640px;
              margin-top: 10vh;
            }
          </style>
          <title>Activa tu cuenta</title>
        </head>
        <body>
          <div class='container'>
            Para acceder al sistema ingrese a la siguiente url: <a href='${url}'>${url}</a><br/>
            Los datos de acceso se detallan a continuación:
              <ul>
                <li><b>Usuario:</b></li> ${usuario}
                <li><b>Contraseña:</b></li> ${contrasena}
              </ul>
          </div>
        </body>
      </html>
    `
  }

  static armarPlantillaBloqueoCuenta(url: string) {
    return `
      <!DOCTYPE html>
      <html lang='es'>
        <head>
          <meta charset='UTF-8'>
          <style>
            .container {
              width: 100%;
              max-width: 640px;
              margin-top: 10vh;
            }
          </style>
          <title>Desbloquear cuenta</title>
        </head>
        <body>
          <div class='container'>
            Tu cuenta ha sido bloqueada temporalmente por muchos intentos fallidos de inicio de sesión.<br/>
            Para desbloquear tu cuenta haz clic en la siguiente url: <a href='${url}'>${url}</a><br/>
          </div>
        </body>
      </html>
    `
  }

  static armarPlantillaRecuperacionCuenta(url: string) {
    return `
      <!DOCTYPE html>
      <html lang='es'>
        <head>
          <meta charset='UTF-8'>
          <style>
            .container {
              width: 100%;
              max-width: 640px;
              margin-top: 10vh;
            }
          </style>
          <title>Recupera de cuenta</title>
        </head>
        <body>
          <div class='container'>
            
            Para recuperar tu cuenta haz clic en la siguiente url: <a href='${url}'>${url}</a><br/>
          </div>
        </body>
      </html>
    `
  }

  static armarPlantillaActivacionCuentaManual(url: string) {
    return `
      <!DOCTYPE html>
      <html lang='es'>
        <head>
          <meta charset='UTF-8'>
          <style>
            .container {
              width: 100%;
              max-width: 640px;
              margin-top: 10vh;
            }
          </style>
          <title>Activación de cuenta</title>
        </head>
        <body>
          <div class='container'>
            
            Para activar tu cuenta haz clic en la siguiente url: <a href='${url}'>${url}</a><br/>
          </div>
        </body>
      </html>
    `
  }

  static armarPlantillaCreacionCuenta(
    url: string,
    nombreCompleto: string,
    //roles: string,
    nombreEntidad: string
  ) {
    return `
      <!DOCTYPE html>
      <html lang='es'>

      <head>
          <meta charset='UTF-8'>
          <style>
              .container {
                  width: 100%;
              }
          </style>
          <title>¡Bienvenido/a al Sistema de Correspondencia Londra!</title>
      </head>

      <body>
          <div class='container'>
              <h4>Bienvenido(a): ${nombreCompleto} </h4>

              <p>
                  Nos complace informarte que has sido habilitado(a) exitosamente como usuario(a) del Sistema de Correspondencia
                  LONDRA de la entidad ${nombreEntidad}.
              </p>
              <p>
                A partir de este momento, tendrás acceso a opciones de configuración para gestionar de manera eficiente la correspondencia
                de nuestra entidad y contribuir significativamente a mejorar nuestros procesos.
              </p>
              <p>
                  Para acceder al sistema, simplemente sigue este enlace:
                  <a href='${url}' target="_blank">${url}</a> e inicia sesión con tus credenciales de Ciudadanía Digital.
              </p>
              <p>
                  Si en algún momento tienes alguna pregunta, requieres asistencia o necesitas ayuda para familiarizarte con el sistema,
                  nuestro equipo de soporte de la entidad estará encantado de proporcionarte la asistencia necesaria. 
                  Estamos comprometidos a estar a tu lado en cada paso del camino y garantizar que aproveches al máximo todas 
                  las funcionalidades que ofrece el sistema.
              </p>

              <p>
                  Atentamente:
              </p>
              <div>
                  El equipo de Administración Sistema de Correspondencia "LONDRA"<br/>
                  ${nombreEntidad}
              </span>
          </div>
      </body>

      </html>
    `
  }

  static armarPlantillaRecepcionarSolicitud(
    nombreEntidad: string,
    nombreCompleto: string,
    fechaCreacion: string,
    asunto: string,
    numeroHojaRuta: string,
    urlSeguimientoHR: string
  ) {
    return `
      <!DOCTYPE html>
      <html lang='es'>

      <head>
          <meta charset='UTF-8'>
          <style>
              .container {
                  width: 100%;
              }
          </style>
          <title>${nombreEntidad} - Sistema de correspondencia Londra</title>
      </head>

      <body>
          <div class='container'>
              <h4>Estimado(a): ${nombreCompleto} </h4>

              <p>
                Queremos informarte que hemos recibido exitosamente la correspondencia que ingresaste en fecha ${fechaCreacion} y la atenderemos a la brevedad posible.
              </p>
              <p>
                Tu solicitud con el asunto ${asunto} ha sido asignada con el número de hoja de ruta: ${numeroHojaRuta}.
              </p>
              <p>
                Para realizar el seguimiento de tu solicitud, te invitamos a acceder al portal de correspondencia digital de nuestra institución. 
                Puedes revisar el estado de tu solicitud desde la sección de seguimiento de hojas de ruta haciendo clic en el siguiente enlace:
              </p>
              <p>
                  <a href='${urlSeguimientoHR}' target="_blank">${urlSeguimientoHR}</a>
              </p>
              <p>
                Si encuentras alguna dificultad al acceder al enlace, 
                también puedes copiar y pegar la siguiente dirección en la barra de direcciones del navegador web de tu preferencia:
              </p>
              <p>
                ${urlSeguimientoHR}
              </p>
              <p>
                Una vez que tengamos una respuesta para tu solicitud, te la enviaremos a este mismo correo electrónico.
              </p>
              <p>
                Agradecemos tu confianza en nuestros servicios.
              </p>
              <p>
                Si tienes alguna pregunta o necesitas asistencia, no dudes en contactarnos.
              </p>
              <p>
                  Atentamente:
              </p>
              <div>
                  El equipo de Administración Sistema de Correspondencia "LONDRA"<br/>
                  ${nombreEntidad}
              </span>
          </div>
      </body>
      </html>
    `
  }
}
