import sanitizeHtml from 'sanitize-html'

export const sanitizarTexto = (texto: string, mantenerEtiquetas?: string[]) => {
  if (!texto) {
    return ''
  }
  const etiquetasPorDefecto = [
    'address',
    'article',
    'aside',
    'footer',
    'header',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'hgroup',
    'main',
    'nav',
    'section',
    'blockquote',
    'dd',
    'div',
    'dl',
    'dt',
    'figcaption',
    'figure',
    'hr',
    'li',
    'main',
    'ol',
    'p',
    'pre',
    'ul',
    'a',
    'abbr',
    'b',
    'bdi',
    'bdo',
    'br',
    'cite',
    'code',
    'data',
    'dfn',
    'em',
    'i',
    'kbd',
    'mark',
    'q',
    'rb',
    'rp',
    'rt',
    'rtc',
    'ruby',
    's',
    'samp',
    'small',
    'span',
    'strong',
    'sub',
    'sup',
    'time',
    'u',
    'var',
    'wbr',
    'caption',
    'col',
    'colgroup',
    'table',
    'tbody',
    'td',
    'tfoot',
    'th',
    'thead',
    'tr',
    'img',
    'style',
  ]
  const textoSanitizado = sanitizeHtml(texto, {
    allowedTags: mantenerEtiquetas ?? etiquetasPorDefecto,
    allowedAttributes: {
      a: ['href', 'class', 'target', 'style', 'id', 'rel'],
      img: ['href', 'src', 'class', 'style', 'width', 'height'],
      p: ['class', 'style'],
      div: ['class', 'style'],
      h1: ['class', 'style'],
      h2: ['class', 'style'],
      h3: ['class', 'style'],
      h4: ['class', 'style'],
      h5: ['class', 'style'],
      h6: ['class', 'style'],
      span: ['class', 'style'],
      ul: ['class', 'style'],
      ol: ['class', 'style'],
      li: ['class', 'style'],
      table: ['class', 'style'],
      thead: ['class', 'style'],
      tbody: ['class', 'style'],
      tr: ['class', 'style', 'colspan', 'rowspan'],
      th: ['class', 'style', 'colspan', 'rowspan'],
      td: ['class', 'style', 'colspan', 'rowspan'],
      blockquote: ['class'],
      pre: ['class'],
      i: ['class', 'style'],
      b: ['class', 'style'],
      strong: ['class', 'style'],
      u: ['class'],
      hr: ['class', 'style'],
      figure: ['class', 'style'],
      mark: ['class', 'style'],
      footer: ['class', 'style'],
      header: ['class', 'style'],
      colgroup: ['class', 'style'],
      col: ['class', 'style'],
    },
    allowedSchemes: ['data', 'http', 'https'],
    allowVulnerableTags: true,
    enforceHtmlBoundary: true,
    parseStyleAttributes: false,
    transformTags: {
      img: (tagName, attribs) => {
        const src = attribs.src || ''

        // Permitir solo si src comienza con http:// o https://
        if (!/^https?:\/\//i.test(src)) {
          return {
            tagName: 'img',
            attribs: {
              src: '',
            },
          }
        }

        return { tagName, attribs }
      },
      a: (tagName, attribs) => {
        if (attribs.target === '_blank') {
          attribs.rel = 'noopener noreferrer'
        }

        return {
          tagName,
          attribs,
        }
      },
    },
  })
  return textoSanitizado
}
