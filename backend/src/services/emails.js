/*
 * The wording of the email the booking sends: the verification code. Returns { subject, text, html }.
 */
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const wrap = (inner) =>
  `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.5;color:#10201b">${inner}</div>`;

/** The code a visitor types to prove they own their email address. */
export function verificationCodeEmail({ code, minutes }) {
  return {
    subject: `Your Silicon Mango verification code: ${code}`,
    text: [
      `Your verification code is ${code}`,
      "",
      `Enter it on the website to confirm your email and finish booking your discovery call. It expires in ${minutes} minutes.`,
      "",
      "If you didn't ask for this, you can ignore this email: nothing will be booked.",
      "",
      "Silicon Mango",
    ].join("\n"),
    html: wrap(
      `<p>Your verification code is</p>
       <p style="font-size:32px;font-weight:600;letter-spacing:6px;margin:8px 0 16px">${escapeHtml(code)}</p>
       <p>Enter it on the website to confirm your email and finish booking your discovery call. It expires in ${minutes} minutes.</p>
       <p style="color:#55665f">If you didn't ask for this, you can ignore this email: nothing will be booked.</p>
       <p>Silicon Mango</p>`,
    ),
  };
}
