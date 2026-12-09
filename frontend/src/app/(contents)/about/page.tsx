import { Metadata } from 'next'

import { getCreator } from '@/apis/creator'
import AboutTemplate from '@/app/(contents)/about/template'
import { getShareMetadata } from '@/features/site/shareMetadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
    const title = 'とこりりについて | とこりり'
    const creator = await getCreator()
    const description = creator?.introduction || 'とこりりは、天然石のブレスレットを中心に、日々の装いにそっとなじむアクセサリーを作っています。'
    return {
        ...getShareMetadata('/about'),
        metadataBase: new URL(process.env.DOMAIN_URL || ''),
        title,
        description,
    }
}

export default AboutTemplate
