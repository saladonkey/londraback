export const cantidadMaximaArchivos =
  Number(process.env.CANTIDAD_MAX_ARCHIVOS) || 10

export enum TipoExtension {
  PDF = 'pdf | PDF',
  PNG = 'png | PNG',
  CSV = 'csv | CSV | xlsx | XLSX | xls | XLS',
  DOC = 'doc',
  DOCX = 'docx',
  JPG = 'jpg',
  JPEG = 'jpeg',
  GIF = 'gif',
  MP4 = 'mp4',
  MP3 = 'mp3',
  WAV = 'wav',
  OGG = 'ogg',
  WEBM = 'webm',
  ZIP = 'zip',
  RAR = 'rar',
  TXT = 'txt',
  PPT = 'ppt',
  PPTX = 'pptx',
  XLSM = 'xlsm',
  XML = 'xml',
  SVG = 'svg',
  JSON = 'json',
}

export enum UploadExtension {
  PDF = 'pdf',
  PNG = 'png',
  CSV = 'csv',
  JPEG = 'jpeg',
  JPG = 'jpg',
}
