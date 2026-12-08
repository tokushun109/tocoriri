import Link from 'next/link'

import { ShareButtons } from '@/components/composites/ShareButtons'

import styles from './styles.module.scss'

export const Footer = () => (
    <footer className={styles['footer']}>
        <Link aria-label="とこりり トップ" className={styles['brand']} href="/">
            tocoriri
        </Link>
        <nav aria-label="フッター">
            <Link href="/link">販売先・SNS</Link>
            <Link href="/contact">お問い合わせ</Link>
        </nav>
        <div className={styles['credit']}>
            <small>© 2022 tocoriri</small>
            <ShareButtons />
        </div>
    </footer>
)
