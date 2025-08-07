import {
  PermisosDocumentoTablaEnum,
  PermisosEditorDocumento,
  PermisosVisorDocumento,
} from '../types'

export class PermisosDocumentosDto {
  tabla: PermisosDocumentoTablaEnum[]
  visor: PermisosVisorDocumento[]
  editor: PermisosEditorDocumento[]
}
