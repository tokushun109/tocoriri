import { describe, expect, it } from 'vitest'

import ErrorPage from '@/app/error'
import NotFoundPage from '@/app/not-found'
import { Notice } from '@/components/layouts/Notice'

import { render, screen } from '../helpers'
describe('公開ページの復帰先', () => {
    it('不明なURLから作品一覧へ戻れる', () => {
        render(<NotFoundPage />)
        expect(screen.getByRole('link', { name: '作品一覧へ' })).toHaveAttribute('href', '/product')
    })
    it('一般エラーではトップへ戻れる', () => {
        render(<ErrorPage />)
        expect(screen.getByRole('heading', { name: 'ページを表示できませんでした' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'トップページに戻る' })).toHaveAttribute('href', '/')
    })
    it('メンテナンス時は通常ナビを隠す', () => {
        render(<Notice state="maintenance" />)
        expect(screen.getByRole('heading', { name: 'ただいまメンテナンス中です' })).toBeInTheDocument()
        expect(screen.queryByRole('navigation')).toBeNull()
        expect(screen.queryByRole('link')).toBeNull()
    })
})
