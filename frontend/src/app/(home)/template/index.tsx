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
                    alt="アイボリーのニットの袖口に、淡いピンクと緑の天然石のブレスレット"
                    fallback={null}
                    fill
                    priority
                    sizes="(max-width: 640px) 220vw, 100vw"
                    src="/image/renewal/wrist.webp"
                />
                <div>
                    <Strand />
                    <h1>好きも、大切も、編み込んで</h1>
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
                    alt="生成りの糸に淡いピンクと緑の石を並べた編みかけのブレスレット"
                    height={1024}
                    sizes="(max-width: 640px) 100vw, 48vw"
                    src="/image/renewal/handwork.webp"
                    width={1536}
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
