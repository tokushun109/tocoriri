import Link from 'next/link'

import styles from '../site-information.module.scss'

import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'プライバシーポリシー | とこりり',
    description: 'とこりりの公式サイトでのお問い合わせ情報やアクセス解析の取扱いをご案内します。',
}

const PrivacyPage = () => (
    <article className={styles['page']}>
        <h1>プライバシーポリシー</h1>
        <p>とこりりの公式サイトで、お問い合わせの内容や閲覧に関する情報をどのように扱うかをご案内します。</p>
        <nav aria-label="このページの項目" className={styles['contents']}>
            <a href="#inquiry">お問い合わせ</a>
            <a href="#analytics">アクセス解析・Cookie</a>
            <a href="#rights">個人情報に関するご相談</a>
        </nav>

        <section className={styles['chapter']} id="inquiry">
            <h2>お問い合わせについて</h2>
            <p>お名前、メールアドレス、お問い合わせ内容を、内容の確認と回答、そのために必要なご連絡に使用します。</p>
            <p>お問い合わせはデータベースに保存します。担当者へのSlack通知を行う場合は、本文の冒頭が通知に含まれます。</p>
        </section>

        <section className={styles['chapter']} id="analytics">
            <h2>アクセス解析・Cookie</h2>
            <p>ページの閲覧状況や、どの販売先へのリンクが利用されたかを把握するため、Google アナリティクスを使用しています。</p>
            <p>
                アクセス解析では、Cookieなどを使って閲覧に関する情報をGoogleに送信することがあります。データの取扱いと、対応するブラウザで計測を無効にする方法は、Googleの案内をご覧ください。
            </p>
            <ul>
                <li>
                    <a href="https://policies.google.com/technologies/partner-sites?hl=ja">Googleによる情報の利用</a>
                </li>
                <li>
                    <a href="https://tools.google.com/dlpage/gaoptout?hl=ja">Google アナリティクス オプトアウト アドオン</a>
                </li>
            </ul>
            <p>管理者のログイン状態を保つためにもCookieを使用しています。</p>
        </section>

        <section className={styles['chapter']}>
            <h2>情報の保管と管理</h2>
            <p>管理画面でお問い合わせの一覧を確認するには、管理者としてのログインが必要です。</p>
        </section>

        <section className={styles['chapter']} id="rights">
            <h2>個人情報に関するご相談</h2>
            <p>ご自身の情報の開示・訂正・利用停止等のご希望や、取扱いについてのご質問は、お問い合わせフォームからご連絡ください。</p>
            <Link href="/contact">お問い合わせへ →</Link>
        </section>
    </article>
)

export default PrivacyPage
