import Link from 'next/link'

import styles from '../site-information.module.scss'

import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'サイトのご利用について | とこりり',
    description: 'とこりりの作品の購入先、価格・送料・返品条件の確認方法、お問い合わせ先をご案内します。',
}

const GuidePage = () => (
    <article className={styles['page']}>
        <h1>サイトのご利用について</h1>
        <p>とこりりの公式サイトでは、作品とその販売先をご紹介しています。</p>

        <section className={styles['chapter']}>
            <h2>作品のご購入</h2>
            <p>作品ページの「購入先」から、ご希望のショップへお進みください。ご注文とお支払いは各ショップでお手続きいただけます。</p>
            <Link href="/link">販売先を見る →</Link>
        </section>

        <section className={styles['chapter']}>
            <h2>価格・送料・返品について</h2>
            <p>価格や送料、返品条件は、ご購入前に各ショップの商品ページと販売条件をご確認ください。</p>
        </section>

        <section className={styles['chapter']}>
            <h2>お問い合わせ先</h2>
            <p>
                ご注文後のご相談は、ご購入いただいたショップの取引画面からご連絡ください。作品や公式サイトについてのご質問は、こちらからお送りいただけます。
            </p>
            <Link href="/contact">お問い合わせへ →</Link>
        </section>
    </article>
)

export default GuidePage
