import Link from 'next/link'
import { usePathname } from 'next/navigation'

import styles from './styles.module.scss'

const links = [
    ['/', 'トップ', 'Home'],
    ['/product', '作品を見る', 'Collection'],
    ['/about', 'とこりりについて', 'Our story'],
    ['/link', '販売先・SNS', 'Stockists'],
    ['/contact', 'お問い合わせ', 'Contact'],
] as const

export const MenuScreen = ({ onCloseClick }: { onCloseClick: () => void }) => {
    const path = usePathname()
    return (
        <nav aria-label="ページ一覧" className={styles['panel']}>
            <div>
                {links.map(([href, label, en]) => (
                    <Link aria-current={path === href ? 'page' : undefined} href={href} key={href} onClick={onCloseClick}>
                        <span>{label}</span>
                        <em lang="en">{en}</em>
                    </Link>
                ))}
            </div>
            <span aria-hidden="true" className={styles['ornament']}>
                <span />
                <span />
                <span />
            </span>
        </nav>
    )
}
