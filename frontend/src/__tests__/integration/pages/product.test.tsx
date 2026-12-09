import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getCategories } from '@/apis/category'
import { getProductsByCategory } from '@/apis/product'
import { getTargets } from '@/apis/target'
import Product from '@/app/(contents)/product/page'

import { fireEvent, render, screen, waitFor } from '../helpers'

// APIモック
vi.mock('@/apis/category')
vi.mock('@/apis/product')
vi.mock('@/apis/target')

const mockGetCategories = vi.mocked(getCategories)
const mockGetProductsByCategory = vi.mocked(getProductsByCategory)
const mockGetTargets = vi.mocked(getTargets)

describe('Product Page Integration Test', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('読み込み前に選択された2条件をまとめて一度だけ検索する', async () => {
        mockGetCategories.mockResolvedValue([{ uuid: 'cat', name: 'リング' }])
        mockGetTargets.mockResolvedValue([{ uuid: 'women', name: 'レディース' }])
        mockGetProductsByCategory.mockResolvedValue([])
        const page = await Product()
        mockGetProductsByCategory.mockClear()
        const container = document.body.appendChild(document.createElement('div'))
        container.innerHTML = renderToString(page)
        const [category, target] = container.querySelectorAll('select')
        category.value = 'cat'
        target.value = 'women'
        render(page, { container, hydrate: true })
        await screen.findByText('条件に合う作品が見つかりませんでした。')
        expect(mockGetProductsByCategory).toHaveBeenCalledTimes(1)
        expect(mockGetProductsByCategory).toHaveBeenCalledWith(expect.objectContaining({ category: 'cat', target: 'women' }))
        expect(screen.getByText('2件適用中')).toBeInTheDocument()
    })

    it('絞り込みに失敗しても同じ条件を選び直さずに再取得できる', async () => {
        mockGetCategories.mockResolvedValue([{ uuid: 'cat', name: 'リング' }])
        mockGetTargets.mockResolvedValue([])
        mockGetProductsByCategory.mockResolvedValue([]).mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('offline'))
        render(await Product())
        fireEvent.change(screen.getByLabelText('作品の種類'), { target: { value: 'cat' } })
        fireEvent.click(await screen.findByRole('button', { name: 'もう一度読み込む' }))
        await screen.findByText('条件に合う作品が見つかりませんでした。')
        expect(mockGetProductsByCategory).toHaveBeenCalledTimes(3)
        expect(mockGetProductsByCategory.mock.calls[2]).toEqual(mockGetProductsByCategory.mock.calls[1])
        expect(screen.getByLabelText('作品の種類')).toHaveValue('cat')
        expect(screen.queryByRole('button', { name: 'もう一度読み込む' })).not.toBeInTheDocument()
    })

    it('条件の開閉で選択値と適用数を維持する', async () => {
        const media = window.matchMedia('(max-width: 640px)')
        vi.mocked(window.matchMedia).mockReturnValueOnce({ ...media, matches: true })
        mockGetCategories.mockResolvedValue([{ uuid: 'cat', name: 'リング' }])
        mockGetTargets.mockResolvedValue([{ uuid: 'women', name: 'レディース' }])
        mockGetProductsByCategory.mockResolvedValue([])
        render(await Product())
        const toggle = screen.getByText('絞り込み').closest('summary')!
        expect(toggle.closest('details')).not.toHaveAttribute('open')
        fireEvent.click(toggle)
        expect(toggle.closest('details')).toHaveAttribute('open')
        const [category, target] = screen.getAllByRole('combobox')
        fireEvent.change(category, { target: { value: 'cat' } })
        fireEvent.change(target, { target: { value: 'women' } })
        fireEvent.click(toggle)
        expect(toggle).toHaveTextContent('2件適用中')
        fireEvent.click(toggle)
        expect(category).toHaveValue('cat')
        expect(target).toHaveValue('women')
        fireEvent.change(category, { target: { value: 'all' } })
        fireEvent.change(target, { target: { value: 'all' } })
        await waitFor(() => expect(toggle).not.toHaveTextContent('適用中'))
    })
    it('商品一覧ページが正常に表示される', async () => {
        // モックデータの設定
        mockGetCategories.mockResolvedValue([
            { name: 'イヤリング', uuid: 'earrings-uuid' },
            { name: 'リング', uuid: 'rings-uuid' },
        ])

        mockGetTargets.mockResolvedValue([
            { name: '女性', uuid: 'women-uuid' },
            { name: '男性', uuid: 'men-uuid' },
        ])

        mockGetProductsByCategory.mockResolvedValue([
            {
                category: { name: 'イヤリング', uuid: 'earrings-uuid' },
                pageInfo: { hasMore: false, nextCursor: '' },
                products: [
                    {
                        uuid: 'earrings-women-1',
                        name: '女性向けイヤリング1',
                        price: 1500,
                        description: '女性向けイヤリング1の詳細',
                        isActive: true,
                        isRecommend: true,
                        category: { name: 'イヤリング', uuid: 'earrings-uuid' },
                        target: { name: '女性', uuid: 'women-uuid' },
                        tags: [],
                        productImages: [
                            {
                                apiPath: '/image/earrings-women-1.jpg',
                                name: 'earrings-women-1.jpg',
                                displayOrder: 1,
                                uuid: 'earrings-women-1-image-uuid',
                            },
                        ],
                        siteDetails: [],
                    },
                ],
            },
            {
                category: { name: 'リング', uuid: 'rings-uuid' },
                pageInfo: { hasMore: false, nextCursor: '' },
                products: [
                    {
                        uuid: 'rings-men-1',
                        name: '男性向けリング1',
                        price: 3000,
                        description: '男性向けリング1の詳細',
                        isActive: true,
                        isRecommend: false,
                        category: { name: 'リング', uuid: 'rings-uuid' },
                        target: { name: '男性', uuid: 'men-uuid' },
                        tags: [],
                        productImages: [
                            {
                                apiPath: '/image/rings-men-1.jpg',
                                name: 'rings-men-1.jpg',
                                displayOrder: 1,
                                uuid: 'rings-men-1-image-uuid',
                            },
                        ],
                        siteDetails: [],
                    },
                ],
            },
        ])

        // コンポーネントをレンダリング
        render(await Product())

        // カテゴリーの表示を確認
        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'イヤリング', level: 2 })).toBeInTheDocument()
            expect(screen.getByRole('heading', { name: 'リング', level: 2 })).toBeInTheDocument()
        })

        // 商品情報の表示を確認
        await waitFor(() => {
            expect(screen.getByText('女性向けイヤリング1')).toBeInTheDocument()
            expect(screen.getByText('男性向けリング1')).toBeInTheDocument()
            // 商品一覧では価格を表示しない
            expect(screen.queryByText('¥1,500')).not.toBeInTheDocument()
            expect(screen.queryByText('¥3,000')).not.toBeInTheDocument()
        })
    })

    it('商品がない場合でもエラーにならない', async () => {
        // モックデータの設定（商品なし）
        mockGetCategories.mockResolvedValue([])
        mockGetTargets.mockResolvedValue([])
        mockGetProductsByCategory.mockResolvedValue([])

        // コンポーネントをレンダリング
        render(await Product())

        // エラーが発生しないことを確認
        await waitFor(() => {
            expect(screen.queryByTestId('error-message')).not.toBeInTheDocument()
        })
    })

    it('API呼び出しが失敗した場合のエラーハンドリング', async () => {
        // モックでエラーを発生させる
        mockGetCategories.mockRejectedValue(new Error('API Error'))
        mockGetProductsByCategory.mockRejectedValue(new Error('API Error'))
        mockGetTargets.mockRejectedValue(new Error('API Error'))

        // エラーが投げられることを確認
        await expect(Product()).rejects.toThrow('API Error')
    })

    it('特定のカテゴリーに商品が複数ある場合の表示', async () => {
        // モックデータの設定
        mockGetCategories.mockResolvedValue([{ name: 'イヤリング', uuid: 'earrings-uuid' }])

        mockGetTargets.mockResolvedValue([{ name: '女性', uuid: 'women-uuid' }])

        mockGetProductsByCategory.mockResolvedValue([
            {
                category: { name: 'イヤリング', uuid: 'earrings-uuid' },
                pageInfo: { hasMore: false, nextCursor: '' },
                products: [
                    {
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
                        siteDetails: [],
                    },
                    {
                        uuid: 'earrings-women-2',
                        name: '女性向けイヤリング2',
                        price: 2000,
                        description: '女性向けイヤリング2の詳細',
                        isActive: true,
                        isRecommend: false,
                        category: { name: 'イヤリング', uuid: 'earrings-uuid' },
                        target: { name: '女性', uuid: 'women-uuid' },
                        tags: [],
                        productImages: [],
                        siteDetails: [],
                    },
                ],
            },
        ])

        // コンポーネントをレンダリング
        render(await Product())

        // カテゴリーの表示を確認
        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'イヤリング', level: 2 })).toBeInTheDocument()
        })

        // 複数の商品情報が表示されることを確認
        await waitFor(() => {
            expect(screen.getByText('女性向けイヤリング1')).toBeInTheDocument()
            expect(screen.getByText('女性向けイヤリング2')).toBeInTheDocument()
            // 商品一覧では価格を表示しない
            expect(screen.queryByText('¥1,500')).not.toBeInTheDocument()
            expect(screen.queryByText('¥2,000')).not.toBeInTheDocument()
        })
    })

    it('フィルタリング機能が正常に動作する', async () => {
        // モックデータの設定
        mockGetCategories.mockResolvedValue([
            { name: 'イヤリング', uuid: 'earrings-uuid' },
            { name: 'リング', uuid: 'rings-uuid' },
        ])

        mockGetTargets.mockResolvedValue([
            { name: '女性', uuid: 'women-uuid' },
            { name: '男性', uuid: 'men-uuid' },
        ])

        mockGetProductsByCategory.mockResolvedValue([
            {
                category: { name: 'イヤリング', uuid: 'earrings-uuid' },
                pageInfo: { hasMore: false, nextCursor: '' },
                products: [
                    {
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
                        siteDetails: [],
                    },
                ],
            },
        ])

        // コンポーネントをレンダリング
        render(await Product())

        // フィルタリングオプションの表示を確認
        await waitFor(() => {
            expect(screen.getByRole('option', { name: '女性' })).toBeInTheDocument()
            expect(screen.getAllByText('男性')).toHaveLength(1)
        })

        // 商品が表示されていることを確認
        await waitFor(() => {
            expect(screen.getByText('女性向けイヤリング1')).toBeInTheDocument()
        })
    })
})
