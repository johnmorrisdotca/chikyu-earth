import assert from "node:assert/strict";
import { test } from "vitest";
import { upgradeProperties } from "../src/upgrade.ts";

test("a value set before the tag was registered goes to the setter; anything else is left", () => {
  class Base {
    given: number[] = [];
  }
  class Element extends Base {
    set speed(value: number) {
      this.given.push(value);
    }
    get speed(): number {
      return this.given.at(-1) ?? 1;
    }
    get stats(): number {
      return 0;
    }
  }
  const element = new Element();
  Object.defineProperty(element, "speed", { value: 100, writable: true, enumerable: true, configurable: true });
  Object.defineProperty(element, "stats", { value: 5, writable: true, enumerable: true, configurable: true });
  Object.assign(element, { page: "kept" });
  upgradeProperties(element as unknown as HTMLElement);
  assert.deepEqual(element.given, [100]);
  assert.equal(element.speed, 100);
  assert.equal(Object.hasOwn(element, "speed"), false);
  assert.equal((element as unknown as { page: string }).page, "kept");
});
