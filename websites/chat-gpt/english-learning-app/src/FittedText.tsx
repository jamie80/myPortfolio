import { useLayoutEffect, useRef } from "react";

const minimumFontSize = 12;

export default function FittedText({ text }: { text: string }) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const label = labelRef.current;
    const content = textRef.current;
    const container = label?.parentElement;
    if (!label || !content || !container) return;

    const range = document.createRange();
    range.selectNodeContents(content);
    let reported = false;

    const fit = () => {
      if (!label.clientWidth) return;

      const baseSize = parseFloat(getComputedStyle(label).fontSize);
      const minSize = Math.min(baseSize, minimumFontSize);
      const { left, right } = label.getBoundingClientRect();
      const { paddingTop, paddingBottom } = getComputedStyle(container);
      const availableHeight =
        container.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);

      const fits = (size: number, wrap: boolean) => {
        content.style.fontSize = size === baseSize ? "" : `${size}px`;
        content.style.whiteSpace = wrap ? "normal" : "nowrap";
        return (
          content.offsetHeight <= availableHeight + 1 &&
          Array.from(range.getClientRects()).every(
            (rect) => rect.left >= left - 0.1 && rect.right <= right + 0.1,
          )
        );
      };

      const canFit = (() => {
        if (fits(baseSize, false)) return true;

        const wrap = !fits(minSize, false);
        if (wrap && !fits(minSize, true)) return false;
        if (wrap && fits(baseSize, true)) return true;

        let low = minSize;
        let high = baseSize;
        while (high - low > 0.1) {
          const middle = (low + high) / 2;
          if (fits(middle, wrap)) low = middle;
          else high = middle;
        }
        fits(low, wrap);
        return true;
      })();

      label.toggleAttribute("data-text-overflow", !canFit);
      if (!canFit && !reported) {
        console.warn(
          `Vocabulary label "${text}" does not fit at ${minSize}px in ${label.clientWidth}px of width.`,
        );
      }
      reported = !canFit;
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(label);
    observer.observe(container);
    window.addEventListener("resize", fit);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [text]);

  return (
    <span className="fitted-text" ref={labelRef}>
      <span className="fitted-text-size" aria-hidden="true">
        {text}
      </span>
      <span className="fitted-text-content" ref={textRef}>
        {text.split(/(\s+)/).map((part, index) =>
          index % 2 === 0 ? <span key={index}>{part}</span> : part,
        )}
      </span>
    </span>
  );
}
