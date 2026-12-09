import type { Metadata } from 'next'

const shareCards = {
    '/': {
        title: 'とこりり｜天然石と手編みのアクセサリー',
        description: '日々の装いにそっとなじむ、天然石のブレスレットを手編みで作っています。',
        file: 'home.jpg',
        alt: '白いブラウスに天然石のブレスレットを合わせた手元',
    },
    '/about': {
        title: 'とこりりについて',
        description: '天然石の色や糸の組み合わせを選び、ブレスレットを手編みで仕立てる、とこりりのものづくり。',
        file: 'about.jpg',
        alt: '糸を指で引き、ブレスレットを編む手元',
    },
    '/contact': {
        title: 'お問い合わせ｜とこりり',
        description: 'お問い合わせ・ご意見・ご相談はこちらから。',
        file: 'contact.jpg',
        alt: '白地に絹の波をあしらった、tocoririの文字',
    },
    '/link': {
        title: '販売先・SNS｜とこりり',
        description: 'Creema・minne・メルカリShopsの販売ページと、Instagram・お問い合わせのご案内。',
        file: 'shops.jpg',
        alt: 'シトリンとローズクォーツをあしらった手編みのブレスレット',
    },
    '/product': {
        title: '作品一覧｜とこりり',
        description: '天然石の色や編み目の表情を楽しめる、手編みのアクセサリーをご覧ください。',
        file: 'products.jpg',
        alt: '色と編み糸の異なる、星屑のささやきのブレスレット2本',
    },
}

export const getShareMetadata = (path: keyof typeof shareCards): Pick<Metadata, 'openGraph' | 'twitter'> => {
    const { alt, description, file, title } = shareCards[path]
    const image = { alt, height: 630, url: `/image/renewal/share/${file}`, width: 1200 }
    return {
        openGraph: { description, images: [image], title, type: 'website', url: path },
        twitter: { card: 'summary_large_image', description, images: [image], title },
    }
}
