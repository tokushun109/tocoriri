import { Metadata } from 'next'

import ContactTemplate from '@/app/(contents)/contact/template'
import { getShareMetadata } from '@/features/site/shareMetadata'

export async function generateMetadata(): Promise<Metadata> {
    const title = 'お問い合わせ | とこりり'
    const description = 'とこりりへのお問い合わせ・ご意見・ご相談はこちらから。ハンドメイドアクセサリーに関するご質問やご要望をお聞かせください。'
    return {
        ...getShareMetadata('/contact'),
        metadataBase: new URL(process.env.DOMAIN_URL || ''),
        title,
        description,
    }
}

const Contact = () => {
    return <ContactTemplate />
}

export default Contact
