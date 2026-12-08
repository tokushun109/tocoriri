import Image from 'next/image'
import Link from 'next/link'

import styles from './styles.module.scss'

const AboutTemplate = () => (
    <article className={styles['about']} data-full-width="">
        <div className={styles['hero']}>
            <Image
                alt="黒とベージュの糸で仕立てた星屑のささやきのブレスレット2本"
                fill
                priority
                sizes="(max-width: 767px) 100vw, (max-width: 1517px) 58vw, 880px"
                src="/image/renewal/stones-pair.webp"
            />
            <h1>とこりりについて</h1>
        </div>
        <section className={styles['intro']} data-reveal="">
            <h2>好きも、大切も、編み込んで</h2>
            <p>
                とこりりは、天然石のブレスレットを中心に、
                <br />
                日々の装いにそっとなじむ
                <br />
                アクセサリーを作っています。
            </p>
            <p>
                慌ただしい朝、袖をまくったときに
                <br />
                ふと、手もとの好きな色が目に入る。
                <br />
                それだけで、ちょっと元気になれたら。
            </p>
            <p>そんな想いから、とこりりは生まれました。</p>
        </section>
        <section className={styles['craft']}>
            <div className={styles['photos']} data-reveal="">
                <Image
                    alt="指先で白い糸を編む手元"
                    height={1652}
                    sizes="(max-width: 767px) 81vw, 41vw"
                    src="/image/renewal/braid.webp"
                    width={1652}
                />
                <Image
                    alt="小さな容器に色ごとに分けた天然石"
                    height={1800}
                    sizes="(max-width: 767px) 49vw, 25vw"
                    src="/image/renewal/beads.webp"
                    width={1800}
                />
            </div>
            <div className={styles['copy']} data-reveal="">
                <h2>小さなところまで、丁寧に。</h2>
                <p>
                    天然石の色や透明感、
                    <br />
                    ひと粒の大きさや、隣り合う色のバランス。
                </p>
                <p>
                    ほんの少しの違いで、
                    <br />
                    アクセサリーの表情は変わります。
                </p>
                <p>
                    ひとつで身につけても、
                    <br />
                    お気に入りのアクセサリーと重ねても、
                    <br />
                    自然と手もとになじむように。
                </p>
                <p>
                    そんなさりげない華奢さを大切に、
                    <br />
                    ひとつひとつ、手作業で仕立てています。
                </p>
            </div>
        </section>
        <section className={styles['wear']}>
            <Image
                alt="白と紫の花を生ける手もとに、同じ色の天然石をあしらったブレスレット"
                data-reveal=""
                height={1254}
                src="/image/renewal/about-wrist.webp"
                unoptimized
                width={1254}
            />
            <div className={styles['copy']} data-reveal="">
                <h2>あなただけの、好きと大切。</h2>
                <p>
                    いつも惹かれる、好きな色。
                    <br />
                    自分が生まれた月の石。
                    <br />
                    大切な人を思い浮かべて選ぶ色。
                </p>
                <p>
                    アクセサリーを選ぶ理由は、
                    <br />
                    きっと、人それぞれです。
                </p>
                <p>
                    自分への小さなご褒美にも、
                    <br />
                    大切な人への贈りものにも。
                </p>
                <p>
                    あなたにとって特別なひとつが、
                    <br />
                    ここで見つかりますように。
                </p>
            </div>
        </section>
        <div className={styles['end']}>
            <Link className={styles['action']} href="/product">
                作品を見る
            </Link>
        </div>
        <nav aria-label="パンくず">
            <Link href="/">トップ</Link> / とこりりについて
        </nav>
    </article>
)

export default AboutTemplate
