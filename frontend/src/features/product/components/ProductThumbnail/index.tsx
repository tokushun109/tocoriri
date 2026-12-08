'use client'
import Link from 'next/link'

import { Image } from '@/components/bases/Image'

import { rememberPhoto } from '../photoTransition'
import styles from './styles.module.scss'
import { IThumbnail } from '../../type'
const ProductThumbnail = ({ item: { product, apiPath } }: { item: IThumbnail }) => (
    <Link
        className={styles['tile']}
        data-reveal=""
        href={`/product/${product.uuid}`}
        onClick={(e) => {
            const photo = e.currentTarget.querySelector('div')
            if (photo && !e.metaKey && !e.ctrlKey && !e.shiftKey) rememberPhoto(product.uuid, photo)
        }}
    >
        <div className={styles['photo']}>
            <Image alt="" src={apiPath} />
        </div>
        <h3>{product.name}</h3>
        <p>{product.category.name}</p>
    </Link>
)
export default ProductThumbnail
