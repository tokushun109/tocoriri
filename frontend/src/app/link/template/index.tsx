import Link from 'next/link'

import { NavigationType } from '@/types/enum/navigation'

import { DESCRIPTION } from '../constants'
import styles from './styles.module.scss'

import type { ShopLink, SocialLink } from '../constants'

type Props = {
    shopLinks: readonly ShopLink[]
    socialLinks: readonly SocialLink[]
}

const LinkTemplate = ({ shopLinks, socialLinks }: Props) => (
    <div className={styles['page']}>
        <h1>{DESCRIPTION}</h1>
        <nav aria-describedby="work-links-guidance" aria-labelledby="work-links-title">
            <h2 className={styles['section-title']} id="work-links-title">
                作品を見る・購入する
            </h2>
            <p id="work-links-guidance">お持ちのアカウントに合わせて、ショップをお選びください。</p>
            <ul className={styles['work-links']}>
                {shopLinks.map(({ href, name }) => (
                    <li data-reveal="" key={href}>
                        <a aria-label={`${name}の作品一覧`} href={href} rel="noopener" target="_blank">
                            {name}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
        <nav aria-labelledby="inquiry-title">
            <h2 className={styles['section-title']} id="inquiry-title">
                お問い合わせ
            </h2>
            <Link href={NavigationType.Contact} prefetch={false}>
                <span>作品についてお問い合わせ</span>
            </Link>
        </nav>
        {socialLinks.length > 0 ? (
            <nav aria-label="SNS">
                {socialLinks.length > 1 ? <h2 className={styles['section-title']}>SNS</h2> : null}
                <ul>
                    {socialLinks.map(({ href, icon: Icon, name }) => (
                        <li data-reveal="" key={href}>
                            <a className={styles['social-link']} href={href} rel="noopener" target="_blank">
                                {Icon ? (
                                    <span aria-hidden="true">
                                        <Icon fontSize="inherit" />
                                    </span>
                                ) : null}
                                <span>{name}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
        ) : null}
    </div>
)

export default LinkTemplate
