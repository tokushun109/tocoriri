'use client'

import Tune from '@mui/icons-material/Tune'
import Link from 'next/link'
import { useState } from 'react'

import { IClassification } from '@/features/classification/type'
import { ProductsByCategoryDisplay } from '@/features/product/components/ProductsByCategoryDisplay'
import { IProductsByCategory } from '@/features/product/type'

import { useProductTemplate } from './hooks'
import styles from './styles.module.scss'

type Props = {
    categories: IClassification[]
    productsByCategory: IProductsByCategory[]
    targets: IClassification[]
}

const ProductTemplate = ({ productsByCategory: initialProductsByCategory, categories, targets }: Props) => {
    const [expanded, setExpanded] = useState<boolean>(false)
    const { activeCount, failed, isFetchingProducts, loadingCategoryUUIDs, onClickMore, onSelect, visibleProductsByCategory } = useProductTemplate({
        initialProductsByCategory,
    })

    const fields = [
        ['category', '作品の種類', categories],
        ['target', '対象', targets],
    ] as const
    return (
        <div className={styles['catalog']}>
            <div className={styles['heading']}>
                <h1>作品一覧</h1>
                <button
                    aria-controls="product-filters"
                    aria-expanded={expanded}
                    className={styles['toggle']}
                    onClick={() => setExpanded((open) => !open)}
                    type="button"
                >
                    <Tune fontSize="small" />
                    絞り込み{activeCount > 0 && <span>{activeCount}件適用中</span>}
                </button>
            </div>
            <p>天然石の色や、手元に着けたときの雰囲気から。</p>
            <div className={styles['filters']} data-expanded={expanded} id="product-filters">
                {fields.map(([key, label, options]) => (
                    <label key={key}>
                        {label}
                        <select
                            onChange={(e) => {
                                const selected = options.find((o) => o.uuid === e.target.value)
                                onSelect(selected ? { label: selected.name, value: selected.uuid } : undefined, key)
                            }}
                        >
                            <option value="all">すべて</option>
                            {options.map((o) => (
                                <option key={o.uuid} value={o.uuid}>
                                    {o.name}
                                </option>
                            ))}
                        </select>
                    </label>
                ))}
            </div>
            <p role="status">
                {isFetchingProducts
                    ? '読み込み中…'
                    : failed
                      ? '作品を取得できませんでした。条件を選び直してください。'
                      : !visibleProductsByCategory.length
                        ? '条件に合う作品が見つかりませんでした。'
                        : ''}
            </p>
            {!failed &&
                !isFetchingProducts &&
                visibleProductsByCategory.map((v) => (
                    <ProductsByCategoryDisplay
                        hasMore={v.pageInfo.hasMore}
                        isLoadingMore={loadingCategoryUUIDs.includes(v.category.uuid)}
                        key={v.category.uuid}
                        onClickMoreButton={() => onClickMore(v.category.uuid)}
                        productsByCategory={v}
                    />
                ))}
            <nav aria-label="パンくず">
                <Link href="/">トップ</Link> / 作品一覧
            </nav>
        </div>
    )
}
export default ProductTemplate
