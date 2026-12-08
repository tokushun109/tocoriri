import { Metadata } from 'next'

import { getCreator } from '@/apis/creator'
import AboutTemplate from '@/app/(contents)/about/template'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
    const title = 'とこりりについて | とこりり'
    const creator = await getCreator()
    const description = creator?.introduction || 'とこりりは、天然石のブレスレットを中心に、日々の装いにそっとなじむアクセサリーを作っています。'
    const image = creator && creator.apiPath ? creator.apiPath : '/image/about/story.jpg'
    return {
        metadataBase: new URL(process.env.DOMAIN_URL || ''),
        title,
        description,
        openGraph: {
            title,
            description,
            type: 'website',
            images: [image],
        },
        twitter: {
            title,
            description,
            images: [image],
        },
    }
}

export default AboutTemplate
