import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrankHogBridge } from '@shared/ipc/contract'
import { DEFAULT_SETTINGS, mergeSettings, type AppSettingsPatch } from '@shared/settings'
import { agreedToTerms } from '@core/community/safety'
import { db } from '../../db/db'
import { settingsStore } from '../../stores/settings'
import { SignInForm } from './SignInForm'

const answers = new Map<string, { ok: boolean; error?: string }>()
const invoke = vi.fn(async (channel: string, req: unknown) => {
  if (channel === 'settings.patch') return mergeSettings(settingsStore.getState(), req as AppSettingsPatch)
  return answers.get(channel) ?? { ok: true }
})

beforeEach(async () => {
  await db().delete()
  await db().open()
  window.crankhog = { invoke, on: () => () => undefined, send: () => undefined } as unknown as CrankHogBridge
  settingsStore.setState({ ...DEFAULT_SETTINGS }, true)
  answers.clear()
  invoke.mockClear()
})
afterEach(() => cleanup())

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('signing in', () => {
  it('signs a new rider up by an emailed code, agreeing to the Community terms', async () => {
    const signedIn = vi.fn()
    render(<SignInForm onSignedIn={signedIn} onAddProfile={() => undefined} />)
    type('Email', 'jo@example.com')
    expect((screen.getByTestId('cloud-send-code') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByTestId('cloud-agree-terms'))
    await act(async () => fireEvent.click(screen.getByTestId('cloud-send-code')))
    expect(invoke).toHaveBeenCalledWith('cloud.sendCode', { email: 'jo@example.com' })
    type('Code', '123456')
    await act(async () => fireEvent.click(screen.getByTestId('cloud-verify')))
    expect(invoke).toHaveBeenCalledWith('cloud.verifyCode', { email: 'jo@example.com', code: '123456' })
    expect(signedIn).toHaveBeenCalledWith(expect.stringMatching(/^Signed in/))
    expect(agreedToTerms(settingsStore.getState().community)).toBe(true)
  })

  it('swaps the code for a password box under “Have a password?”, with no terms box (nobody signs up that way)', async () => {
    const signedIn = vi.fn()
    render(<SignInForm onSignedIn={signedIn} onAddProfile={() => undefined} />)
    expect(screen.queryByLabelText('Password')).toBeNull()
    fireEvent.click(screen.getByText('Have a password?'))
    expect(screen.queryByTestId('cloud-send-code')).toBeNull()
    expect(screen.queryByTestId('cloud-agree-terms')).toBeNull()
    type('Email', 'review@crankhog.app')
    type('Password', 'correct horse')
    await act(async () => fireEvent.click(screen.getByTestId('cloud-password-sign-in')))
    expect(invoke).toHaveBeenCalledWith('cloud.signInWithPassword', { email: 'review@crankhog.app', password: 'correct horse' })
    expect(invoke).not.toHaveBeenCalledWith('cloud.sendCode', expect.anything())
    expect(signedIn).toHaveBeenCalledWith(expect.stringMatching(/^Signed in/))
  })

  it('says what the cloud said when a password is refused, and goes back to codes', async () => {
    answers.set('cloud.signInWithPassword', { ok: false, error: 'That email and password didn’t work.' })
    const signedIn = vi.fn()
    render(<SignInForm onSignedIn={signedIn} onAddProfile={() => undefined} />)
    fireEvent.click(screen.getByTestId('cloud-password-toggle'))
    type('Email', 'someone@example.com')
    type('Password', 'guess')
    await act(async () => fireEvent.click(screen.getByTestId('cloud-password-sign-in')))
    expect(screen.getByRole('status').textContent).toBe('That email and password didn’t work.')
    expect(signedIn).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Sign in with a code instead'))
    expect(screen.queryByLabelText('Password')).toBeNull()
    expect(screen.getByTestId('cloud-send-code')).toBeDefined()
  })
})
