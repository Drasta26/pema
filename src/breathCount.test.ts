import { test } from "node:test";
import assert from "node:assert/strict";
import { countsBreaths } from "./breathCount";
import { LINES } from "./library";

test("the circle counts only for paced breathing", () => {
  for (const id of ["b01", "b02", "e01", "e02", "e03", "x01", "x02", "x04", "x05", "k01"]) assert.ok(countsBreaths(LINES[id].t), id);
  for (const id of ["b03", "b04", "b05", "b06", "b07", "o05", "o06", "n01", "w03", "q01"]) assert.ok(!countsBreaths(LINES[id].t), id);
  assert.ok(!countsBreaths(`${LINES.b02.t} ${LINES.b03.t}`));
});
