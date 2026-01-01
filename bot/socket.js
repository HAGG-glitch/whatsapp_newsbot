import makeWASocket from "@whiskeysockets/baileys";
import P from "pino";

export function createSocket(authState) {
  return makeWASocket({
    auth: authState,
    logger: P({ level: "silent" }),
  });
}
