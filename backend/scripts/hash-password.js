/*
 * Makes the ADMIN_PASSWORD_HASH value for the admin panel.
 *
 *   npm run admin:hash-password
 *
 * Asks for the password twice (typing is hidden), then prints the line to put in backend/.env (or the
 * production settings next to docker-compose.yml). The password itself is never stored anywhere.
 * Non-interactive use: echo "password" | npm run --silent admin:hash-password
 */
import { createInterface } from "node:readline";
import { hashPassword } from "../src/services/adminAuth.js";

const MIN_LENGTH = 12;

/** Reads one line; with a terminal, the typed characters are not shown. */
function ask(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (process.stdin.isTTY) {
      // Print the question, then swallow the echo of every key that follows.
      rl._writeToOutput = (text) => {
        if (text.includes(question)) process.stdout.write(question);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (process.stdin.isTTY) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function readPiped() {
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  return data.split(/\r?\n/)[0];
}

let password;
if (process.stdin.isTTY) {
  password = await ask("Admin password: ");
  const again = await ask("Repeat it: ");
  if (password !== again) {
    console.error("The two passwords differ. Nothing was changed.");
    process.exit(1);
  }
} else {
  password = await readPiped();
}

if (password.length < MIN_LENGTH) {
  console.error(`Use at least ${MIN_LENGTH} characters.`);
  process.exit(1);
}

console.log(`\nADMIN_PASSWORD_HASH=${await hashPassword(password)}`);
