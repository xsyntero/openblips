import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import './styles.css';
import { start, startUpdateWindow, useStore } from './store.ts';
import { T } from './text.ts';
import { AppWindow } from './components/window.tsx';
import { ClosingScreen, Opening } from './components/closing.tsx';
import { UpdateScreen } from './components/update.tsx';

/** When the view crashes, the team keeps working in the main process, so drawing the window again is enough. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  override state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  override render() { return this.state.error ? <div className="grid h-full place-items-center"><div className="max-w-[420px] p-6 text-center"><h2 className="text-[22px] font-semibold">{T.stuck}</h2><p className="mt-2 text-quiet">{T.stuckHint}</p><button type="button" className="btn primary mt-5" onClick={() => location.reload()}>{T.load}</button></div></div> : this.props.children; }
}
/** A new language is a new key, so the whole window is drawn again in that language. */
const Root = () => <AppWindow key={useStore(s => s.language?.language)} />, UpdateApp = () => useStore(s => s.done) && <UpdateScreen />;
const updateWindow = new URLSearchParams(location.search).has('updateWindow');     // the stand-in window for the time of an update
createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 420, damping: 36 }}><ErrorBoundary>{updateWindow ? <UpdateApp /> : <Root />}</ErrorBoundary>{!updateWindow && <><Opening /><ClosingScreen /></>}</MotionConfig>);
updateWindow ? startUpdateWindow() : start();
