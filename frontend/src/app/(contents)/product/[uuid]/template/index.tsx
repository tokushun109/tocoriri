import Link from 'next/link'

import { ProductDetail } from '@/features/product/components/ProductDetail'
import { IProduct } from '@/features/product/type'

import styles from './styles.module.scss'
const ProductDetailTemplate = ({ product }: { product: IProduct }) => (
    <>
        <nav aria-label="パンくず" className={styles['crumb']}>
            <Link href="/">トップ</Link> / <Link href="/product">作品一覧</Link> / <span aria-current="page">{product.name}</span>
        </nav>
        <ProductDetail product={product} />
    </>
)
export default ProductDetailTemplate
