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
    await expect(page.getByRole('heading', { name: productName })).toBeVisible()

    const secondPhoto = page.getByRole('button', { name: '写真2を表示' })
    await secondPhoto.click()
    await expect(secondPhoto).toHaveAttribute('aria-pressed', 'true')
    const mainPhoto = page.getByRole('img', { exact: true, name: productName })
    await expect.poll(() => mainPhoto.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)

    const lastLine = page.getByText('お手入れにはやわらかい布をお使いください。', { exact: false })
    const more = page.getByRole('button', { name: '続きを読む' })
    await expect(more).toHaveAttribute('aria-expanded', 'false')
    await expect(lastLine).toHaveCount(0)
    await more.click()
    await expect(lastLine).toBeVisible()
    const close = page.getByRole('button', { name: '閉じる' })
    await expect(close).toHaveAttribute('aria-expanded', 'true')
    await close.click()
    await expect(lastLine).toHaveCount(0)

    await page.getByRole('navigation', { name: 'パンくず' }).getByRole('link', { name: '作品一覧' }).click()
    await expect(page).toHaveURL('/product')
    await expect(listHeading).toBeVisible()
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
