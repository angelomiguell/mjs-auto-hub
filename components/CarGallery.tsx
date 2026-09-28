"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { CaretLeft, CaretRight, CornersOut, MagnifyingGlassMinus, MagnifyingGlassPlus, X } from "@phosphor-icons/react/ssr";
import CarArt from "./CarArt";

type Props = { photos: string[]; title: string; altBase: string; body: string; color?: string; carId: string };

// Scroll a thumbnail strip (not the page) so the current thumbnail is visible
function scrollThumb(strip: HTMLElement | null, i: number) {
  const btn = strip?.children[i] as HTMLElement | undefined;
  if (!strip || !btn) return;
  const s = strip.getBoundingClientRect(), b = btn.getBoundingClientRect();
  if (b.left < s.left || b.right > s.right) strip.scrollLeft += b.left - s.left - (s.width - b.width) / 2;
  if (b.top < s.top || b.bottom > s.bottom) strip.scrollTop += b.top - s.top - (s.height - b.height) / 2;
}

export default function CarGallery({ photos, title, altBase, body, color, carId }: Props) {
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const lb = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const lbThumbs = useRef<HTMLDivElement>(null);
  const lbStage = useRef<HTMLDivElement>(null);
  const lbImg = useRef<HTMLImageElement>(null);
  const touchX = useRef<number | null>(null);
  const many = photos.length > 1;
  const alt = (i: number) => `${altBase}, photo ${i + 1} of ${photos.length}`;

  const go = useCallback((i: number) => {
    if (!photos.length) return;
    setAt((i + photos.length) % photos.length);
    setZoomed(false);
  }, [photos.length]);

  useEffect(() => { scrollThumb(open ? lbThumbs.current : thumbs.current, at); }, [at, open]);

  const openViewer = () => {
    const d = lb.current;
    if (!photos.length || !d || d.open) return;
    document.documentElement.classList.add("lb-lock");
    d.showModal();
    setOpen(true);
    // Real full screen where the browser allows it (not on iPhone); the viewer still fills the window otherwise
    if (d.requestFullscreen && matchMedia("(pointer:fine)").matches) d.requestFullscreen().catch(() => {});
  };
  const closeViewer = () => { if (lb.current?.open) lb.current.close(); };

  useEffect(() => {
    const d = lb.current;
    if (!d) return;
    const onClose = () => {
      document.documentElement.classList.remove("lb-lock");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setZoomed(false);
      setOpen(false);
    };
    // Leaving browser full screen (Esc) closes the viewer too, so one Esc is enough
    const onFs = () => { if (!document.fullscreenElement) closeViewer(); };
    d.addEventListener("close", onClose);
    document.addEventListener("fullscreenchange", onFs);
    return () => { d.removeEventListener("close", onClose); document.removeEventListener("fullscreenchange", onFs); };
  }, []);

  // Zoom: click the photo (or the magnifier) to see it at double size, then drag or scroll to look around
  const zoomAt = (fx = 0.5, fy = 0.5) => {
    setZoomed(true);
    requestAnimationFrame(() => {
      const s = lbStage.current, img = lbImg.current;
      if (!s || !img) return;
      const r = s.getBoundingClientRect();
      s.scrollLeft = img.offsetWidth * fx - r.width / 2;
      s.scrollTop = img.offsetHeight * fy - r.height / 2;
    });
  };
  const unzoom = () => { setZoomed(false); if (lbStage.current) lbStage.current.scrollLeft = lbStage.current.scrollTop = 0; };

  const swipeStart = (e: TouchEvent) => { touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null; };
  const swipeEnd = (e: TouchEvent) => {
    if (touchX.current === null || zoomed) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 40) go(at + (dx < 0 ? 1 : -1));
  };
  const arrows = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); }
  };

  if (!photos.length) {
    return (
      <div className="gallery single">
        <div className="g-stage">
          <div className="g-drawing">
            <CarArt body={body} color={color} uid={`gallery-${carId}`} label={`Drawing of a ${body.toLowerCase()}`} />
            <p>Photos coming soon</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={"gallery" + (many ? "" : " single")}>
      <div
        className="g-stage" ref={stage} tabIndex={0} aria-roledescription="carousel" aria-label="Photos"
        onKeyDown={e => { if (e.key === "Enter" && e.target === stage.current) { e.preventDefault(); openViewer(); } arrows(e); }}
        onTouchStart={swipeStart} onTouchEnd={swipeEnd}
      >
        <button type="button" className="g-slide" onClick={openViewer} aria-label={`${alt(at)}. Open full screen`}>
          <Image key={photos[at]} src={photos[at]} alt={alt(at)} fill priority={at === 0} sizes="(max-width: 1000px) 100vw, 760px" />
        </button>
        {many && (
          <>
            <button type="button" className="g-nav g-prev" aria-label="Previous photo" onClick={() => go(at - 1)}><CaretLeft weight="bold" aria-hidden /></button>
            <button type="button" className="g-nav g-next" aria-label="Next photo" onClick={() => go(at + 1)}><CaretRight weight="bold" aria-hidden /></button>
            <span className="g-count" aria-live="polite">{at + 1} / {photos.length}</span>
          </>
        )}
        <button type="button" className="g-full" aria-label="View photos full screen" onClick={openViewer}><CornersOut weight="bold" aria-hidden /><span>Full screen</span></button>
      </div>
      {many && (
        <div className="g-thumbs" ref={thumbs} role="group" aria-label="All photos">
          {photos.map((src, i) => (
            <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === at} onClick={() => go(i)}>
              <Image src={src} alt="" fill sizes="120px" />
            </button>
          ))}
        </div>
      )}

      <dialog className="lightbox" ref={lb} aria-label="Photos" onKeyDown={arrows}>
        <div className="lb-top">
          <span className="lb-title">{title}</span>
          <span className="lb-count" aria-live="polite">{many ? `${at + 1} / ${photos.length}` : ""}</span>
          <button type="button" className="lb-btn" aria-pressed={zoomed} aria-label={zoomed ? "Zoom out" : "Zoom in"} onClick={() => (zoomed ? unzoom() : zoomAt())}>
            {zoomed ? <MagnifyingGlassMinus weight="bold" aria-hidden /> : <MagnifyingGlassPlus weight="bold" aria-hidden />}
          </button>
          <button type="button" className="lb-btn" aria-label="Close full screen photos" onClick={closeViewer}><X weight="bold" aria-hidden /></button>
        </div>
        <div
          className={"lb-stage" + (zoomed ? " zoomed" : "")} ref={lbStage}
          onClick={e => { if (e.target === lbStage.current && !zoomed) closeViewer(); }}
          onTouchStart={swipeStart} onTouchEnd={swipeEnd}
        >
          {open && (
            // Full-size original so zooming shows real detail
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={photos[at]} ref={lbImg} src={photos[at]} alt={alt(at)} draggable={false}
              onClick={e => {
                if (zoomed) { unzoom(); return; }
                const r = e.currentTarget.getBoundingClientRect();
                zoomAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
              }}
            />
          )}
          {many && (
            <>
              <button type="button" className="lb-nav lb-prev" aria-label="Previous photo" onClick={() => go(at - 1)}><CaretLeft weight="bold" aria-hidden /></button>
              <button type="button" className="lb-nav lb-next" aria-label="Next photo" onClick={() => go(at + 1)}><CaretRight weight="bold" aria-hidden /></button>
            </>
          )}
        </div>
        {many && (
          <div className="lb-thumbs" ref={lbThumbs} role="group" aria-label="All photos">
            {photos.map((src, i) => (
              <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === at} onClick={() => go(i)}>
                <Image src={src} alt="" fill sizes="88px" />
              </button>
            ))}
          </div>
        )}
      </dialog>
    </div>
  );
}
