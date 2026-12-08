import Link from 'next/link'

import { Image } from '@/components/bases/Image'

import styles from './styles.module.scss'
import { IThumbnail } from '../../type'
const ProductThumbnail = ({ item: { product, apiPath } }: { item: IThumbnail }) => (
    <Link className={styles['tile']} href={`/product/${product.uuid}`}>
        <div className={styles['photo']}>
            <Image alt="" src={apiPath} />
        </div>
        <h3>{product.name}</h3>
        <p>{product.category.name}</p>
    </Link>
)
export default ProductThumbnail
