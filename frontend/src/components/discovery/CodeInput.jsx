/* The 6-digit verification code as six boxes, one digit each. Uncontrolled: the digits live in the
   boxes, and a hidden input #slotCode mirrors them so the form code reads one value
   (form.elements.slotCode.value). Typing moves on, Backspace steps back, arrows move, and a pasted
   or autofilled code spreads across the boxes. */
import { useRef } from "react";

import { BOX, CODE_LENGTH } from "./codeBoxes";

const digitsOf = (text) => text.replace(/\D/g, "");

export default function CodeInput({ invalid, labelledBy }) {
  const root = useRef(null);
  const mirror = useRef(null);

  const boxes = () => [...root.current.querySelectorAll(`.${BOX}`)];

  // Write digits into the boxes from `from`, then keep the hidden mirror in step.
  const fill = (digits, from) => {
    const all = boxes();
    [...digits].slice(0, CODE_LENGTH - from).forEach((digit, i) => {
      all[from + i].value = digit;
    });
    mirror.current.value = all.map((box) => box.value).join("");
    all[Math.min(from + digits.length, CODE_LENGTH - 1)].focus();
  };

  const onInput = (e, index) => {
    const digits = digitsOf(e.target.value);
    e.target.value = "";
    if (digits) fill(digits, index);
    else
      mirror.current.value = boxes()
        .map((box) => box.value)
        .join("");
  };

  const onKeyDown = (e, index) => {
    const all = boxes();
    if (e.key === "Backspace" && !e.target.value && index > 0) {
      e.preventDefault();
      all[index - 1].value = "";
      mirror.current.value = all.map((box) => box.value).join("");
      all[index - 1].focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      all[index - 1].focus();
    } else if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      e.preventDefault();
      all[index + 1].focus();
    }
  };

  const onPaste = (e, index) => {
    const digits = digitsOf(e.clipboardData.getData("text"));
    if (!digits) return;
    e.preventDefault();
    fill(digits, digits.length >= CODE_LENGTH ? 0 : index);
  };

  return (
    <div className="dcd-code-boxes" role="group" aria-labelledby={labelledBy} ref={root}>
      <input type="hidden" id="slotCode" ref={mirror} />
      {Array.from({ length: CODE_LENGTH }, (_, i) => (
        <input
          key={i}
          type="text"
          className={BOX}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1} of ${CODE_LENGTH}`}
          aria-invalid={invalid}
          onInput={(e) => onInput(e, i)}
          onKeyDown={(e) => onKeyDown(e, i)}
          onPaste={(e) => onPaste(e, i)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
