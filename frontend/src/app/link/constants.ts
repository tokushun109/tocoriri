import Instagram from '@mui/icons-material/Instagram'

import { MERCARI_SHOP_URL } from '@/features/site/constants'

export const DESCRIPTION = '天然石と手編みのアクセサリー'

export type ShopLink = {
    href: string
    name: string
}

export type SocialLink = {
    href: string
    icon?: typeof Instagram
    name: string
}

export const SHOP_LINKS: readonly ShopLink[] = [
    { href: 'https://www.creema.jp/c/tku_accessory/item/onsale', name: 'Creema' },
    { href: 'https://minne.com/@tku001', name: 'minne' },
    { href: MERCARI_SHOP_URL, name: 'メルカリShops' },
]

export const SOCIAL_LINKS: readonly SocialLink[] = [{ href: 'https://www.instagram.com/tocoriri/', icon: Instagram, name: 'Instagram' }]
