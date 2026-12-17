/* The SMTP mailer and the wording of the verification email. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import nodemailer from "nodemailer";
import { verificationCodeEmail } from "../src/services/emails.js";
import { createSmtpMailer } from "../src/services/mailer.js";

const from = { name: "Silicon Mango", address: "no-reply@siliconmango.com" };

describe("createSmtpMailer", () => {
  it("verify() checks the connection and passes failures on", async () => {
    let ok = true;
    const transport = {
      verify: async () => {
        if (!ok) throw new Error("Invalid login");
      },
    };
    const mailer = createSmtpMailer({ from: { name: "x", address: "a@b.co" } }, transport);
    await mailer.verify();
    ok = false;
    await assert.rejects(mailer.verify(), /Invalid login/);
  });

  // streamTransport builds the real MIME message and returns it instead of sending it
  const rawMessage = async (message) => {
    const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
    let result;
    const original = transport.sendMail.bind(transport);
    transport.sendMail = async (m) => (result = await original(m));
    await createSmtpMailer({ from }, transport).send(message);
    return result.message.toString("utf8");
  };

  it("sends from the configured sender, in plain text and HTML", async () => {
    const raw = await rawMessage({
      to: "visitor@example.org",
      subject: "Your code",
      text: "plain text body",
      html: "<b>html body</b>",
    });
    assert.match(raw, /^From: Silicon Mango <no-reply@siliconmango\.com>$/m);
    assert.match(raw, /^To: visitor@example\.org$/m);
    assert.match(raw, /^Subject: Your code$/m);
    assert.match(raw, /Content-Type: multipart\/alternative/);
    assert.match(raw, /plain text body/);
    assert.match(raw, /<b>html body<\/b>/);
  });

  it("keeps a non-ASCII subject readable", async () => {
    const raw = await rawMessage({ to: "v@example.org", subject: "Call — Acme", text: "x" });
    assert.match(raw, /^Subject: =\?UTF-8\?/m);
  });

  it("lets text in the subject add no headers", async () => {
    const raw = await rawMessage({
      to: "v@example.org",
      subject: "Code\r\nBcc: spy@example.org",
      text: "x",
    });
    assert.equal(/^Bcc:/im.test(raw), false);
  });
});

describe("verificationCodeEmail", () => {
  it("puts the code in the subject and both bodies", () => {
    const mail = verificationCodeEmail({ code: "042917", minutes: 10 });
    assert.equal(mail.subject, "Your Silicon Mango verification code: 042917");
    assert.match(mail.text, /042917/);
    assert.match(mail.html, /042917/);
    assert.match(mail.text, /10 minutes/);
  });
});
