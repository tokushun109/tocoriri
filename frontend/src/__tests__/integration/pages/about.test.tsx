import { describe, expect, it } from 'vitest'

import About from '@/app/(contents)/about/page'

import { render, screen } from '../helpers'

describe('とこりりについて', () => {
    it('ブランドの想い、手仕事、選ぶ楽しさを順に紹介する', () => {
        render(<About />)
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('とこりりについて')
        expect(screen.getAllByRole('heading', { level: 2 }).map((el) => el.textContent)).toEqual([
            '好きも、大切も、編み込んで',
            '小さなところまで、丁寧に。',
            'あなただけの、好きと大切。',
        ])
        expect(screen.getByText(/天然石のブレスレットを中心に/)).toBeInTheDocument()
        expect(screen.getByText(/手作業で仕立てています/)).toBeInTheDocument()
        expect(screen.getByText(/ここで見つかりますように/)).toBeInTheDocument()
        const images = screen.getAllByRole('img')
        expect(images).toHaveLength(4)
        images.forEach((image) => expect(image).toHaveAccessibleName())
    })

    it('本文のリンクは作品一覧とパンくずに限定し、販売先・SNSの一覧を置かない', () => {
        render(<About />)
        expect(screen.getByRole('link', { name: '作品を見る' })).toHaveAttribute('href', '/product')
        expect(screen.getByRole('link', { name: 'トップ' })).toHaveAttribute('href', '/')
        expect(screen.getAllByRole('link')).toHaveLength(2)
        expect(screen.queryByText('販売先・SNS')).not.toBeInTheDocument()
    })
})
