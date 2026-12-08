import ProductThumbnail from '@/features/product/components/ProductThumbnail'

import styles from './styles.module.scss'
import { IProductsByCategory } from '../../type'

type Props = {
    hasMore: boolean
    isLoadingMore?: boolean
    onClickMoreButton?: () => Promise<void> | void
    productsByCategory: IProductsByCategory
}

export const ProductsByCategoryDisplay = ({ productsByCategory, hasMore, isLoadingMore = false, onClickMoreButton }: Props) => {
    const { category, products } = productsByCategory
    if (!products.length) return null
    return (
        <section className={styles['group']}>
            <h2 data-reveal="">{category.name}</h2>
            <div className={styles['grid']}>
                {products.map((product) => (
                    <ProductThumbnail item={{ product, apiPath: product.productImages?.[0]?.apiPath || '' }} key={product.uuid} />
                ))}
            </div>
            {hasMore && (
                <button
                    aria-label={category.name + (isLoadingMore ? 'を読み込み中' : 'をもっと見る')}
                    disabled={isLoadingMore}
                    onClick={onClickMoreButton}
                    type="button"
                >
                    {isLoadingMore ? '読み込み中…' : 'もっと見る'}
                </button>
            )}
        </section>
    )
}
