"use client";

import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import "./tip.css";

/**
 * A short explanation of a word or a control.
 * - <Tip text="…">shot list</Tip>   the words become a button with a dotted underline
 * - <Tip text="…"><button …/></Tip> an existing control: the tip is tied to it as its description
 * - <Tip text="…" />                a small "i"
 * It opens on mouse hover and on keyboard focus, and a tap toggles a word or an "i" (a tap on a control does what the control
 * does). It closes on Escape, scrolling, or a press elsewhere. `once` (a storage key) opens it by itself the first time it is
 * shown to a visitor, `delay` ms after it appears and for 4.5 s: for controls on touch screens, which have no hover.
 * The box is fixed to the screen, so a scrolling table or a rounded card cannot clip it; screen readers read it as the
 * trigger's description.
 */
export default function Tip({ text, children, once, delay = 0 }: { text: string; children?: ReactNode; once?: string; delay?: number }) {
  const id = useId();
  const wrap = useRef<HTMLSpanElement>(null), box = useRef<HTMLSpanElement>(null), touch = useRef(false);
  const [open, setOpen] = useState(false);
  const control = isValidElement(children);

  useEffect(() => {
    if (!once) return;
    try { if (localStorage.getItem(once)) return; localStorage.setItem(once, "1"); } catch { return; }
    const show = setTimeout(() => setOpen(true), delay), hide = setTimeout(() => setOpen(false), delay + 4500);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [once, delay]);

  useEffect(() => {
    if (!open) return;
    const trigger = wrap.current?.firstElementChild, b = box.current;
    if (!trigger || !b) return;
    const t = trigger.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
    b.style.left = `${Math.round(Math.min(innerWidth - w - 8, Math.max(8, t.left + t.width / 2 - w / 2)))}px`;
    b.style.top = `${Math.round(t.top - h - 10 >= 8 ? t.top - h - 10 : t.bottom + 10)}px`; // above, or below where there is no room
    const close = () => setOpen(false);
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("scroll", close, { capture: true, passive: true });
    addEventListener("resize", close);
    addEventListener("pointerdown", away);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("scroll", close, { capture: true });
      removeEventListener("resize", close);
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", key);
    };
  }, [open]);

  const trigger = control
    ? cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": id })
    : (
      <button type="button" className={children ? "tip-term" : "tip-i"} aria-label={children ? undefined : text}
        aria-describedby={children ? id : undefined} onClick={() => touch.current && setOpen((o) => !o)}>
        {children ?? "i"}
      </button>
    );
  return (
    <span ref={wrap} className="tip" data-control={control || undefined}
      onPointerDown={(e) => { touch.current = e.pointerType !== "mouse"; }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(false); }}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setOpen(true); }}
      onBlur={() => setOpen(false)}>
      {trigger}
      <span ref={box} role="tooltip" id={id} className="tip-box" data-open={open || undefined}>{text}</span>
    </span>
  );
}
