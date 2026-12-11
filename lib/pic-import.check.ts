/** Run with: npx tsx lib/pic-import.check.ts */
import assert from "node:assert/strict";
import { picKey, splitPicNames } from "./pic-import";

assert.equal(picKey("Mr. Woyo"), picKey("mr woyo"));
assert.equal(picKey("MR.WOYO"), picKey("Mr. Woyo"));
assert.deepEqual(splitPicNames("Kak. Dio; Ms. Nia, kak.  dio"), ["Kak. Dio", "Ms. Nia"], "split on ; or ,, duplicates merged");
assert.deepEqual(splitPicNames("-"), [], "'-' means none");
assert.deepEqual(splitPicNames(" "), []);
console.log("pic-import: OK");
