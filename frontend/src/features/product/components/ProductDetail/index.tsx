'use client'

import { useSyncExternalStore } from 'react'

import { ProductImageGallery } from '@/features/product/components/ProductImageGallery'
import { IProduct } from '@/features/product/type'

import { ProductDescription } from './ProductDescription'
import styles from './styles.module.scss'

const mobileQuery = '(max-width: 640px)'
const subscribe = (notify: () => void) => {
    const media = window.matchMedia(mobileQuery)
    media.addEventListener('change', notify)
    return () => media.removeEventListener('change', notify)
}

export const ProductDetail = ({ product }: { product: IProduct }) => {
    // 画面に並ぶ順番と読み上げ・Tab移動の順番を合わせる。
    const mobile = useSyncExternalStore(
        subscribe,
        () => window.matchMedia(mobileQuery).matches,
        () => false,
    )
    const description = product.description?.trim() && <ProductDescription key={`description-${product.uuid}`} text={product.description} />
    return (
        <article className={styles['detail']}>
            <ProductImageGallery key={`gallery-${product.uuid}`} product={product} />
            <div className={styles['information']}>
                <div className={styles['identity']} data-page-copy="">
                    <p className={styles['caption']}>{product.category.name}</p>
                    <h1>{product.name}</h1>
                </div>
                {mobile && description}
                <div className={styles['purchase']}>
                    <dl data-reveal="">
                        {product.target.uuid && (
                            <>
                                <dt>対象</dt>
                                <dd>{product.target.name}</dd>
                            </>
                        )}
                        {product.tags.length > 0 && (
                            <>
                                <dt>タグ</dt>
                                <dd>
                                    {product.tags.map((tag) => (
                                        <span key={tag.uuid}>{tag.name}</span>
                                    ))}
                                </dd>
                            </>
                        )}
                    </dl>
                    <h2>購入先</h2>
                    <div className={styles['shops']} data-reveal="">
                        {product.siteDetails.length ? (
                            product.siteDetails.map((site) => (
                                <a
                                    data-market={site.salesSite.name.replace('メルカリ', 'mercari')}
                                    href={site.detailUrl}
                                    key={site.uuid}
                                    rel="noopener noreferrer"
                                    target="_blank"
                                >
                                    {site.salesSite.name}
                                    <span aria-hidden="true">↗</span>
                                </a>
                            ))
                        ) : (
                            <p>現在、販売先の掲載はありません。</p>
                        )}
                    </div>
                    {product.siteDetails.length > 0 && <p className={styles['price']}>価格は各販売サイトにてご確認ください</p>}
                </div>
            </div>
            {!mobile && description}
        </article>
    )
}
