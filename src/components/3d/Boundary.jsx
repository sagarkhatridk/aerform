import { Component } from 'react'

/** Catches a failure in the 3D layer (WebGL, model load) so the page keeps its still render. */
export default class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err) {
    this.props.onError?.(err)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
