import { Metadata } from 'next'

import { getCreator } from '@/apis/creator'
import { getCarouselImages } from '@/apis/product'
import HomeTemplate from '@/app/(home)/template'
import { getShareMetadata } from '@/features/site/shareMetadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
    const title = 'アクセサリーショップ とこりり'
    const creator = await getCreator()
    const description = creator?.introduction || 'とこりりは、天然石のブレスレットを中心に、日々の装いにそっとなじむアクセサリーを作っています。'
    return {
        ...getShareMetadata('/'),
        metadataBase: new URL(process.env.DOMAIN_URL || ''),
        title,
        description,
    }
}

const Home = async () => {
    const carouselImages = await getCarouselImages()
    return <HomeTemplate carouselImages={carouselImages} />
}

export default Home
