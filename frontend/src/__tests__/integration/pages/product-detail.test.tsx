import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getProduct } from '@/apis/product'
import ProductDetail from '@/app/(contents)/product/[uuid]/page'
import { ApiError } from '@/utils/error'

import { fireEvent, render, screen, waitFor } from '../helpers'

// APIモック
vi.mock('@/apis/product')

// next/navigationモック
vi.mock('next/navigation', async (importOriginal) => {
    const actual = await importOriginal<typeof import('next/navigation')>()
    return {
        ...actual,
        notFound: vi.fn(() => {
            throw new Error('NEXT_NOT_FOUND')
        }),
        useRouter: vi.fn(() => ({
            push: vi.fn(),
            replace: vi.fn(),
            back: vi.fn(),
            forward: vi.fn(),
            refresh: vi.fn(),
            prefetch: vi.fn(),
        })),
    }
})

const mockGetProduct = vi.mocked(getProduct)

describe('Product Detail Page Integration Test', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('商品詳細ページが正常に表示される', async () => {
        // モックデータの設定
        mockGetProduct.mockResolvedValue({
            uuid: 'earrings-women-1',
            name: '女性向けイヤリング1',
            price: 1500,
            description: '女性向けイヤリング1の詳細\n日常使いにも特別な日にもお使いいただけます。',
            isActive: true,
            isRecommend: true,
            category: { name: 'イヤリング', uuid: 'earrings-uuid' },
            target: { name: '女性', uuid: 'women-uuid' },
            tags: [
                { name: 'ハンドメイド', uuid: 'handmade-uuid' },
                { name: 'シンプル', uuid: 'simple-uuid' },
            ],
            productImages: [
                {
                    apiPath: '/image/earrings-women-1.jpg',
                    name: 'earrings-women-1.jpg',
                    displayOrder: 1,
                    uuid: 'earrings-women-1-image-uuid',
                },
                {
                    apiPath: '/image/earrings-women-1-2.jpg',
                    name: 'earrings-women-1-2.jpg',
                    displayOrder: 2,
                    uuid: 'earrings-women-1-2-image-uuid',
                },
            ],
            siteDetails: [
                {
                    uuid: 'site-detail-1',
                    detailUrl: 'https://example.com/product/1',
                    salesSite: { name: 'ECサイト1', uuid: 'site-1-uuid' },
                },
            ],
        })

        // コンポーネントをレンダリング
        const params = Promise.resolve({ uuid: 'earrings-women-1' })
        const consoleError = vi.spyOn(console, 'error')
        try {
            render(await ProductDetail({ params }))
            expect(consoleError.mock.calls.map(([message]) => message)).not.toContainEqual(
                expect.stringContaining('Encountered two children with the same key'),
            )
        } finally {
            consoleError.mockRestore()
        }

        expect(screen.queryByRole('link', { name: '作品についてお問い合わせ' })).not.toBeInTheDocument()

        // 商品情報の表示を確認
        await waitFor(() => {
            expect(screen.getAllByText('女性向けイヤリング1')).toHaveLength(2)
            expect(screen.getByText('価格は各販売サイトにてご確認ください')).toBeInTheDocument()
            expect(screen.getByText(/女性向けイヤリング1の詳細/)).toBeInTheDocument()
            expect(screen.getByText(/日常使いにも特別な日にもお使いいただけます。/)).toBeInTheDocument()
        })

        // カテゴリーとターゲットの表示を確認
        await waitFor(() => {
            expect(screen.getByText('イヤリング')).toBeInTheDocument()
            expect(screen.getByText('女性')).toBeInTheDocument()
        })

        // タグの表示を確認
        await waitFor(() => {
            expect(screen.getByText('ハンドメイド')).toBeInTheDocument()
            expect(screen.getByText('シンプル')).toBeInTheDocument()
        })

        // 画像の表示を確認
        await waitFor(() => {
            const images = screen.getAllByRole('img')
            expect(images.length).toBeGreaterThanOrEqual(2)
        })
        fireEvent.error(screen.getByAltText('女性向けイヤリング1 2'))
        expect(screen.getByRole('button', { name: '写真2を表示' })).toHaveTextContent('2')
        fireEvent.click(screen.getByRole('button', { name: '次の写真' }))
        expect(screen.getByAltText('女性向けイヤリング1')).toHaveAttribute('src', '/image/earrings-women-1-2.jpg')
        expect(screen.getByRole('button', { name: '写真2を表示' })).toHaveAttribute('aria-pressed', 'true')
        fireEvent.click(screen.getByRole('button', { name: '前の写真' }))
        expect(screen.getByRole('button', { name: '写真1を表示' })).toHaveAttribute('aria-pressed', 'true')
        fireEvent.error(screen.getByAltText('女性向けイヤリング1'))
        expect(screen.getByText('写真を表示できません')).toBeInTheDocument()
        expect(screen.getByAltText('女性向けイヤリング1 1')).toBeInTheDocument()
    })

    it.each([
        ['形式が不正な作品ID', 'invalid-product-id', 400],
        ['登録されていない作品ID', '00000000-0000-4000-8000-000000000001', 404],
    ])('%sは404にする', async (_label, uuid, status) => {
        mockGetProduct.mockRejectedValueOnce(new ApiError(new Response(null, { status })))
        const params = Promise.resolve({ uuid })
        await expect(ProductDetail({ params })).rejects.toThrow('NEXT_NOT_FOUND')
    })

    it.each([new ApiError(new Response(null, { status: 503 })), new Error('offline')])('通信障害は一般エラー画面に渡す %s', async (error) => {
        mockGetProduct.mockRejectedValueOnce(error)
        await expect(ProductDetail({ params: Promise.resolve({ uuid: 'sample' }) })).rejects.toBe(error)
    })

    it('画像がない商品の場合でも正常に表示される', async () => {
        // モックデータの設定（画像なし）
        mockGetProduct.mockResolvedValue({
            uuid: 'earrings-women-1',
            name: '女性向けイヤリング1',
            price: 1500,
            description: '女性向けイヤリング1の詳細',
            isActive: true,
            isRecommend: true,
            category: { name: 'イヤリング', uuid: 'earrings-uuid' },
            target: { name: '女性', uuid: 'women-uuid' },
            tags: [],
            productImages: [], // 画像なし
            siteDetails: [],
        })

        // コンポーネントをレンダリング
        const params = Promise.resolve({ uuid: 'earrings-women-1' })
        render(await ProductDetail({ params }))

        // 商品情報の表示を確認
        await waitFor(() => {
            expect(screen.getAllByText('女性向けイヤリング1')).toHaveLength(2)
            expect(screen.getByText('現在、販売先の掲載はありません。')).toBeInTheDocument()
            expect(screen.queryByRole('button', { name: '次の写真' })).not.toBeInTheDocument()
        })

        // エラーが発生しないことを確認
        await waitFor(() => {
            expect(screen.queryByTestId('error-message')).not.toBeInTheDocument()
        })
    })

    it('販売サイトのリンクが正常に表示される', async () => {
        // モックデータの設定
        mockGetProduct.mockResolvedValue({
            uuid: 'earrings-women-1',
            name: '女性向けイヤリング1',
            price: 1500,
            description: '女性向けイヤリング1の詳細',
            isActive: true,
            isRecommend: true,
            category: { name: 'イヤリング', uuid: 'earrings-uuid' },
            target: { name: '女性', uuid: 'women-uuid' },
            tags: [],
            productImages: [],
            siteDetails: [
                {
                    uuid: 'site-detail-1',
                    detailUrl: 'https://creema.jp/item/1',
                    salesSite: { name: 'Creema', uuid: 'creema-uuid' },
                },
                {
                    uuid: 'site-detail-2',
                    detailUrl: 'https://minne.com/item/1',
                    salesSite: { name: 'minne', uuid: 'minne-uuid' },
                },
            ],
        })

        // コンポーネントをレンダリング
        const params = Promise.resolve({ uuid: 'earrings-women-1' })
        render(await ProductDetail({ params }))

        // 販売サイトリンクの表示を確認
        await waitFor(() => {
            expect(screen.getByText('Creema')).toBeInTheDocument()
            expect(screen.getByText('minne')).toBeInTheDocument()
        })

        // ボタンが正しく表示されていることを確認
        await waitFor(() => {
            const creemaButton = screen.getByRole('link', { name: /Creema/i })
            const minneButton = screen.getByRole('link', { name: /minne/i })
            expect(creemaButton).toHaveAttribute('href', 'https://creema.jp/item/1')
            expect(minneButton).toHaveAttribute('href', 'https://minne.com/item/1')
        })
    })

    it('タグが多い場合でも正常に表示される', async () => {
        // モックデータの設定（多数のタグ）
        mockGetProduct.mockResolvedValue({
            uuid: 'earrings-women-1',
            name: '女性向けイヤリング1',
            price: 1500,
            description: '女性向けイヤリング1の詳細',
            isActive: true,
            isRecommend: true,
            category: { name: 'イヤリング', uuid: 'earrings-uuid' },
            target: { name: '女性', uuid: 'women-uuid' },
            tags: [
                { name: 'ハンドメイド', uuid: 'handmade-uuid' },
                { name: 'シンプル', uuid: 'simple-uuid' },
                { name: '上品', uuid: 'elegant-uuid' },
                { name: 'カジュアル', uuid: 'casual-uuid' },
                { name: 'ビジネス', uuid: 'business-uuid' },
            ],
            productImages: [],
            siteDetails: [],
        })

        // コンポーネントをレンダリング
        const params = Promise.resolve({ uuid: 'earrings-women-1' })
        render(await ProductDetail({ params }))

        // すべてのタグが表示されることを確認
        await waitFor(() => {
            expect(screen.getByText('ハンドメイド')).toBeInTheDocument()
            expect(screen.getByText('シンプル')).toBeInTheDocument()
            expect(screen.getByText('上品')).toBeInTheDocument()
            expect(screen.getByText('カジュアル')).toBeInTheDocument()
            expect(screen.getByText('ビジネス')).toBeInTheDocument()
        })
    })
})
