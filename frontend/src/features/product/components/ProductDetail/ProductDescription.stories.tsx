import { expect } from 'storybook/test'

import { ProductDescription } from './ProductDescription'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

const lastLine = 'お手入れにはやわらかい布をお使いください。'
const longText = `${'天然石の色に合わせて糸を選び、ひと粒ずつ丁寧に編んでいます。\n'.repeat(12)}${lastLine}`

const meta: Meta<typeof ProductDescription> = {
    component: ProductDescription,
    args: { text: '天然石を編み込んだブレスレットです。' },
}

export default meta
type Story = StoryObj<typeof ProductDescription>

export const Default: Story = {
    play: async ({ args, canvas }) => {
        const section = canvas.getByRole('region', { name: '作品について' })
        await expect(section).toBeVisible()
        await expect(canvas.getByText(args.text, { selector: 'p[id]' })).toBeVisible()
        await expect(canvas.queryByRole('button', { name: '続きを読む' })).not.toBeInTheDocument()
    },
}

export const LongDescription: Story = {
    args: { text: longText },
    play: async ({ canvas, userEvent }) => {
        await expect(canvas.getByRole('heading', { name: '作品について' })).toBeVisible()
        const more = await canvas.findByRole('button', { name: '続きを読む' })
        await expect(more).toHaveAttribute('aria-expanded', 'false')
        await userEvent.click(more)
        const close = await canvas.findByRole('button', { name: '閉じる' })
        await expect(close).toHaveAttribute('aria-expanded', 'true')
        await expect(canvas.getByText(new RegExp(lastLine))).toBeVisible()
        await userEvent.click(close)
        await expect(await canvas.findByRole('button', { name: '続きを読む' })).toHaveAttribute('aria-expanded', 'false')
    },
}

export const MobileDescription: Story = { ...LongDescription, globals: { viewport: { value: 'mobile1' } } }
export const MobileShortDescription: Story = { ...Default, globals: { viewport: { value: 'mobile1' } } }
