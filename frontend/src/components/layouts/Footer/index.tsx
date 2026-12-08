import Link from 'next/link'

import styles from './styles.module.scss'
export const Footer = () => (
    <footer className={styles['footer']}>
        <nav aria-label="フッター">
            <Link href="/link">販売先・SNS</Link>
            <Link href="/contact">お問い合わせ</Link>
        </nav>
        <small>© 2022 tocoriri</small>
    </footer>
)
