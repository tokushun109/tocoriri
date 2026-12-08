'use client'

import MailOutline from '@mui/icons-material/MailOutline'
import Link from 'next/link'
import { useRef } from 'react'

import { MenuScreen } from './components/MenuScreen'
import styles from './styles.module.scss'

export const Header = ({ isDisabled = false, isLinkPage = false }: { isDisabled?: boolean; isLinkPage?: boolean }) => {
    const menu = useRef<HTMLDialogElement>(null)
    const close = () => menu.current?.close()
    const bar = (open: boolean) => (
        <div className={styles['bar']}>
            {!isDisabled && (
                <button
                    aria-haspopup={open ? undefined : 'dialog'}
                    aria-label={open ? 'メニューを閉じる' : 'メニューを開く'}
                    className={styles['trigger']}
                    onClick={open ? close : () => menu.current?.showModal()}
                    type="button"
                >
                    <span aria-hidden="true" className={styles['lines']} />
                    <span className={styles['label']}>{open ? 'Close' : 'Menu'}</span>
                </button>
            )}
            <Link aria-label="とこりり トップ" className={styles['brand']} href="/" onClick={close}>
                tocoriri
            </Link>
            {!isDisabled && (
                <Link aria-label="お問い合わせ" className={styles['contact']} href="/contact" onClick={close}>
                    <span className={styles['label']}>Contact</span>
                    <MailOutline fontSize="small" />
                </Link>
            )}
        </div>
    )
    return (
        <header className={styles['header']} data-links={isLinkPage || undefined}>
            {bar(false)}
            {!isDisabled && (
                <dialog
                    aria-label="メインメニュー"
                    className={styles['dialog']}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) close()
                    }}
                    ref={menu}
                >
                    {bar(true)}
                    <MenuScreen onCloseClick={close} />
                </dialog>
            )}
        </header>
    )
}
