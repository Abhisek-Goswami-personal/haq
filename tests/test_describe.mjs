// "Describe it in your own words": the sentence readers for Schemes and the compliance map.
import assert from "node:assert/strict";
import { readPerson, readBusiness } from "../app/describe.js";

let p = readPerson("I'm a 45-year-old farmer and I have a bank account");
assert.deepEqual(p, { age: 45, work: "farmer", bank: true });
p = readPerson("I am a woman, 27 years, pregnant, homemaker, no bank account");
assert.equal(p.sex, "woman"); assert.equal(p.age, 27); assert.equal(p.mother, true); assert.equal(p.work, "home"); assert.equal(p.bank, false);
p = readPerson("मैं ५२ साल की महिला हूँ, घरों में काम करती हूँ, मजदूर");
assert.equal(p.age, 52); assert.equal(p.sex, "woman"); assert.equal(p.work, "unorganised");
assert.equal(readPerson("delivery driver earning Rs 18,000 a month").income, 18000);
assert.equal(readPerson("I am a man").sex, "man");
assert.equal(readPerson("woman").sex, "woman", "'woman' must not read as 'man'");
assert.equal(readPerson("transgender student, 19 years").sex, "transgender");
assert.deepEqual(readPerson(""), {});
assert.equal(readPerson("retired, 72 years old").work, "retired");

let b = readBusiness("Fintech app in India with EU users");
assert.ok(b.industry.includes("finance") && b.industry.includes("tech"));
assert.deepEqual(b.home, ["in"]); assert.deepEqual(b.clients, ["eu"]);
b = readBusiness("Hospital chain based in India, patients from the UK and US");
assert.deepEqual(b.industry, ["healthcare"]); assert.deepEqual(b.home, ["in"]); assert.deepEqual(b.clients.sort(), ["uk", "us"]);
b = readBusiness("an online store that sells to customers in Germany");
assert.ok(b.industry.includes("ecommerce")); assert.deepEqual(b.home, ["eu"]);
assert.deepEqual(readBusiness("tell us about it").home, [], "the word 'us' is not the United States");
console.log("describe: all checks passed");
