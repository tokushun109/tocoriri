import { expect } from 'storybook/test'

import { IProduct } from '@/features/product/type'

import { ProductDetail } from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

const mockProduct: IProduct = {
    uuid: '1',
    name: 'ハンドメイドピアス',
    description:
        'シンプルで上品なデザインのハンドメイドピアスです。\n日常使いにも特別な日にもお使いいただけます。\n\n素材: 真鍮、コットンパール\nサイズ: 約2cm',
    price: 1500,
    isActive: true,
    isRecommend: false,
    productImages: [
        { uuid: '1', apiPath: '/image/about/story.jpg', name: 'image1', displayOrder: 1 },
        { uuid: '2', apiPath: '/image/about/concept1.jpg', name: 'image2', displayOrder: 2 },
        { uuid: '3', apiPath: '/image/about/concept2.jpg', name: 'image3', displayOrder: 3 },
    ],
    target: { uuid: '1', name: 'レディース' },
    category: { uuid: '1', name: 'ピアス' },
    tags: [
        { uuid: '1', name: 'ハンドメイド' },
        { uuid: '2', name: 'シンプル' },
        { uuid: '3', name: '上品' },
    ],
    siteDetails: [
        {
            uuid: '1',
            detailUrl: 'https://creema.jp/item/1',
            salesSite: { uuid: '1', name: 'Creema' },
        },
        {
            uuid: '2',
            detailUrl: 'https://minne.com/item/2',
            salesSite: { uuid: '2', name: 'minne' },
        },
    ],
}

const meta: Meta<typeof ProductDetail> = {
    component: ProductDetail,
    args: {
        product: mockProduct,
    },
    parameters: {
        nextjs: {
            appDirectory: true,
        },
    },
}

export default meta
type Story = StoryObj<typeof ProductDetail>

export const Default: Story = {}

const mercariShopsUrl = 'https://example.test/mercari-shops'

export const WithMercariShops: Story = {
    args: {
        product: {
            ...mockProduct,
            siteDetails: [
                ...mockProduct.siteDetails,
                {
                    uuid: '3',
                    detailUrl: mercariShopsUrl,
                    salesSite: { uuid: '3', name: 'メルカリShops' },
                },
            ],
        },
    },
    play: async ({ canvas }) => {
        const link = canvas.getByRole('link', { name: /^メルカリShops$/ })
        await expect(link).toBeVisible()
        await expect(link).toHaveAttribute('href', mercariShopsUrl)
        const styles = getComputedStyle(link)
        await expect(styles.getPropertyValue('--stone').trim()).toBe('#92b5bd')
        await expect(styles.fontFamily).toContain('Hiragino Mincho ProN')
    },
}

export const WithoutTags: Story = {
    args: {
        product: {
            ...mockProduct,
            tags: [],
        },
    },
}

export const WithoutSalesLinks: Story = {
    args: {
        product: {
            ...mockProduct,
            siteDetails: [],
        },
    },
}

export const ExpensiveItem: Story = {
    args: {
        product: {
            ...mockProduct,
            name: 'プレミアムゴールドネックレス',
            price: 25000,
            description:
                '18金を使用した高級ネックレスです。\n特別な日にふさわしい上品な輝きを放ちます。\n\n素材: 18金、天然石\nサイズ: チェーン長さ 40cm\n付属品: 専用ケース、品質保証書',
            category: { uuid: '2', name: 'ネックレス' },
            tags: [
                { uuid: '1', name: 'プレミアム' },
                { uuid: '2', name: '18金' },
                { uuid: '3', name: '天然石' },
                { uuid: '4', name: 'ギフト' },
            ],
        },
    },
}

export const MensAccessory: Story = {
    args: {
        product: {
            ...mockProduct,
            name: 'メンズレザーブレスレット',
            price: 3500,
            description:
                '本革を使用したメンズ向けブレスレットです。\nシンプルなデザインで様々なスタイルに合わせやすく、\n長く愛用していただけます。\n\n素材: 本革、真鍮\nサイズ: 約18cm（調整可能）',
            target: { uuid: '2', name: 'メンズ' },
            category: { uuid: '3', name: 'ブレスレット' },
            tags: [
                { uuid: '1', name: 'レザー' },
                { uuid: '2', name: 'シンプル' },
                { uuid: '3', name: 'カジュアル' },
            ],
        },
    },
}

export const SingleImage: Story = {
    args: {
        product: {
            ...mockProduct,
            productImages: [{ uuid: '1', apiPath: '/image/about/story.jpg', name: 'image1', displayOrder: 1 }],
        },
    },
}

export const LongName: Story = { args: { product: { ...mockProduct, name: '手編みのブレスレットと天然石'.repeat(5) } } }

export const LongDescription: Story = { args: { product: { ...mockProduct, description: (mockProduct.description + '\n\n').repeat(10) } } }
export const MobileCaption: Story = { ...LongDescription, globals: { viewport: { value: 'mobile1' } } }
