import { expect, within } from 'storybook/test'

import { Footer } from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

const meta: Meta<typeof Footer> = {
    component: Footer,
    parameters: {
        nextjs: {
            appDirectory: true,
        },
        layout: 'fullscreen',
    },
}

export default meta
type Story = StoryObj<typeof Footer>

export const Default: Story = {
    play: async ({ canvas }) => {
        const footer = within(canvas.getByRole('navigation', { name: 'フッター' }))
        await expect(footer.getByRole('link', { name: 'サイトのご利用について' })).toHaveAttribute('href', '/guide')
        await expect(footer.getByRole('link', { name: 'プライバシーポリシー' })).toHaveAttribute('href', '/privacy')
    },
}

export const Mobile: Story = { globals: { viewport: { value: 'mobile1' } } }
