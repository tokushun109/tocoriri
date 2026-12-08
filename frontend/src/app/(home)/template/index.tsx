import Image from 'next/image'
import Link from 'next/link'

import { Photo } from '@/features/product/components/Photo'
import { IThumbnail } from '@/features/product/type'

import styles from './styles.module.scss'

const Strand = () => (
    <span aria-hidden="true" className={styles['strand']}>
        <i />
    </span>
)

const HomeTemplate = ({ carouselImages }: { carouselImages: IThumbnail[] }) => {
    const seen = new Set<string>()
    const featured = carouselImages
        .filter(({ product, apiPath }) => {
            if (!apiPath || seen.has(product.uuid)) return false
            seen.add(product.uuid)
            return true
        })
        .slice(0, 3)
    return (
        <>
            <div className={styles['hero']}>
                <Photo
                    alt="耳に髪をかけた手元に、水色の天然石をあしらった小福の彩り"
                    fallback={null}
                    fill
                    priority
                    src="/image/renewal/wrist.webp"
                    unoptimized
                />
                <div>
                    <Strand />
                    <h1>好きも、大切も、編み込んで</h1>
                    <p>いつもの装いに、天然石と手編みのアクセサリー。</p>
                    <Link className={styles['action']} href="/product">
                        作品を見る
                    </Link>
                </div>
            </div>
            <section className={styles['featured']}>
                <div className={styles['heading']} data-reveal="">
                    <h2>おすすめ</h2>
                    <Link className={styles['action']} href="/product">
                        すべての作品
                    </Link>
                </div>
                {featured.length ? (
                    <div className={styles['gallery']}>
                        {featured.map(({ apiPath, product }) => (
                            <Link data-reveal="" href={`/product/${product.uuid}`} key={product.uuid}>
                                <div>
                                    <Photo
                                        alt=""
                                        fallback={<span>写真を表示できません</span>}
                                        fill
                                        sizes="(max-width: 640px) 88vw, 28vw"
                                        src={apiPath}
                                    />
                                </div>
                                <h3>{product.name}</h3>
                                <p>{product.category.name}</p>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <p>ただいま、おすすめの作品を準備しています。</p>
                )}
            </section>
            <section className={styles['story']} data-reveal="">
                <Image
                    alt="小さな容器に色ごとに分けた天然石"
                    height={1800}
                    sizes="(max-width: 640px) 100vw, 48vw"
                    src="/image/renewal/beads.webp"
                    width={1800}
                />
                <div>
                    <Strand />
                    <h2>石と糸を、ひとつずつ。</h2>
                    <p>
                        ふと手元を見たときに、好きな色が目に入る。
                        <br />
                        そんな小さな楽しみを、一緒に編み込んでいます。
                    </p>
                    <Link className={styles['action']} href="/about">
                        とこりりについて
                    </Link>
                </div>
            </section>
        </>
    )
}
export default HomeTemplate
