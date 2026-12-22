import { Component, type ReactNode } from 'react';

// If anything in the app fails while it is showing, the person gets a way back instead of a blank page.
// History is kept on the device and is not touched.
export default class ErrorScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  declare props: { children: ReactNode };
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-[100dvh] flex items-center justify-center p-4 font-sans">
        <div role="alert" className="w-full max-w-[340px] rounded-3xl bg-[#fff3ee] px-5 py-6 text-center shadow-2xl">
          <h1 className="font-display text-xl font-semibold text-stone-900">Sorry, PeMA stopped</h1>
          <p className="mt-2 text-[15px] text-stone-600">Take a slow breath. Your saved sessions are safe on this device.</p>
          <button type="button" onClick={() => location.reload()} className="mt-4 min-h-[46px] w-full rounded-xl bg-stone-900 font-semibold text-white cursor-pointer">Open PeMA again</button>
        </div>
      </main>
    );
  }
}
