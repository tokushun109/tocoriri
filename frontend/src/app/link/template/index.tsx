import MailOutline from '@mui/icons-material/MailOutline'
import Image from 'next/image'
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
    <div className={styles['layout']}>
        <div className={styles['hero']}>
            <div className={styles['photo']}>
                <Image
                    alt="シトリンとローズクォーツを並べた生成りの手編みブレスレット「双星の光」"
                    fill
                    priority
                    src="/image/renewal/link.webp"
                    unoptimized
                />
            </div>
            <h1>{DESCRIPTION}</h1>
        </div>
        <div className={styles['panel']} data-page-copy="">
            <nav aria-describedby="work-links-guidance" aria-labelledby="work-links-title">
                <span aria-hidden="true" className={styles['strand']}>
                    <i />
                </span>
                <h2 id="work-links-title">作品を見る・購入する</h2>
                <p id="work-links-guidance">お使いのショップをお選びください。</p>
                <ul className={styles['shops']}>
                    {shopLinks.map(({ href, name }) => (
                        <li data-reveal="" key={href}>
                            <a aria-label={`${name}の作品一覧`} href={href} rel="noopener" target="_blank">
                                <span aria-hidden="true" className={styles['gem']} />
                                {name === 'メルカリShops' ? (
                                    <span className={styles['mercari']}>
                                        メルカリ<span>Shops</span>
                                    </span>
                                ) : (
                                    <span>{name}</span>
                                )}
                                <span aria-hidden="true" className={styles['arrow']}>
                                    ↗
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
            <div className={styles['secondary']}>
                <nav aria-label="お問い合わせ">
                    <Link href={NavigationType.Contact} prefetch={false}>
                        <MailOutline fontSize="inherit" />
                        お問い合わせ
                    </Link>
                </nav>
                {socialLinks.length > 0 && (
                    <nav aria-label="SNS">
                        {socialLinks.length > 1 && <h2>SNS</h2>}
                        <ul>
                            {socialLinks.map(({ href, icon: Icon, name }) => (
                                <li key={href}>
                                    <a href={href} rel="noopener" target="_blank">
                                        {Icon && <Icon fontSize="inherit" />}
                                        {name}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
            </div>
        </div>
    </div>
)
export default LinkTemplate
