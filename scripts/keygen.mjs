// Create a signing key pair for Haq's manifest. Run once, on your own computer:
//
//   node scripts/keygen.mjs
//
// It prints a PRIVATE key (store it only as a Cloudflare build secret named
// HAQ_SIGNING_KEY; never commit or share it) and a PUBLIC key (commit it in
// app/public-key.txt so apps can verify the manifest).
import { generateKeyPairSync } from "node:crypto";

const { privateKey, publicKey } = generateKeyPairSync("ed25519");
console.log("PRIVATE KEY: store as the secret HAQ_SIGNING_KEY. Do not share or commit.\n");
console.log(privateKey.export({ type: "pkcs8", format: "pem" }));
console.log("PUBLIC KEY: save as app/public-key.txt and commit it.\n");
console.log(publicKey.export({ type: "spki", format: "pem" }));
