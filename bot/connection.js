import qrcode from "qrcode-terminal";
import { DisconnectReason } from "@whiskeysockets/baileys";

export function setupConnectionHandlers(sock, restartFn) {
  sock.ev.on("connection.update", (update) => {
    const { connection, qr, lastDisconnect } = update;

    if (qr) {
      console.log("📱 Scan this QR with WhatsApp:");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log("✅ WhatsApp connected successfully!");
    }

    if (connection === "close") {
      const reason =
        lastDisconnect?.error?.output?.statusCode;

      const shouldReconnect =
        reason !== DisconnectReason.loggedOut;

      console.log("❌ Connection closed.");
      console.log("🔁 Reconnecting:", shouldReconnect);

      if (shouldReconnect) {
        restartFn();
      } else {
        console.log("🚪 Logged out. Please restart & rescan QR.");
      }
    }
  });
}
