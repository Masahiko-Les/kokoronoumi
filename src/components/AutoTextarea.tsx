import { useLayoutEffect, useRef, type ComponentProps } from 'react';

type Props = Omit<ComponentProps<'textarea'>, 'ref' | 'value'> & { value: string };

/** 書いた分だけ縦に伸びる入力欄。長い文章も、欄の中をスクロールせずに読み返せる */
export function AutoTextarea({ value, className = '', ...rest }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      // 高さを測り直す間に、画面のスクロール位置がずれないようにする
      const scroller = el.closest('.panel-scroll, .win-form');
      const top = scroller?.scrollTop ?? 0;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
      if (scroller) scroller.scrollTop = top;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [value]);

  return <textarea {...rest} ref={ref} value={value} className={`input input--area input--auto ${className}`} />;
}
