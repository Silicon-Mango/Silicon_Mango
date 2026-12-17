/* Reading, clearing and focusing the verification code's boxes (see CodeInput.jsx) from the form. */
export const CODE_LENGTH = 6;
export const BOX = "dcd-code-box";

/** The form's code boxes, from its hidden #slotCode input. */
const boxesOf = (form) => [...form.querySelectorAll(`.${BOX}`)];

/** Clears the code. */
export function clearCode(form) {
  boxesOf(form).forEach((box) => {
    box.value = "";
  });
  form.elements.slotCode.value = "";
}

/** Focuses the first empty box, or the last one when all are filled. */
export function focusCode(form) {
  const all = boxesOf(form);
  (all.find((box) => !box.value) ?? all.at(-1))?.focus();
}
