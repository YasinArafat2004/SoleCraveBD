// src/components/HeroVideo.jsx
//
// Hero video for the Home page (replaces the old slider).
//  - Tries to start WITH sound every time the site is loaded / refreshed.
//    Browsers often block sound-on autoplay; when that happens the video
//    starts muted and the first click / tap / key press anywhere on the page
//    turns the sound on (unless the visitor muted it themselves).
//  - Mute / unmute button in the bottom-right corner of the video.
//  - Pauses when scrolled out of view or when the browser tab is hidden.
//  - "Typewriter" text typed over the video (edit TYPE_LINES below).
//  - Clicking the video opens the product page of the shoe in the video
//    (set VIDEO_PRODUCT_ID below).

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaVolumeUp, FaVolumeMute } from 'react-icons/fa';
import './HeroVideo.css';

const VIDEO_SRC = '/videos/hero.mp4';
const POSTER_SRC = '/videos/hero-poster.jpg';

// The loading splash in App.jsx stays for ~1.5s. On a fresh load / refresh the
// video waits this long so the beginning (and its sound) isn't played behind
// the splash. Set to 0 to start immediately.
const FIRST_START_DELAY_MS = 1400;

// The shoe shown in the video. Clicking the video opens /product/<id>.
// (id 35 = "Adizero evo SL 2" in data.js)
const VIDEO_PRODUCT_ID = 35;
const VIDEO_PRODUCT_NAME = 'Adizero Evo SL 2';

// Typewriter text. Each line is typed, held, deleted, then the next one starts.
const TYPE_LINES = [
  'Welcome to SoleCrave',
  'Step into your next pair',
  'Find your perfect fit',
];
const TYPE_MS = 70;     // time per typed letter
const DELETE_MS = 35;   // time per deleted letter
const HOLD_MS = 1800;   // how long a finished line stays
const GAP_MS = 350;     // pause before the next line starts

// How long the "Tap for sound" hint stays visible when the browser blocked sound.
const HINT_MS = 6000;

// Lives outside the component: survives Home being unmounted when you open a
// product page, resets on a real page refresh.
const session = {
  started: false,   // has the video already been started once this page load?
  userMuted: false, // did the visitor press mute themselves?
};

// Types TYPE_LINES one after another. Returns the text to show right now.
// With "reduce motion" turned on it just shows the first line, without animation.
const useTypewriter = (lines, active) => {
  const [text, setText] = useState('');

  useEffect(() => {
    if (!active) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setText(lines[0]);
      return undefined;
    }

    let lineIndex = 0;
    let count = 0;
    let deleting = false;
    let timer;
    setText('');

    const tick = () => {
      const line = lines[lineIndex];
      if (!deleting) {
        count += 1;
        setText(line.slice(0, count));
        if (count === line.length) {
          deleting = true;
          timer = setTimeout(tick, HOLD_MS);
          return;
        }
        timer = setTimeout(tick, TYPE_MS);
      } else {
        count -= 1;
        setText(line.slice(0, count));
        if (count === 0) {
          deleting = false;
          lineIndex = (lineIndex + 1) % lines.length;
          timer = setTimeout(tick, GAP_MS);
          return;
        }
        timer = setTimeout(tick, DELETE_MS);
      }
    };

    // Same wait as the video on a fresh load, so typing starts as the splash fades.
    timer = setTimeout(tick, session.started ? 0 : FIRST_START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [active, lines]);

  return text;
};

const HeroVideo = ({ hidden = false }) => {
  const videoRef = useRef(null);
  const [muted, setMuted] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const typedText = useTypewriter(TYPE_LINES, !hidden);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    let disposed = false;
    let inView = false;
    let started = false;
    let blockedBySound = false;
    let startTimer;
    let hintTimer;

    const syncMuted = () => {
      if (!disposed) setMuted(video.muted);
    };

    // Play; if the browser refuses because of sound, fall back to muted.
    const safePlay = async () => {
      try {
        await video.play();
      } catch {
        if (!video.muted) {
          video.muted = true;
          blockedBySound = true;
          try {
            await video.play();
          } catch {
            /* e.g. data-saver mode: leave the poster image showing */
          }
        }
      }
      syncMuted();
      if (blockedBySound && !session.userMuted && !disposed) {
        setShowHint(true);
        hintTimer = setTimeout(() => setShowHint(false), HINT_MS);
      }
    };

    const firstStart = async () => {
      started = true;
      session.started = true;
      video.muted = session.userMuted; // sound ON unless the visitor muted it
      if (inView && !document.hidden) await safePlay();
    };

    video.muted = true; // matches the button's initial state until playback starts
    startTimer = setTimeout(firstStart, session.started ? 0 : FIRST_START_DELAY_MS);

    // Pause when off-screen, resume when back.
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (!started) return;
        if (inView && !document.hidden) safePlay();
        else video.pause();
      },
      { threshold: 0.25 }
    );
    io.observe(video);

    // Pause when the tab is in the background.
    const onVisibility = () => {
      if (!started) return;
      if (document.hidden) video.pause();
      else if (inView) safePlay();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // First interaction anywhere → turn the sound on (if it was only blocked
    // by the browser). Clicks on the mute button itself are ignored here.
    const unlockSound = (event) => {
      if (event.target?.closest?.('.hero-video__mute')) return;
      if (session.userMuted) return;
      if (video.muted && started) {
        video.muted = false;
        syncMuted();
        setShowHint(false);
      }
      removeUnlock();
    };
    const removeUnlock = () => {
      window.removeEventListener('click', unlockSound);
      window.removeEventListener('keydown', unlockSound);
      window.removeEventListener('touchend', unlockSound);
    };
    window.addEventListener('click', unlockSound);
    window.addEventListener('keydown', unlockSound);
    window.addEventListener('touchend', unlockSound);

    return () => {
      disposed = true;
      clearTimeout(startTimer);
      clearTimeout(hintTimer);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      removeUnlock();
      video.pause();
    };
  }, []);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const next = !video.muted;
    video.muted = next;
    session.userMuted = next;
    setMuted(next);
    setShowHint(false);
    if (!next && video.paused) video.play().catch(() => {});
  };

  return (
    <section className="hero-video" hidden={hidden} aria-label="SoleCrave featured video">
      <video
        ref={videoRef}
        className="hero-video__media"
        src={VIDEO_SRC}
        poster={POSTER_SRC}
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        tabIndex={-1}
      />

      {/* dark fade at the bottom so the text is easy to read */}
      <div className="hero-video__shade" aria-hidden="true" />

      {/* whole video is a link to the product it shows */}
      <Link
        to={`/product/${VIDEO_PRODUCT_ID}`}
        className="hero-video__link"
        aria-label={`View ${VIDEO_PRODUCT_NAME}`}
      />

      <p className="hero-video__type">
        <span className="hero-video__sr">{TYPE_LINES[0]}</span>
        <span aria-hidden="true">{typedText}</span>
        <span className="hero-video__caret" aria-hidden="true" />
      </p>

      {showHint && muted && (
        <span className="hero-video__hint" aria-hidden="true">
          Tap for sound
        </span>
      )}

      <button
        type="button"
        className="hero-video__mute"
        onClick={toggleMute}
        aria-label={muted ? 'Unmute video' : 'Mute video'}
        aria-pressed={muted}
        title={muted ? 'Unmute' : 'Mute'}
      >
        {muted ? <FaVolumeMute /> : <FaVolumeUp />}
      </button>
    </section>
  );
};

export default HeroVideo;
