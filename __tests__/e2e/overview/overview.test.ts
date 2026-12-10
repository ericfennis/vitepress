const cards = () => page.locator('.VPOverview .card .title').allTextContents()

describe('overview', () => {
  test('leaf page renders the whole sidebar minus itself', async () => {
    await goto('/overview/')
    expect(await cards()).toEqual(['Getting Started', 'Color', 'Size'])
    expect(
      await page.locator('.VPOverview .card .description').allTextContents()
    ).toEqual(['Start here', 'Adjust the color'])

    const heading = page.locator('.VPOverview h2#basics')
    expect(await heading.textContent()).toContain('Basics')
    expect(
      await page.locator('.VPDocAsideOutline a[href="#basics"]').count()
    ).toBe(1)
  })

  test('group page renders its children', async () => {
    await goto('/overview/basics/')
    expect(await cards()).toEqual(['Color', 'Size'])
    expect(await page.locator('.VPOverview h2').count()).toBe(0)
  })

  test('cards link to their pages', async () => {
    await goto('/overview/basics/')
    await page.locator('.VPOverview .card', { hasText: 'Color' }).click()
    await page.waitForURL('**/overview/basics/color*')
    expect(await page.locator('h1').textContent()).toContain('Color')
  })

  test('custom items and token attributes', async () => {
    await goto('/overview/custom')
    const overviews = page.locator('.VPOverview')
    expect(
      await overviews.nth(0).locator('.card .title').allTextContents()
    ).toEqual(['Color', 'Size'])
    expect(
      await overviews.nth(1).locator('.card .title').allTextContents()
    ).toEqual(['Color'])
  })
})
