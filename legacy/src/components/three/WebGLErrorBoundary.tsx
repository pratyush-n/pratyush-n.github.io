import React from 'react'

interface Props {
  fallback?: React.ReactNode
  children: React.ReactNode
}

interface State {
  hasError: boolean
}

export class WebGLErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex h-full w-full items-center justify-center bg-[#06070a]">
            <img
              src="./evidence/astrolabe_og.png"
              alt="Neural Astrolabe 3D Studio Render"
              className="h-full w-full object-cover opacity-80"
            />
          </div>
        )
      )
    }
    return this.props.children
  }
}
