import { expect, within } from 'storybook/test'

import { PublicShell } from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

const meta: Meta<typeof PublicShell> = {
    component: PublicShell,
    args: { children: <h1>作品一覧</h1>, track: false },
    parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
}

export default meta
type Story = StoryObj<typeof PublicShell>

export const Default: Story = {
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('main')).toHaveTextContent('作品一覧')
        await expect(canvas.getByRole('navigation', { name: 'フッター' })).toBeInTheDocument()
    },
}

export const LinkPage: Story = {
    args: { children: <h1>販売先・SNS</h1>, isLinkPage: true },
    parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/link' } } },
    play: async ({ canvas }) => {
        const footer = canvas.getByRole('contentinfo')
        await expect(footer).toHaveTextContent('© tocoriri')
        await expect(within(footer).getByRole('link', { name: 'プライバシーポリシー' })).toHaveAttribute('href', '/privacy')
    },
}
