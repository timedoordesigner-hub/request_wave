/** Run with: npx tsx lib/pic-search.check.ts */
import assert from "node:assert/strict";
import { searchPics } from "./pic-search";

const pics = ["Mr. Woyo", "Ms. Wita", "Kak. Dio", "Mr. Windy", "Ms. Laxmi", "Ms. Andi Wibowo", "Mr Dwarsa", "Reyh"].map((name) => ({ id: name, name }));
const names = (q: string, picked: string[] = []) => searchPics(pics, q, new Set(picked)).map((p) => p.name);

assert.deepEqual(names("w"), ["Mr. Windy", "Mr. Woyo", "Ms. Wita", "Ms. Andi Wibowo", "Mr Dwarsa"], "given-name starts first, then word starts, then contains");
assert.deepEqual(names("W"), names("w"), "case does not matter");
assert.deepEqual(names("mr. woy"), ["Mr. Woyo"], "title typed with dot");
assert.deepEqual(names("mr woy"), ["Mr. Woyo"], "title typed without dot");
assert.deepEqual(names("dio"), ["Kak. Dio"]);
assert.deepEqual(names("w", ["Mr. Woyo"]).includes("Mr. Woyo"), false, "picked PICs are hidden");
assert.deepEqual(names("zzz"), []);
assert.equal(names("").length, pics.length, "empty query lists everyone");
console.log("pic-search: OK");
