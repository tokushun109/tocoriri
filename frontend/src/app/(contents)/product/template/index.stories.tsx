import ProductTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof ProductTemplate> = { component: ProductTemplate, parameters: { nextjs: { appDirectory: true } } }
export default meta
export const Default: StoryObj<typeof ProductTemplate> = { args: { categories: [], targets: [], productsByCategory: [] } }

export const Mobile: StoryObj<typeof ProductTemplate> = {
    ...Default,
    globals: { viewport: { value: 'mobile1' } },
    args: { categories: [{ uuid: 'bracelet', name: 'ブレスレット' }], targets: [{ uuid: 'women', name: 'レディース' }], productsByCategory: [] },
}

export const WithFilters: StoryObj<typeof ProductTemplate> = { ...Mobile, globals: { viewport: { value: 'desktop' } } }
