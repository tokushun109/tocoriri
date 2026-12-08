import Image from 'next/image'
import Link from 'next/link'

import { ISite } from '@/features/site/type'

import styles from './styles.module.scss'
const SiteLinks = ({ items }: { items: ISite[] }) => (
    <ul>
        {items.map((site) => (
            <li key={site.uuid || site.name}>
                {site.url ? (
                    <a href={site.url} rel="noopener noreferrer" target="_blank">
                        {site.name}
                        <span aria-hidden="true">↗</span>
                    </a>
                ) : (
                    site.name
                )}
            </li>
        ))}
    </ul>
)
const AboutTemplate = ({ snsList, salesSiteList }: { salesSiteList: ISite[]; snsList: ISite[] }) => (
    <article className={styles['about']}>
        <h1>とこりりについて</h1>
        <Image
            alt="石を通した細い糸を指先で結び、編み目を整える様子"
            height={1024}
            priority
            sizes="(max-width:800px) 88vw, 720px"
            src="/image/renewal/hands.webp"
            width={1536}
        />
        <h2>とこりりのはじまり</h2>
        <p>とこりりはハンドメイドのマクラメ編みアクセサリーを制作・販売しているお店です。</p>
        <p>仕事や出産、育児、家事… 慌ただしい毎日の中で頑張る女性の味方になりたい、そんな想いでとこりりは生まれました。</p>
        <p>とこりりのモノづくりの根底には「人の役に立ちたい」「私の作品で元気づけたい」という思いがあり、制作活動の原動力となっています。</p>
        <h2>マクラメ編みの繊細さ</h2>
        <p>マクラメ編みとは手で紐を「結ぶ」という工程を繰り返し模様を生み出す技法のこと。</p>
        <p>
            同じデザインで編んでも使用する糸によって仕上がりの印象が大きく変化するマクラメ。作品に合わせて材質・艶感・質感・太さなどを選定しています。
        </p>
        <p>ハンドメイドだからこそ生み出せる繊細な模様をぜひお楽しみください♪</p>
        <h2>オシャレなだけじゃない＋α</h2>
        <p>「日常の小さな悩みを解決する」「目に留まるたび励まされる」そんなモノづくりを大切にしています。</p>
        <p>
            アロマを楽しむアイテムや、静電気対策に役立つアイテム、大事な人と分かち合うお揃いアイテムなど「オシャレなだけじゃない！」「あったら、ちょっと嬉しい♪」アクセサリーを制作しています。
        </p>
        <Link className={styles['action']} href="/product">
            作品を見る<span aria-hidden="true">→</span>
        </Link>
        <section>
            <h2>販売先・SNS</h2>
            <SiteLinks items={salesSiteList} />
            {snsList.length > 0 && <SiteLinks items={snsList} />}
        </section>
        <nav aria-label="パンくず">
            <Link href="/">トップ</Link> / とこりりについて
        </nav>
    </article>
)
export default AboutTemplate
