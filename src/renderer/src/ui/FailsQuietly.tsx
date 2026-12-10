import { Component, type ReactNode } from 'react'

interface Props {
  /** Called once, when a part under it fails. */
  onFail: () => void
  children: ReactNode
}

/**
 * For a part the page can do without, like a map on the ride screen: if it fails to load or draw (say the web app
 * was deployed since the page opened and its file is gone, while a ride records so the page can't reload), it
 * goes and `onFail` puts the stand-in up, rather than the error taking the ride screen down with it.
 */
export class FailsQuietly extends Component<Props, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  override componentDidCatch(error: unknown): void {
    console.warn('[page] a part failed and was left out', error)
    this.props.onFail()
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children
  }
}
