import { Checkmark16Regular, ChevronDown16Regular, ChevronRight16Regular } from '@fluentui/react-icons';
import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { cx } from '../lib/cx.ts';
import css from './ui.module.css';

export type MenuEntry =
  | 'line'
  | {
      label: string;
      /** Name for lessons and tests. The label is used when it is left out. */
      t?: string;
      icon?: ReactNode;
      keys?: string;
      checked?: boolean;
      off?: boolean;
      on?: () => void;
      sub?: MenuEntry[];
    };

export function MenuList({ entries, close, className }: { entries: MenuEntry[]; close: () => void; className?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(false);
  useLayoutEffect(() => {
    const rect = box.current?.getBoundingClientRect();
    const screen = box.current?.closest('[data-screen]')?.getBoundingClientRect();
    if (rect && screen) setLeft(rect.right + 200 > screen.right);
  }, []);
  return (
    <div ref={box} className={cx(css.menu, className)} role="menu">
      {entries.map((entry, i) => {
        if (entry === 'line') return <hr key={`line${i}`} className={css.line} />;
        const { label, t = label, icon, keys, checked, off, on, sub } = entry;
        return (
          <div key={t} style={{ position: 'relative' }} onPointerEnter={() => setOpen(sub ? t : null)}>
            {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-checked is only set when the role is menuitemcheckbox */}
            <button
              type="button"
              role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
              aria-checked={checked}
              aria-haspopup={sub ? 'menu' : undefined}
              className={css.item}
              disabled={off}
              data-t={`menu:${t}`}
              onClick={() => {
                if (sub) {
                  setOpen(t);
                  return;
                }
                close();
                on?.();
              }}
            >
              <i>{checked ? <Checkmark16Regular /> : icon}</i>
              {label}
              {keys && <kbd>{keys}</kbd>}
              {sub && <span className={css.arrow}><ChevronRight16Regular /></span>}
            </button>
            {sub && open === t && <MenuList entries={sub} close={close} className={cx(css.sub, left && css.subLeft)} />}
          </div>
        );
      })}
    </div>
  );
}

/** Closes something when he clicks outside it or presses Esc. */
export function useOutside(open: boolean, close: () => void): Ref<HTMLDivElement> {
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    const down = (event: PointerEvent) => {
      if (event.target instanceof Node && !box.current?.contains(event.target)) latest.current();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      latest.current();
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key, true);
    };
  }, [open]);
  return box;
}

export function Drop({ t, label, className, entries, children, align = 'left' }: { t: string; label: string; className?: string | undefined; entries: MenuEntry[]; children: ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const box = useOutside(open, () => setOpen(false));
  return (
    <div ref={box} className={css.anchor}>
      <button type="button" className={className} aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} data-t={t} onClick={() => setOpen(!open)}>
        {children}
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '100%', [align]: 0, zIndex: 60 }}>
          <MenuList entries={entries} close={() => setOpen(false)} className={cx(align === 'right' && css.fromRight)} />
        </div>
      )}
    </div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { t: string; accent?: boolean };
export const Button = ({ t, accent, className, ...rest }: ButtonProps) => (
  <button type="button" data-t={t} className={cx(css.button, accent && css.accent, className)} {...rest} />
);

export function Toggle({ t, on, label, set, words = true }: { t: string; on: boolean; label: string; set: (on: boolean) => void; words?: boolean }) {
  return (
    <span className={css.toggle}>
      {words && <span aria-hidden="true">{on ? 'On' : 'Off'}</span>}
      <button type="button" role="switch" aria-checked={on} aria-label={label} data-t={t} onClick={() => set(!on)} />
    </span>
  );
}

export function Select<T extends string>({ t, value, options, set, label }: { t: string; value: T; options: { value: T; label: string }[]; set: (value: T) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useOutside(open, () => setOpen(false));
  return (
    <div ref={box} className={css.select}>
      <button type="button" className={css.button} data-t={t} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {options.find((o) => o.value === value)?.label ?? value}
        <ChevronDown16Regular />
      </button>
      {open && <MenuList close={() => setOpen(false)} entries={options.map((o) => ({ label: o.label, checked: o.value === value, on: () => set(o.value) }))} />}
    </div>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { t: string; ref?: Ref<HTMLInputElement> };
export const Field = ({ t, className, ref, ...rest }: FieldProps) => <input ref={ref} data-t={t} className={cx(css.field, className)} spellCheck={false} autoComplete="off" {...rest} />;
