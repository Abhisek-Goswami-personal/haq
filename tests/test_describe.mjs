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
// Anyone can look for anyone: a sentence only about a relative fills that person's details.
for (const [t, sex] of [["my mother is 70", "woman"], ["my wife is 60 years", "woman"], ["my husband, 62 years, farmer", "man"], ["our father is 70", "man"]]) assert.equal(readPerson(t).sex, sex, t);
// Once the writer speaks about themselves, a relative says nothing about the writer.
for (const t of ["I am a farmer, my mother is 70", "I am 40 and my wife is 35 years"]) assert.equal(readPerson(t).sex, undefined, t);
assert.equal(readPerson("I am a mother of two").sex, "woman"); assert.equal(readPerson("I am a father").sex, "man");
assert.deepEqual(readPerson(""), {});
assert.equal(readPerson("retired, 72 years old").work, "retired");

let b = readBusiness("Fintech app in India with EU users");
assert.ok(b.industry.includes("finance") && b.industry.includes("tech"));
assert.deepEqual(b.home, ["in"]); assert.deepEqual(b.clients, ["eu"]);
b = readBusiness("Hospital chain based in India, patients from the UK and US");
assert.deepEqual(b.industry, ["healthcare"]); assert.deepEqual(b.home, ["in"]); assert.deepEqual(b.clients.sort(), ["uk", "us"]);
b = readBusiness("an online store that sells to customers in Germany");
assert.ok(b.industry.includes("ecommerce")); assert.deepEqual(b.home, []); assert.deepEqual(b.clients, ["eu"]);
assert.deepEqual(readBusiness("tell us about it").home, [], "the word 'us' is not the United States");
// Review fixes, 9 Dec
assert.equal(readPerson("I do not have a bank account").bank, false);
assert.equal(readPerson("I don't have a bank account").bank, false);
assert.equal(readPerson("I am not pregnant").mother, undefined);
assert.equal(readPerson("farmer for 20 years").age, undefined, "a duration is not an age");
assert.equal(readPerson("I am 45 years old").age, 45);
assert.equal(readPerson("45 साल का किसान").age, 45);
assert.equal(readPerson("20 साल से खेती").age, undefined);
assert.equal(readPerson("my salary is 9000").age, undefined, "'sal' inside 'salary' is not an age");
assert.equal(readPerson("worked 5 years 5000 saved").income, undefined, "'rs' inside 'years' is not rupees");
assert.equal(readPerson("I earn Rs 9000").income, 9000);
assert.notEqual(readPerson("domestic violence at home").work, "unorganised");
assert.notEqual(readPerson("I shop online").work, "self_employed");
assert.notEqual(readPerson("my daughter goes to school").work, "student");
assert.equal(readPerson("नौकरी नहीं है").work, "none");
assert.ok(!readBusiness("an oil painting studio").industry.includes("energy"));
assert.ok(!readBusiness("sells 500 ml bottles").industry.includes("ai"));
b = readBusiness("We sell cars to people in the US and the EU");
assert.deepEqual(b.home, []); assert.deepEqual(b.clients.sort(), ["eu", "us"]);
// The same business in every language (UX review, 9 Dec)
for (const t of ["Fintech app in India with EU users", "Fintech-App in Indien mit EU-Nutzern", "App fintech en India con usuarios de la UE", "Application fintech en Inde avec des utilisateurs de l’UE", "भारत में फिनटेक ऐप, यूरोप के ग्राहक", "ভারতে ফিনটেক অ্যাপ, ইউরোপের গ্রাহক"]) {
  const r = readBusiness(t);
  assert.deepEqual([r.home, r.clients], [["in"], ["eu"]], t); assert.ok(r.industry.includes("finance"), t);
}
assert.deepEqual(readBusiness("Fintech app in India with EU and UK users").clients, ["eu", "uk"]);
// Second pass (9 Dec, merged main)
assert.equal(readPerson("I am 25 and have 3 years of experience").age, 25);
assert.equal(readPerson("worked 5 years ago").age, undefined);
assert.equal(readPerson("I am over 60 years old").age, 60);
assert.equal(readPerson("mujer de 30 años").age, 30);
assert.equal(readPerson("femme, 40 ans").age, 40);
assert.deepEqual(readBusiness("Software vendor in Germany").home, ["eu"]);
assert.deepEqual(readBusiness("Cloud server hosting in the UK").home, ["uk"]);
b = readBusiness("SaaS based in the US serving customers in the EU");
assert.deepEqual([b.home, b.clients], [["us"], ["eu"]]);
b = readBusiness("Entreprise de santé en France avec des clients aux États-Unis");
assert.ok(b.industry.includes("healthcare")); assert.deepEqual([b.home, b.clients], [["eu"], ["us"]]);
// Team check 15 Dec: your own age survives a relative earlier in the sentence, and a relative's pregnancy is not yours.
assert.deepEqual(readPerson("my wife is pregnant, I am 30"), { age: 30 });
assert.deepEqual(readPerson("I'm 30, my wife is pregnant"), { age: 30 });
assert.equal(readPerson("I am a widow, 62").age, 62);
assert.equal(readPerson("I am a teacher, 10 years experience").age, undefined);
assert.equal(readPerson("my mother is 70").age, 70);
assert.deepEqual(readPerson("my wife is pregnant"), { sex: "woman", mother: true });
assert.deepEqual(readPerson("I am a farmer, my mother is 70"), { work: "farmer" });
// The same in German and Bengali, "she is 19", and age and widow words in Indian scripts (16 Dec team check).
for (const [t, want] of [["Meine Mutter ist 70 und Witwe", { age: 70, sex: "woman" }], ["mein Vater ist 72", { age: 72, sex: "man" }], ["আমার বাবার বয়স ৬৮", { age: 68, sex: "man" }], ["আমার মাসি 60", { age: 60, sex: "woman" }], ["আমার মামা 55", { age: 55, sex: "man" }],
  ["for my daughter, she is 19", { age: 19, sex: "woman" }], ["उम्र 65", { age: 65 }], ["বয়স ৬৫", { age: 65 }], ["বিধবা, বয়স ৬২", { age: 62, sex: "woman" }],
  ["I am a farmer, she is 19", { work: "farmer" }], ["she is 2 km away", {}], ["she is 5 years of experience", {}]]) assert.deepEqual(readPerson(t), want, t);
assert.equal(readPerson("I am 40 and my wife is 35 years").age, 40);
assert.equal(readPerson("I am pregnant and 24 years old").mother, true);
console.log("describe: all checks passed");
