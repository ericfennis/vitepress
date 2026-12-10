const cards = () =>
  page.locator('.VPOverview .VPLinkCard .title').allTextContents()

describe('overview', () => {
  test('leaf page renders the whole sidebar minus itself, groups past the depth limit show their children', async () => {
    await goto('/overview/')
    expect(await cards()).toEqual([
      'Getting Started',
      'Routing',
      'Deploy',
      'Theming'
    ])
    expect(
      await page
        .locator('.VPOverview .VPLinkCard .description')
        .allTextContents()
    ).toEqual(['Start here', 'How files map to URLs'])

    const heading = page.locator('.VPOverview h2#concepts')
    expect(await heading.textContent()).toContain('Concepts')
    expect(
      await page.locator('.VPDocAsideOutline a[href="#concepts"]').count()
    ).toBe(1)
  })

  test('group page renders its children, nested groups as sections', async () => {
    await goto('/overview/concepts/')
    expect(await cards()).toEqual(['Routing', 'Deploy', 'Theming'])
    expect(await page.locator('.VPOverview h2').allTextContents()).toEqual([
      expect.stringContaining('Advanced')
    ])
  })

  test('cards link to their pages', async () => {
    await goto('/overview/concepts/')
    await page
      .locator('.VPOverview .VPLinkCard', { hasText: 'Routing' })
      .click()
    await page.waitForURL('**/overview/concepts/routing*')
    expect(await page.locator('h1').textContent()).toContain('Routing')
  })

  test('custom items and token attributes', async () => {
    await goto('/overview/custom')
    const overviews = page.locator('.VPOverview')
    expect(
      await overviews.nth(0).locator('.VPLinkCard .title').allTextContents()
    ).toEqual(['Routing', 'Deploy', 'Theming'])
    expect(
      await overviews.nth(1).locator('.VPLinkCard .title').allTextContents()
    ).toEqual(['Routing', 'Theming'])
  })
})
