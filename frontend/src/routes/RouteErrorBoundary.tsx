import { Component, type ErrorInfo, type ReactNode } from 'react'
import { isChunkLoadError } from './chunk-load-error'
import { RouteErrorPage } from './pages'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {}

  private handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    return this.state.hasError ? (
      <RouteErrorPage
        isChunkError={isChunkLoadError(this.state.error)}
        onRetry={this.handleRetry}
      />
    ) : (
      this.props.children
    )
  }
}
