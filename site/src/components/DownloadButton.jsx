import { useEffect, useRef, useState } from 'react';
import { RELEASES, installerUrl, platformOf } from '../download.js';

const WindowsMark = () => <svg className="size-[1em] flex-none" viewBox="0 0 20 20" aria-hidden="true"><path d="M1 1h8.4v8.4H1zM10.6 1H19v8.4h-8.4zM1 10.6h8.4V19H1zM10.6 10.6H19V19h-8.4z" fill="currentColor" /></svg>;

/** The download button and the line under it. Put both in a wrapping flex row: the line takes a full row of its own, below the other buttons.
 *  The HTML always has a plain link to the releases page, so it works without JavaScript. The system is recognized only in the browser. */
export const DownloadButton = ({ t, size = 'md', tone = 'light' }) => {
  const [platform, setPlatform] = useState('windows'), [note, setNote] = useState(null), address = useRef(null);
  useEffect(() => setPlatform(platformOf(navigator.userAgent, navigator.maxTouchPoints)), []);
  const phone = platform === 'phone';
  const prepare = () => { if (!phone) address.current ??= installerUrl(); return address.current; };

  const download = async event => {
    // A click that opens a new tab or window stays an ordinary link.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setNote('hint');
    location.assign(await prepare());
  };
  const send = async event => {
    event.preventDefault();
    const url = location.origin + location.pathname;
    if (navigator.share) { try { await navigator.share({ url }); } catch { /* closed without sending */ } return; }
    try { await navigator.clipboard.writeText(url); setNote('copied'); } catch { setNote('address'); }
  };

  return <>
    <a href={RELEASES} className={`pill ${tone} ${size === 'lg' ? 'large' : ''} max-sm:w-full`} onClick={phone ? send : download} onPointerEnter={prepare} onFocus={prepare}>
      {phone ? t.sendLink : <><WindowsMark />{t.label}</>}
    </a>
    <div aria-live="polite" className="order-last basis-full text-[.94rem]">
      {(platform === 'mac' || platform === 'linux') && <p className="mt-3">{t.onlyWindows}</p>}
      {note === 'hint' && <p className="mt-3">{t.hint} <a className="text-link" href="#install">{t.hintLink}</a></p>}
      {note === 'copied' && <p className="mt-3">{t.copied}</p>}
      {note === 'address' && <p className="mt-3 break-all select-all">{location.origin + location.pathname}</p>}
    </div>
  </>;
};
