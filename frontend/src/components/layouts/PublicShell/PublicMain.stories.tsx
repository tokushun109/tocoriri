import { expect } from 'storybook/test'

import { PublicMain } from './PublicMain'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

const meta: Meta<typeof PublicMain> = {
    component: PublicMain,
    args: { children: <h1>とこりりについて</h1> },
    parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
}

export default meta
type Story = StoryObj<typeof PublicMain>

export const Default: Story = {
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('main')).toHaveTextContent('とこりりについて')
    },
}

export const ProductPage: Story = {
    args: {
        children: (
            <article>
                <h1 data-page-copy="">手編みのブレスレット</h1>
                <section data-reveal="">
                    <h2>作品について</h2>
                    <p>天然石を一粒ずつ編み込んだ作品です。</p>
                </section>
            </article>
        ),
    },
    parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/product/sample' } } },
}
