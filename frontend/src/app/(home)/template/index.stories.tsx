import HomeTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof HomeTemplate> = { component: HomeTemplate, parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } } }
export default meta
type Story = StoryObj<typeof HomeTemplate>
export const Empty: Story = { args: { carouselImages: [] } }
export const Featured: Story = {
    args: {
        carouselImages: ['花霞', '白露', '水鏡'].map((name) => ({
            apiPath: '/image/renewal/stills.webp',
            product: {
                uuid: name,
                name,
                category: { name: 'ブレスレット', uuid: 'cat' },
                target: { name: '女性', uuid: 'women' },
                tags: [],
                isActive: true,
                isRecommend: true,
                price: null,
                description: '',
                productImages: [],
                siteDetails: [],
            },
        })),
    },
}
export const MobileFeatured: Story = { ...Featured, globals: { viewport: { value: 'mobile1' } } }
export const UnavailablePhoto: Story = {
    args: {
        carouselImages: Featured.args!.carouselImages!.map((item, index) => (index === 1 ? { ...item, apiPath: '/image/unavailable.webp' } : item)),
    },
}
