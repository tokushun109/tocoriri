import { expect } from 'storybook/test'

import ContactTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof ContactTemplate> = { component: ContactTemplate, parameters: { nextjs: { appDirectory: true } } }
export default meta
export const Default: StoryObj<typeof ContactTemplate> = {
    play: async ({ canvas }) => {
        const privacyLink = canvas.getByRole('link', { name: 'プライバシーポリシーを読む（新しいタブで開きます）' })
        await expect(privacyLink).toHaveAttribute('href', '/privacy#inquiry')
        await expect(privacyLink).toHaveAttribute('target', '_blank')
    },
}

export const Focused: StoryObj<typeof ContactTemplate> = {
    play: ({ canvasElement }) => {
        canvasElement.querySelector<HTMLInputElement>('input[name="name"]')?.focus()
    },
}
