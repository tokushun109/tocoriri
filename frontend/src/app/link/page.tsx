import { PublicShell } from '@/components/layouts/PublicShell'

import { DESCRIPTION, HERO_IMAGE, SHOP_LINKS, SOCIAL_LINKS } from './constants'
import LinkTemplate from './template'

import type { Metadata } from 'next'

export function generateMetadata(): Metadata {
    const title = 'リンク集 | とこりり'
    const description = `${DESCRIPTION}「とこりり」の販売ショップ、お問い合わせフォーム、SNSへのリンク集です。`
    const image = {
        alt: HERO_IMAGE.alt,
        height: HERO_IMAGE.height,
        url: HERO_IMAGE.src,
        width: HERO_IMAGE.width,
    }

    return {
        alternates: { canonical: '/link' },
        description,
        metadataBase: new URL(process.env.DOMAIN_URL || ''),
        openGraph: { description, images: [image], title, type: 'website', url: '/link' },
        title,
        twitter: { card: 'summary_large_image', description, images: [image], title },
    }
}

const LinkPage = () => (
    <PublicShell isLinkPage>
        <LinkTemplate shopLinks={SHOP_LINKS} socialLinks={SOCIAL_LINKS} />
    </PublicShell>
)
export default LinkPage
