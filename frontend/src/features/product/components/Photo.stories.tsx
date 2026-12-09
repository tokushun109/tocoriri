import { expect, waitFor } from 'storybook/test'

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

export const WithLoadingStatus: Story = {
    args: { loadingIndicator: 'status' },
    decorators: [
        (Story) => (
            <div style={{ height: 180, position: 'relative', width: 240 }}>
                <Story />
            </div>
        ),
    ],
    play: async ({ canvas }) => {
        const photo = canvas.getByRole<HTMLImageElement>('img', { name: '手編みのアクセサリー' })
        await waitFor(() => expect(photo.naturalWidth).toBeGreaterThan(0))
        await expect(canvas.getByRole('status')).toBeEmptyDOMElement()
    },
}

export const MissingSource: Story = {
    args: { src: '' },
    play: async ({ canvas }) => {
        await expect(canvas.getByText('写真を表示できません')).toBeVisible()
    },
}

export const LoadFailure: Story = {
    args: { loadingIndicator: 'status', src: 'data:image/png;base64,AA==' },
    play: async ({ canvas }) => {
        await expect(await canvas.findByText('写真を表示できません')).toBeVisible()
        await expect(canvas.queryByRole('status')).not.toBeInTheDocument()
    },
}
