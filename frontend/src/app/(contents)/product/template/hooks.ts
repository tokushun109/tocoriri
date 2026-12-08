'use client'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { getProductsByCategory } from '@/apis/product'
import { INITIAL_CATEGORY_PRODUCT_LIMIT, MORE_CATEGORY_PRODUCT_LIMIT } from '@/features/product/constants'
import { IProductsByCategory } from '@/features/product/type'

type UseProductTemplateProps = {
    initialProductsByCategory: IProductsByCategory[]
}

export const useProductTemplate = ({ initialProductsByCategory }: UseProductTemplateProps) => {
    const categoryRef = useRef<HTMLSelectElement>(null)
    const targetRef = useRef<HTMLSelectElement>(null)
    const [filteredCondition, setFilteredCondition] = useState<{ category: string; target: string }>({ category: 'all', target: 'all' })
    const [productsByCategory, setProductsByCategory] = useState<IProductsByCategory[]>(initialProductsByCategory)
    const [isFetchingProducts, setIsFetchingProducts] = useState<boolean>(false)
    const [loadingCategoryUUIDs, setLoadingCategoryUUIDs] = useState<string[]>([])
    const [failed, setFailed] = useState<boolean>(false)
    const latestRequestIdRef = useRef<number>(0)

    const visibleProductsByCategory = productsByCategory.filter((v) => v.products.length > 0)

    const onSelect = useCallback(async () => {
        const category = categoryRef.current?.value || 'all'
        const target = targetRef.current?.value || 'all'
        if (category === filteredCondition.category && target === filteredCondition.target) return
        setFilteredCondition({ category, target })
        const requestId = latestRequestIdRef.current + 1
        latestRequestIdRef.current = requestId

        setFailed(false)
        setIsFetchingProducts(true)
        setLoadingCategoryUUIDs([])

        try {
            const nextProductsByCategory = await getProductsByCategory({
                category,
                limit: INITIAL_CATEGORY_PRODUCT_LIMIT,
                target,
            })

            if (latestRequestIdRef.current !== requestId) return

            setProductsByCategory(nextProductsByCategory)
        } catch (error) {
            if (latestRequestIdRef.current !== requestId) return

            setFailed(true)
            console.error('商品の一覧取得に失敗しました:', error)
            toast.error('商品の一覧取得に失敗しました。もう一度お試しください。')
        } finally {
            if (latestRequestIdRef.current === requestId) {
                setIsFetchingProducts(false)
            }
        }
    }, [filteredCondition])

    // JavaScript の起動前に選ばれた条件も、両方まとめて一度だけ反映する。
    useLayoutEffect(() => {
        if (latestRequestIdRef.current === 0) void onSelect()
    }, [onSelect])

    const onClickMore = async (categoryUUID: string) => {
        if (isFetchingProducts || loadingCategoryUUIDs.includes(categoryUUID)) return

        const requestId = latestRequestIdRef.current
        const targetCategory = productsByCategory.find((v) => v.category.uuid === categoryUUID)
        if (!targetCategory?.pageInfo.hasMore || !targetCategory.pageInfo.nextCursor) return

        setLoadingCategoryUUIDs((prev) => (prev.includes(categoryUUID) ? prev : [...prev, categoryUUID]))

        try {
            const nextProductsByCategory = await getProductsByCategory({
                category: categoryUUID,
                cursor: targetCategory.pageInfo.nextCursor,
                limit: MORE_CATEGORY_PRODUCT_LIMIT,
                target: filteredCondition.target,
            })
            const nextCategoryProducts = nextProductsByCategory[0]
            if (latestRequestIdRef.current !== requestId || nextCategoryProducts?.category.uuid !== categoryUUID) return

            setProductsByCategory((prev) =>
                prev.map((categoryProducts) => {
                    if (categoryProducts.category.uuid !== categoryUUID) return categoryProducts

                    const existingProductUUIDs = new Set(categoryProducts.products.map((product) => product.uuid))
                    const newProducts = nextCategoryProducts.products.filter((product) => {
                        if (existingProductUUIDs.has(product.uuid)) return false

                        existingProductUUIDs.add(product.uuid)
                        return true
                    })
                    const mergedProducts = [...categoryProducts.products, ...newProducts]

                    return {
                        ...categoryProducts,
                        pageInfo: nextCategoryProducts.pageInfo,
                        products: mergedProducts,
                    }
                }),
            )
        } catch (error) {
            if (latestRequestIdRef.current !== requestId) return
            console.error('商品の追加読み込みに失敗しました:', error)
            toast.error('商品の追加読み込みに失敗しました。もう一度お試しください。')
        } finally {
            if (latestRequestIdRef.current === requestId) setLoadingCategoryUUIDs((prev) => prev.filter((v) => v !== categoryUUID))
        }
    }

    return {
        activeCount: Number(filteredCondition.category !== 'all') + Number(filteredCondition.target !== 'all'),
        categoryRef,
        targetRef,
        failed,
        isFetchingProducts,
        loadingCategoryUUIDs,
        onClickMore,
        onSelect,
        visibleProductsByCategory,
    }
}
