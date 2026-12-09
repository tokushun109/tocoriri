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
        <p>合同会社ドルフィンコードは、とこりり公式サイトで取得するお問い合わせ情報と閲覧に関する情報を、以下のとおり取り扱います。</p>
        <nav aria-label="このページの項目" className={styles['contents']}>
            <a href="#inquiry">お問い合わせ</a>
            <a href="#analytics">アクセス解析・Cookie</a>
            <a href="#rights">個人情報に関するご相談</a>
        </nav>

        <section className={styles['chapter']} id="inquiry">
            <h2>お問い合わせについて</h2>
            <p>
                お名前、メールアドレス、お問い合わせ内容を、内容の確認と回答、その後のやり取りや対応履歴の確認に使用します。お問い合わせへの回答はメールで行います。
            </p>
        </section>

        <section className={styles['chapter']} id="analytics">
            <h2>アクセス解析・Cookie</h2>
            <p>ページの閲覧状況や、販売先など外部サイトへのリンクの利用状況を把握するため、Google アナリティクスを使用しています。</p>
            <p>
                Google
                アナリティクスは、ブラウザや一連の閲覧を区別するためにCookie（_gaなど）を使います。閲覧したページのURLやタイトル、クリックした外部リンクのURL、ブラウザや端末に関する情報、識別子などがGoogle
                LLCに送信されます。Googleによるデータの取扱いと、対応するブラウザで計測を無効にする方法は、以下をご覧ください。
            </p>
            <ul>
                <li>
                    <a href="https://policies.google.com/technologies/partner-sites?hl=ja">Googleによる情報の利用</a>
                </li>
                <li>
                    <a href="https://tools.google.com/dlpage/gaoptout?hl=ja">Google アナリティクス オプトアウト アドオン</a>
                </li>
            </ul>
        </section>

        <section className={styles['chapter']}>
            <h2>情報の保管と管理</h2>
            <p>お問い合わせ情報は、米国の事業者が提供するクラウドサービスを利用し、シンガポールに保存します。</p>
            <p>担当者にSlackで通知する際は、お問い合わせ本文の一部が通知に含まれます。通知は米国のサーバーに保存されます。</p>
            <p>
                返信には、米国のGoogle
                LLCが提供するGmailを利用します。Googleは世界各地のサーバーで情報を処理しており、当社では返信メールが保存される国を特定できません。詳しくは
                <a href="https://policies.google.com/privacy?hl=ja">Googleのプライバシーポリシー</a>をご覧ください。
            </p>
            <p>
                お問い合わせ情報は、回答や対応履歴の確認に必要な期間保管します。当社内でお問い合わせ情報を閲覧できるのは、対応や保管に必要な権限を持つ担当者に限ります。
            </p>
        </section>

        <section className={styles['chapter']} id="rights">
            <h2>個人情報に関するご相談</h2>
            <p>
                ご自身の個人情報の開示・訂正・利用停止等のご希望や、取扱いに関するご質問・苦情は、お問い合わせフォームからご用件と返信先をお知らせください。受付後、必要な手続をメールでご案内します。
            </p>
            <p>当社の所在地および代表者の氏名については、お問い合わせフォームからご連絡いただければ、遅滞なくご案内します。</p>
            <Link href="/contact">お問い合わせへ →</Link>
        </section>
    </article>
)

export default PrivacyPage
