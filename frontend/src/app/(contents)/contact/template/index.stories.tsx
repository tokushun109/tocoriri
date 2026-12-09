import ContactTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof ContactTemplate> = { component: ContactTemplate, parameters: { nextjs: { appDirectory: true } } }
export default meta
export const Default: StoryObj<typeof ContactTemplate> = {}

export const Focused: StoryObj<typeof ContactTemplate> = {
    play: ({ canvasElement }) => {
        canvasElement.querySelector<HTMLInputElement>('input[name="name"]')?.focus()
    },
}
