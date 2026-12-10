// markdown-it plugin for the `[[overview]]` syntax. It replaces the token
// with the overview component, which renders link cards for the current
// page's sidebar children at runtime.

import type { MarkdownItAsync } from 'markdown-it-async'

import { escapeHtml } from '../../shared'

export interface OverviewPluginOptions {
  /**
   * Name of the component the `[[overview]]` token is replaced with. The
   * default theme registers `VPOverview` globally. Custom themes can register
   * their own component under this name, or use another one.
   * @default 'VPOverview'
   */
  component?: string
  /**
   * Default number of nested group levels rendered as sub-headings.
   * @default 2
   */
  depth?: number
  /**
   * Default heading level used for group sub-headings.
   * @default 2
   */
  level?: number
}

const OVERVIEW_RE = /^\[\[overview(?:\s+([^\]]*?))?\s*\]\]$/
const ATTR_RE = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))/g
const ALLOWED_ATTRS = new Set(['link', 'depth', 'level', 'exclude'])

/**
 * Parse `key="value" key=value` pairs. Unknown keys are ignored.
 */
export function parseOverviewAttrs(input = ''): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const match of input.matchAll(ATTR_RE)) {
    const key = match[1]
    if (!ALLOWED_ATTRS.has(key)) continue
    attrs[key] = match[2] ?? match[3] ?? match[4] ?? ''
  }
  return attrs
}

export const overviewPlugin = (
  md: MarkdownItAsync,
  options: OverviewPluginOptions = {}
) => {
  const component = options.component || 'VPOverview'

  md.block.ruler.before(
    'paragraph',
    'overview',
    (state, startLine, _endLine, silent) => {
      const start = state.bMarks[startLine] + state.tShift[startLine]
      const max = state.eMarks[startLine]

      // indented code block
      if (state.sCount[startLine] - state.blkIndent >= 4) return false
      // fast check for `[[`
      if (
        state.src.charCodeAt(start) !== 0x5b /* [ */ ||
        state.src.charCodeAt(start + 1) !== 0x5b
      )
        return false

      const line = state.src.slice(start, max).trim()
      const match = line.match(OVERVIEW_RE)
      if (!match) return false
      if (silent) return true

      const attrs: Record<string, string> = {}
      if (options.depth != null) attrs.depth = String(options.depth)
      if (options.level != null) attrs.level = String(options.level)
      Object.assign(attrs, parseOverviewAttrs(match[1]))

      const attrString = Object.entries(attrs)
        .map(([key, value]) => ` ${key}="${escapeHtml(value)}"`)
        .join('')

      state.line = startLine + 1
      const token = state.push('html_block', '', 0)
      token.map = [startLine, state.line]
      token.content = `<${component}${attrString} />\n`
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] }
  )
}
