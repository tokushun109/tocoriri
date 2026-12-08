'use client'

import Tune from '@mui/icons-material/Tune'
import Link from 'next/link'
import { useLayoutEffect, useRef } from 'react'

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
    const filters = useRef<HTMLDetailsElement>(null)
    useLayoutEffect(() => {
        const panel = filters.current
        if (!panel || !window.matchMedia) return
        const mobile = window.matchMedia('(max-width: 640px)')
        // 読み込み中のタップで開いた状態も維持する。
        let mobileOpen = panel.open
        const update = () => {
            if (!mobile.matches) mobileOpen = panel.open
            panel.open = !mobile.matches || mobileOpen
        }
        update()
        mobile.addEventListener('change', update)
        return () => mobile.removeEventListener('change', update)
    }, [])
    const { activeCount, failed, isFetchingProducts, loadingCategoryUUIDs, onClickMore, onSelect, visibleProductsByCategory } = useProductTemplate({
        initialProductsByCategory,
    })

    const fields = [
        ['category', '作品の種類', categories],
        ['target', '対象', targets],
    ] as const
    return (
        <div className={styles['catalog']}>
            <h1>作品一覧</h1>
            <p>天然石の色や、手元に着けたときの雰囲気から。</p>
            <details ref={filters} suppressHydrationWarning>
                <summary aria-controls="product-filters" className={styles['toggle']}>
                    <Tune fontSize="small" />
                    絞り込み{activeCount > 0 && <span>{activeCount}件適用中</span>}
                </summary>
                <div className={styles['filters']} id="product-filters">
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
            </details>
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
