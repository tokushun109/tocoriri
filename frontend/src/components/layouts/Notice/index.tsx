import Link from 'next/link'

import { PublicShell } from '@/components/layouts/PublicShell'

import styles from './styles.module.scss'
const messages = {
    maintenance: ['ただいまメンテナンス中です', '時間をおいて、もう一度アクセスしてください。'],
    missing: ['ページが見つかりませんでした', 'お探しの作品は、公開が終了している場合があります。'],
    failure: ['ページを表示できませんでした', '時間をおいて、もう一度お試しください。'],
}
export const Notice = ({ state }: { state: keyof typeof messages }) => {
    const [title, body] = messages[state]
    const copy = (
        <>
            <h1>{title}</h1>
            <p>{body}</p>
        </>
    )
    if (state === 'maintenance') return <main className={styles['maintenance']}>{copy}</main>
    const missing = state === 'missing'
    return (
        <PublicShell track={false}>
            <meta content="noindex, nofollow" name="robots" />
            <section className={styles['notice']}>
                {copy}
                <Link href={missing ? '/product' : '/'}>
                    {missing ? '作品一覧へ' : 'トップページに戻る'}
                    <span aria-hidden="true">→</span>
                </Link>
            </section>
        </PublicShell>
    )
}
