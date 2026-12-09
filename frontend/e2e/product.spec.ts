import { expect, test } from '@playwright/test'

const productName = '天然石のブレスレット'
const detailPath = '/product/11111111-1111-4111-8111-111111111111'

test('作品を絞り込み、詳細で写真と説明を操作して一覧へ戻る', async ({ isMobile, page }) => {
    const listHeading = page.getByRole('heading', { name: '作品一覧', exact: true })
    const otherProduct = page.getByRole('link', { name: '小さなイヤリング' })
    await page.goto('/product')
    await expect(listHeading).toBeVisible()
    await expect(otherProduct).toBeVisible()
    if (isMobile) await page.locator('summary').filter({ hasText: '絞り込み' }).click()
    await page.getByRole('combobox', { name: '作品の種類' }).selectOption({ label: 'ブレスレット' })
    await expect(otherProduct).toHaveCount(0)
    await page.getByRole('link', { name: productName }).click()
    await expect(page).toHaveURL(detailPath)
    const productHeading = page.getByRole('heading', { name: productName })
    const mainPhoto = page.getByRole('img', { exact: true, name: productName })
    await expect(productHeading).toBeVisible()
    await expect(page.getByRole('article')).toHaveCSS('display', 'grid')
    if (!isMobile) {
        const [photo, heading] = await Promise.all([mainPhoto.boundingBox(), productHeading.boundingBox()])
        expect(photo && heading && photo.x + photo.width < heading.x).toBe(true)
    }

    const shop = page.getByRole('link', { name: 'メルカリShops' })
    await expect(shop).toHaveAttribute('href', 'https://example.test/bracelet')
    await expect(shop).toHaveCSS('--stone', '#92b5bd')

    const secondPhoto = page.getByRole('button', { name: '写真2を表示' })
    await secondPhoto.click()
    await expect(secondPhoto).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => mainPhoto.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)

    const description = page.getByRole('region', { name: '作品について' })
    await expect(description.getByRole('heading', { name: '作品について' })).toBeVisible()
    await expect(description).toHaveCSS('background-color', 'rgb(248, 243, 235)')
    const lastLine = description.getByText('お手入れにはやわらかい布をお使いください。', { exact: false })
    const more = description.getByRole('button', { name: '続きを読む' })
    await expect(more).toHaveAttribute('aria-expanded', 'false')
    const collapsed = await more.evaluate((button) => {
        const text = document.getElementById(button.getAttribute('aria-controls') ?? '')!
        const bounds = text.getBoundingClientRect()
        return {
            lines: Math.round(bounds.height / parseFloat(getComputedStyle(text).lineHeight)),
            buttonBelow: button.getBoundingClientRect().top >= bounds.bottom,
        }
    })
    expect(collapsed.lines).toBeLessThanOrEqual(isMobile ? 3 : 8)
    expect(collapsed.buttonBelow).toBe(true)
    await expect(lastLine).toHaveCount(0)
    await more.click()
    await expect(lastLine).toBeVisible()
    const close = description.getByRole('button', { name: '閉じる' })
    await expect(close).toHaveAttribute('aria-expanded', 'true')
    await close.click()
    await expect(lastLine).toHaveCount(0)

    await page.getByRole('navigation', { name: 'パンくず' }).getByRole('link', { name: '作品一覧' }).click()
    await expect(page).toHaveURL('/product')
    await expect(listHeading).toBeVisible()
})

test('短い説明は最初から全文を専用セクションで読める', async ({ isMobile, page }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 800 })
    await page.goto('/product/22222222-2222-4222-8222-222222222222')
    await expect(page.getByRole('heading', { name: '小さなイヤリング' })).toBeVisible()
    const description = page.getByRole('region', { name: '作品について' })
    await expect(description.locator('p[id]')).toHaveText('淡い色の天然石を使ったイヤリングです。')
    await expect(description.getByRole('button', { name: '続きを読む' })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

for (const [description, id] of [
    ['形式が不正な', 'invalid-product-id'],
    ['登録されていない', '00000000-0000-4000-8000-000000000001'],
]) {
    test(`${description}作品URLは404を返し、一覧へ戻れる`, async ({ page }) => {
        const response = await page.goto(`/product/${id}`)
        expect(response?.status()).toBe(404)
        await expect(page.getByRole('heading', { name: 'ページが見つかりませんでした' })).toBeVisible()
        await page.getByRole('link', { name: '作品一覧へ' }).click()
        await expect(page).toHaveURL('/product')
    })
}
