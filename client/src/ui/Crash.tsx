/** Shown instead of a blank page when a screen breaks or its code can't be downloaded. */
import { Component, type ReactNode } from "react";

export class Crash extends Component<
  { children: ReactNode },
  { broken: boolean }
> {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  render() {
    if (!this.state.broken) return this.props.children;
    // Styled right here, because the screen's own styles may be what failed to load.
    return (
      <main
        role="alert"
        style={{
          maxWidth: "30rem",
          margin: "20vh auto",
          padding: "0 1.5rem",
          font: "16px/1.5 system-ui, sans-serif",
          color: "#17263b",
        }}
      >
        <h1 style={{ fontSize: "1.6rem" }}>This page didn't load</h1>
        <p>
          Your work on the server is safe. Check your connection, then try
          again.
        </p>
        <button onClick={() => location.reload()}>Try again</button>{" "}
        <a href="/dashboard">Go to the campus</a>
      </main>
    );
  }
}
