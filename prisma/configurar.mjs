import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
if (!existsSync(".env")) {
  const template = readFileSync(".env.example", "utf8");
  writeFileSync(
    ".env",
    template.replace(
      'BETTER_AUTH_SECRET=""',
      'BETTER_AUTH_SECRET="' + randomBytes(32).toString("hex") + '"',
    ),
    { flag: "wx", mode: 0o600 },
  );
  console.log("Arquivo .env criado com uma nova chave local.");
} else console.log("Arquivo .env existente preservado.");
