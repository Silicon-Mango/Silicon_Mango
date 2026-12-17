/*
 * Sending email over SMTP (nodemailer), for the one-time code that proves a visitor owns the email
 * address they booked a discovery call with.
 *
 * A mailer is { send({ to, subject, text, html? }) }. Failures throw; callers decide what to do.
 * Visitor-supplied text can't add headers: nodemailer rejects line breaks in them.
 */
import nodemailer from "nodemailer";

/**
 * @param {object} options
 *   host, port, secure   the SMTP server. secure: true = TLS from the start (usually port 465);
 *                        false = plain connection upgraded with STARTTLS (usually port 587)
 *   user, password       login, or both empty for a server that needs none (e.g. an internal relay)
 *   from                 { name, address } shown as the sender
 * @param {object} [transport] ready-made nodemailer transport (tests)
 */
export function createSmtpMailer({ host, port, secure, user, password, from }, transport) {
  const transporter =
    transport ??
    nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user ? { user, pass: password } : undefined,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  return {
    async send({ to, subject, text, html }) {
      await transporter.sendMail({ from, to, subject, text, html });
    },
    // Connects and logs in without sending anything: tells a deploy at once whether the SMTP
    // settings work. Throws when they don't.
    async verify() {
      await transporter.verify();
    },
  };
}

/**
 * Development stand-in when no SMTP server is configured: nothing is sent; the message is written
 * to the log so the verification code can be read there.
 */
export function createFakeMailer(log) {
  return {
    async send({ to, subject, text }) {
      log.warn({ to, subject, text }, "SMTP not configured: email not sent (shown here instead)");
    },
  };
}
