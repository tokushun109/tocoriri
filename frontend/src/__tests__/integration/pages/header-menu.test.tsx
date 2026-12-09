import { describe, expect, it } from 'vitest'

import { Header } from '@/components/layouts/Header'

import { fireEvent, render, screen, within } from '../helpers'

describe('共通メニュー', () => {
    it('写真なしで5つのリンクと現在地を示し、閉じるボタンとリンクの両方で閉じる', () => {
        const { container } = render(<Header />)
        const dialog = container.querySelector('dialog')!
        // jsdom ではネイティブのダイアログ開閉を open 属性で代替する。
        dialog.showModal = () => dialog.setAttribute('open', '')
        dialog.close = () => dialog.removeAttribute('open')
        const open = screen.getByRole('button', { name: 'メニューを開く' })
        fireEvent.click(open)
        const menu = screen.getByRole('navigation', { name: 'ページ一覧' })
        expect(menu.querySelector('img')).toBeNull()
        const links = within(menu).getAllByRole('link')
        expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/product', '/about', '/link', '/contact'])
        expect(within(menu).getByRole('link', { current: 'page' })).toBe(links[0])
        fireEvent.click(screen.getByRole('button', { name: 'メニューを閉じる' }))
        expect(dialog.open).toBe(false)
        fireEvent.click(open)
        expect(dialog.open).toBe(true)
        links[1].addEventListener('click', (event) => event.preventDefault(), { once: true })
        fireEvent.click(links[1])
        expect(dialog.open).toBe(false)
    })
})
