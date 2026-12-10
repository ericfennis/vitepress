import { MarkdownItAsync } from 'markdown-it-async'
import {
  overviewPlugin,
  parseOverviewAttrs,
  type OverviewPluginOptions
} from 'node/markdown/plugins/overview'

function render(src: string, options?: OverviewPluginOptions) {
  const md = new MarkdownItAsync({ html: true })
  overviewPlugin(md, options)
  return md.render(src)
}

describe('node/markdown/plugins/overview', () => {
  test('replaces the token with the component', () => {
    expect(render('[[overview]]')).toBe('<VPOverview />\n')
  })

  test('passes attributes as props', () => {
    expect(render('[[overview link="/guide/" depth=1 exclude="/a, /b"]]')).toBe(
      '<VPOverview link="/guide/" depth="1" exclude="/a, /b" />\n'
    )
  })

  test('escapes attribute values', () => {
    expect(render(`[[overview link='/"><script>']]`)).toBe(
      '<VPOverview link="/&quot;&gt;&lt;script&gt;" />\n'
    )
  })

  test('applies site-wide defaults, overridden per token', () => {
    expect(render('[[overview level=3]]', { depth: 1, level: 2 })).toBe(
      '<VPOverview depth="1" level="3" />\n'
    )
  })

  test('uses a custom component name', () => {
    expect(render('[[overview]]', { component: 'MyOverview' })).toBe(
      '<MyOverview />\n'
    )
  })

  test('ignores the token inside text, code and with trailing content', () => {
    expect(render('see [[overview]] here')).not.toContain('VPOverview')
    expect(render('    [[overview]]')).not.toContain('VPOverview')
    expect(render('```\n[[overview]]\n```')).not.toContain('<VPOverview')
    expect(render('[[overview]] text')).not.toContain('VPOverview')
  })

  test('works between paragraphs', () => {
    expect(render('foo\n[[overview]]\nbar')).toContain('<VPOverview />')
  })

  test('ignores unknown attributes', () => {
    expect(parseOverviewAttrs('foo=1 depth=2 onclick="x"')).toEqual({
      depth: '2'
    })
  })
})
