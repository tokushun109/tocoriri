'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import OpenInNew from '@mui/icons-material/OpenInNew'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useForm, SubmitHandler } from 'react-hook-form'

import { postContact } from '@/apis/contact'
import { ContactSchema } from '@/features/contact/schema'
import { IContact } from '@/features/contact/type'

import styles from './styles.module.scss'

const ContactTemplate = () => {
    const [success, setSuccess] = useState<boolean>(false)
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const router = useRouter()
    useEffect(() => {
        if (!success) return
        const timer = setTimeout(() => router.push('/'), 3000)
        return () => clearTimeout(timer)
    }, [router, success])

    const {
        register,
        handleSubmit,
        formState: { errors, isValid },
    } = useForm<IContact>({
        mode: 'onChange',
        resolver: zodResolver(ContactSchema),
    })

    const onSubmit: SubmitHandler<IContact> = async (data) => {
        try {
            setIsSubmitting(true)
            setSubmitError(null)
            await postContact({ form: data })
            setSuccess(true)
        } catch {
            setSubmitError('送信中にエラーが発生しました。もう一度お試しください。')
        } finally {
            setIsSubmitting(false)
        }
    }

    const fields = [
        ['name', 'お名前', 'text', 'name'],
        ['email', 'メールアドレス', 'email', 'email'],
        ['content', 'お問い合わせ内容', 'textarea', 'off'],
    ] as const
    return (
        <section className={styles['page']}>
            <h1>お問い合わせ</h1>
            {success ? (
                <p role="status">
                    お問い合わせを送信しました。
                    <br />
                    3秒後にトップへ戻ります。
                </p>
            ) : (
                <>
                    <p>お問い合わせ・ご意見・ご相談はこちらから</p>
                    <form noValidate onSubmit={handleSubmit(onSubmit)}>
                        {fields.map(([id, label, type, autoComplete]) => {
                            const message = errors[id]?.message
                            const props = {
                                ...register(id),
                                id,
                                autoComplete,
                                required: true,
                                'aria-invalid': !!message,
                                'aria-describedby': message ? id + '-error' : undefined,
                            }
                            return (
                                <div data-reveal="" key={id}>
                                    <label htmlFor={id}>{label}</label>
                                    <small>（必須）</small>
                                    {type === 'textarea' ? <textarea {...props} maxLength={2000} rows={6} /> : <input {...props} type={type} />}
                                    {message && (
                                        <span id={id + '-error'} role="alert">
                                            {message}
                                        </span>
                                    )}
                                </div>
                            )
                        })}
                        {submitError && <p role="alert">{submitError}</p>}
                        <p className={styles['privacy-notice']}>
                            <Link
                                aria-label="プライバシーポリシーを読む（新しいタブで開きます）"
                                href="/privacy#inquiry"
                                rel="noopener"
                                target="_blank"
                            >
                                プライバシーポリシーを読む
                                <OpenInNew aria-hidden="true" fontSize="inherit" />
                            </Link>
                        </p>
                        <button disabled={isSubmitting || !isValid} type="submit">
                            {isSubmitting ? '送信中...' : '送信する'}
                            <span aria-hidden="true">→</span>
                        </button>
                    </form>
                </>
            )}
        </section>
    )
}
export default ContactTemplate
