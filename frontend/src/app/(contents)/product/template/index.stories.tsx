import ProductTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof ProductTemplate> = { component: ProductTemplate, parameters: { nextjs: { appDirectory: true } } }
export default meta
export const Default: StoryObj<typeof ProductTemplate> = { args: { categories: [], targets: [], productsByCategory: [] } }
