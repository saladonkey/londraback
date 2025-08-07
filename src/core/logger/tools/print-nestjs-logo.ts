import { printLogo } from './print-logo'

const DEFAULT_LOGO = `
      ██       ██████  ███    ██ ██████  ██████   █████      
      ██      ██    ██ ████   ██ ██   ██ ██   ██ ██   ██     
      ██      ██    ██ ██ ██  ██ ██   ██ ██████  ███████     
      ██      ██    ██ ██  ██ ██ ██   ██ ██   ██ ██   ██     
      ███████  ██████  ██   ████ ██████  ██   ██ ██   ██
      backend
  `

export function printNestJSLogo(logo = DEFAULT_LOGO) {
  printLogo(logo)
}
