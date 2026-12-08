import { Metadata } from 'next'

import { getCreator } from '@/apis/creator'
import { getCarouselImages } from '@/apis/product'
import HomeTemplate from '@/app/(home)/template'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
    const title = 'アクセサリーショップ とこりり'
    const creator = await getCreator()
    const description = creator?.introduction || 'とこりりは、天然石のブレスレットを中心に、日々の装いにそっとなじむアクセサリーを作っています。'
    const image = creator && creator.apiPath ? creator.apiPath : '/logo/tocoriri_logo_ogp.png'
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

const Home = async () => {
    const carouselImages = await getCarouselImages()
    return <HomeTemplate carouselImages={carouselImages} />
}

export default Home
