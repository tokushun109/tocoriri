import { PublicShell } from '@/components/layouts/PublicShell'
import { getShareMetadata } from '@/features/site/shareMetadata'

import { DESCRIPTION, SHOP_LINKS, SOCIAL_LINKS } from './constants'
import LinkTemplate from './template'

import type { Metadata } from 'next'

export function generateMetadata(): Metadata {
    const title = 'リンク集 | とこりり'
    const description = `${DESCRIPTION}「とこりり」の販売ショップ、お問い合わせフォーム、SNSへのリンク集です。`
    return {
        ...getShareMetadata('/link'),
        alternates: { canonical: '/link' },
        description,
        metadataBase: new URL(process.env.DOMAIN_URL || ''),
        title,
    }
}

const LinkPage = () => (
    <PublicShell isLinkPage>
        <LinkTemplate shopLinks={SHOP_LINKS} socialLinks={SOCIAL_LINKS} />
    </PublicShell>
)
export default LinkPage
