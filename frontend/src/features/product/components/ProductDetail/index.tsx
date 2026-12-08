import Link from 'next/link'

import { ProductImageGallery } from '@/features/product/components/ProductImageGallery'
import { IProduct } from '@/features/product/type'

import { ProductDescription } from './ProductDescription'
import styles from './styles.module.scss'
export const ProductDetail = ({ product }: { product: IProduct }) => (
    <article className={styles['detail']}>
        <ProductImageGallery key={product.uuid} product={product} />
        <div className={styles['information']}>
            <div className={styles['identity']} data-page-copy="">
                <p className={styles['caption']}>{product.category.name}</p>
                <h1>{product.name}</h1>
            </div>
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
                            <a data-market={site.salesSite.name} href={site.detailUrl} key={site.uuid} rel="noopener noreferrer" target="_blank">
                                {site.salesSite.name}
                                <span aria-hidden="true">↗</span>
                            </a>
                        ))
                    ) : (
                        <p>現在、販売先の掲載はありません。</p>
                    )}
                </div>
                {product.siteDetails.length > 0 && <p className={styles['price']}>価格は各販売サイトにてご確認ください</p>}
                <Link className={styles['contact']} href="/contact">
                    作品についてお問い合わせ<span aria-hidden="true">→</span>
                </Link>
            </div>
        </div>
        {product.description?.trim() && <ProductDescription key={`description-${product.uuid}`} text={product.description} />}
    </article>
)
