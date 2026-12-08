import { describe, expect, it, vi } from 'vitest'

import { getCarouselImages } from '@/apis/product'
import Home from '@/app/(home)/page'
import { IThumbnail } from '@/features/product/type'

import { fireEvent, render, screen } from '../helpers'
vi.mock('@/apis/product')
const photo = (uuid: string): IThumbnail => ({
    apiPath: '/image/' + uuid + '.jpg',
    product: {
        uuid,
        name: '作品' + uuid,
        category: { name: 'ブレスレット', uuid: 'cat' },
        target: { name: '女性', uuid: 'women' },
        tags: [],
        isActive: true,
        isRecommend: true,
        price: 1000,
        description: '説明',
        productImages: [],
        siteDetails: [],
    },
})
describe('トップページ', () => {
    it.each([0, 1, 2, 3])('おすすめが%d件でも一覧と紹介への導線を保つ', async (n) => {
        vi.mocked(getCarouselImages).mockResolvedValueOnce(Array.from({ length: n }, (_, i) => photo(String(i))))
        render(await Home())
        expect(screen.getByRole('heading', { level: 2, name: 'おすすめ' })).toBeInTheDocument()
        expect(screen.getByRole('heading', { level: 1, name: '好きも、大切も、編み込んで' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: '作品を見る' })).toHaveAttribute('href', '/product')
        expect(screen.getByRole('link', { name: 'とこりりについて' })).toHaveAttribute('href', '/about')
        expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(n)
        expect(Boolean(screen.queryByText(/準備しています/))).toBe(n === 0)
    })
    it('掲載順を保ち、同一作品を除いて先頭3件を詳細へつなぐ', async () => {
        vi.mocked(getCarouselImages).mockResolvedValueOnce(['B', 'B', 'A', 'C', 'D'].map(photo))
        render(await Home())
        expect(screen.getAllByRole('link', { name: /ブレスレット/ }).map((a) => a.getAttribute('href'))).toEqual([
            '/product/B',
            '/product/A',
            '/product/C',
        ])
    })
    it('写真の配信失敗後も作品名とリンクを残す', async () => {
        vi.mocked(getCarouselImages).mockResolvedValueOnce([photo('A'), photo('B')])
        render(await Home())
        const card = screen.getByRole('link', { name: /作品A/ })
        fireEvent.error(card.querySelector('img')!)
        expect(screen.getByText('写真を表示できません')).toBeInTheDocument()
        expect(card).toHaveAttribute('href', '/product/A')
        expect(screen.getByRole('link', { name: /作品B/ }).querySelector('img')).toBeInTheDocument()
    })
    it('通信失敗はエラー画面へ伝え、再取得後は作品を表示する', async () => {
        vi.mocked(getCarouselImages)
            .mockRejectedValueOnce(new Error('API Error'))
            .mockResolvedValueOnce([photo('A')])
        await expect(Home()).rejects.toThrow('API Error')
        render(await Home())
        expect(screen.getByRole('link', { name: /作品A/ })).toHaveAttribute('href', '/product/A')
    })
})
