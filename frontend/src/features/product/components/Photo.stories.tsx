import { expect } from 'storybook/test'

import { Photo } from './Photo'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

const meta: Meta<typeof Photo> = {
    component: Photo,
    args: {
        alt: '手編みのアクセサリー',
        fallback: <p>写真を表示できません</p>,
        height: 180,
        src: '/image/about/story.jpg',
        width: 240,
    },
}

export default meta
type Story = StoryObj<typeof Photo>

export const Default: Story = {
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('img', { name: '手編みのアクセサリー' })).toBeVisible()
    },
}

export const MissingSource: Story = {
    args: { src: '' },
    play: async ({ canvas }) => {
        await expect(canvas.getByText('写真を表示できません')).toBeVisible()
    },
}

export const LoadFailure: Story = {
    args: { src: 'data:image/png;base64,AA==' },
    play: async ({ canvas }) => {
        await expect(await canvas.findByText('写真を表示できません')).toBeVisible()
    },
}
