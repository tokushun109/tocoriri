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
    const {
        activeCount,
        categoryRef,
        targetRef,
        failed,
        isFetchingProducts,
        loadingCategoryUUIDs,
        onClickMore,
        onSelect,
        visibleProductsByCategory,
    } = useProductTemplate({
        initialProductsByCategory,
    })

    const fields = [
        ['category', '作品の種類', categories],
        ['target', '対象', targets],
    ] as const
    return (
        <div className={styles['catalog']} data-full-width="">
            <div className={styles['ribbon']}>
                <div className={styles['heading']}>
                    <h1>作品一覧</h1>
                    <p className={styles['photo-status']} role="status">
                        写真を読み込み中
                    </p>
                </div>

                <details ref={filters} suppressHydrationWarning>
                    <summary aria-controls="product-filters" className={styles['toggle']}>
                        <Tune fontSize="small" />
                        <span className={styles['visually-hidden']}>絞り込み</span>
                        {activeCount > 0 && (
                            <>
                                <span aria-hidden="true" className={styles['badge']}>
                                    {activeCount}
                                </span>
                                <span className={styles['visually-hidden']}>{activeCount}件適用中</span>
                            </>
                        )}
                    </summary>
                    <div className={styles['filters']} id="product-filters">
                        {fields.map(([key, label, options]) => (
                            <label key={key}>
                                {label}
                                <select onChange={onSelect} ref={key === 'category' ? categoryRef : targetRef}>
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
            </div>
            <div className={styles['shelf']}>
                <p role="status">
                    {isFetchingProducts
                        ? '読み込み中…'
                        : failed
                          ? '作品を読み込めませんでした。'
                          : !visibleProductsByCategory.length
                            ? '条件に合う作品が見つかりませんでした。'
                            : ''}
                </p>
                {failed && (
                    <button className={styles['retry']} onClick={onSelect} type="button">
                        もう一度読み込む
                    </button>
                )}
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
        </div>
    )
}
export default ProductTemplate
