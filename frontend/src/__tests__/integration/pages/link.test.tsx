import { afterEach, describe, expect, it, vi } from 'vitest'

import { SHOP_LINKS, SOCIAL_LINKS } from '@/app/link/constants'
import LinkPage, { generateMetadata } from '@/app/link/page'
import LinkTemplate from '@/app/link/template'

import { render, screen, within } from '../helpers'

describe('Link Page Integration Test', () => {
    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('3ショップの案内、お問い合わせ、Instagramを分けて表示する', () => {
        render(<LinkPage />)

        expect(screen.getByRole('heading', { level: 1, name: '天然石と手編みのアクセサリー' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'メニューを開く' })).toBeInTheDocument()
        const footer = within(screen.getByRole('contentinfo'))
        expect(screen.getByRole('img', { name: /シトリンとローズクォーツ.*双星の光/ })).toHaveAttribute('src', '/image/renewal/link.webp')
        expect(footer.getAllByRole('link')).toHaveLength(1)
        expect(footer.getByRole('link', { name: 'プライバシーポリシー' })).toHaveAttribute('href', '/privacy')
        expect(footer.queryByRole('button')).toBeNull()
        expect(footer.getByText('© tocoriri')).toBeInTheDocument()
        const workNavigation = screen.getByRole('navigation', { name: '作品を見る・購入する' })
        expect(workNavigation).toHaveAccessibleDescription('お使いのショップをお選びください。')
        const workLinks = within(workNavigation).getAllByRole('link')
        expect(workLinks.map((link) => [link.getAttribute('aria-label'), link.getAttribute('href'), link.getAttribute('target')])).toEqual([
            ['Creemaの作品一覧', 'https://www.creema.jp/c/tku_accessory/item/onsale', '_blank'],
            ['minneの作品一覧', 'https://minne.com/@tku001', '_blank'],
            ['メルカリShopsの作品一覧', 'https://mercari-shops.com/shops/jzQWRyiKK67Q4FR5q75PMZ', '_blank'],
        ])

        const inquiryNavigation = screen.getByRole('navigation', { name: 'お問い合わせ' })
        const inquiryLink = within(inquiryNavigation).getByRole('link', { name: 'お問い合わせ' })
        expect(inquiryLink).toHaveAttribute('href', '/contact')
        expect(inquiryLink).not.toHaveAttribute('target')

        const socialNavigation = screen.getByRole('navigation', { name: 'SNS' })
        expect(within(screen.getByRole('main')).getAllByRole('navigation')).toEqual([workNavigation, inquiryNavigation, socialNavigation])
        const instagramLink = within(socialNavigation).getByRole('link', { name: 'Instagram' })
        expect(instagramLink).toHaveAttribute('href', 'https://www.instagram.com/tocoriri/')
        expect(within(instagramLink).getByTestId('InstagramIcon')).toBeInTheDocument()
        expect(within(socialNavigation).queryByRole('heading')).not.toBeInTheDocument()
    })

    it('SNSが2件以上ならSNS見出しと各リンクを表示する', () => {
        render(<LinkTemplate shopLinks={SHOP_LINKS} socialLinks={[...SOCIAL_LINKS, { href: 'https://example.com/social', name: '追加のSNS' }]} />)

        const socialNavigation = screen.getByRole('navigation', { name: 'SNS' })
        expect(within(socialNavigation).getByRole('heading', { name: 'SNS' })).toBeInTheDocument()
        expect(within(socialNavigation).getAllByRole('link')).toHaveLength(2)
        expect(within(socialNavigation).getByRole('link', { name: '追加のSNS' })).toHaveAttribute('href', 'https://example.com/social')
    })

    it.each(['http://localhost:3000', 'https://tocoriri.com'])('設定されたドメイン %s と作品画像で公開メタデータを作る', (domain) => {
        vi.stubEnv('DOMAIN_URL', domain)

        const metadata = generateMetadata()
        expect(metadata.metadataBase?.origin).toBe(domain)
        expect(metadata.description).toContain('お問い合わせフォーム')
        expect(metadata.alternates?.canonical).toBe('/link')
        expect(metadata.openGraph).toMatchObject({
            images: [{ height: 630, url: '/image/renewal/share/shops.jpg', width: 1200 }],
            title: '販売先・SNS｜とこりり',
        })
    })
})
