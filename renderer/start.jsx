import { Component } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import './styles.css';
import { start, startMostu, uzyj } from './store.js';
import { T } from './text.js';
import { Okno } from './components/window.jsx';
import { EkranMostu } from './components/update.jsx';

/** Gdy widok się wywróci, praca zespołu trwa dalej w głównym procesie, więc wystarczy narysować okno od nowa. */
class Zabezpieczenie extends Component {
  state = { blad: false };
  static getDerivedStateFromError() { return { blad: true }; }
  render() { return this.state.blad ? <div className="grid h-full place-items-center"><div className="max-w-[420px] p-6 text-center"><h2 className="text-[22px] font-semibold">{T.zacielo}</h2><p className="mt-2 text-cichy">{T.zacieloOpis}</p><button type="button" className="guzik glowny mt-5" onClick={() => location.reload()}>{T.wczytaj}</button></div></div> : this.props.children; }
}
/** Nowy język to nowy klucz, więc całe okno rysuje się od nowa w tym języku. */
const Calosc = () => <Okno key={uzyj(s => s.jezyk?.jezyk)} />, Most = () => uzyj(s => s.gotowe) && <EkranMostu />;
const most = new URLSearchParams(location.search).has('most');     // okno zastępcze na czas aktualizacji
createRoot(document.getElementById('korzen')).render(<MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 420, damping: 36 }}><Zabezpieczenie>{most ? <Most /> : <Calosc />}</Zabezpieczenie></MotionConfig>);
most ? startMostu() : start();
