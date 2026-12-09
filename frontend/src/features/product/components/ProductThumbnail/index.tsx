'use client'
import Link from 'next/link'

import { IThumbnail } from '../../type'
import { Photo } from '../Photo'
import { rememberPhoto } from '../photoTransition'
import styles from './styles.module.scss'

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
            <Photo
                alt=""
                fallback={<span>写真を表示できません</span>}
                fill
                loadingIndicator="frame"
                sizes="(max-width: 640px) 42vw, (max-width: 1364px) 22vw, 300px"
                src={apiPath}
            />
        </div>
        <h3>{product.name}</h3>
    </Link>
)
export default ProductThumbnail
