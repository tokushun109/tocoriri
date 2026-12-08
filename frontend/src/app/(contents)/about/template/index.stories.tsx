import AboutTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof AboutTemplate> = { component: AboutTemplate, parameters: { nextjs: { appDirectory: true } } }
export default meta
export const Default: StoryObj<typeof AboutTemplate> = {
    args: {
        salesSiteList: [{ name: 'Creema', url: 'https://example.com/shop' }],
        snsList: [{ name: 'Instagram', url: 'https://example.com/social' }],
    },
}
