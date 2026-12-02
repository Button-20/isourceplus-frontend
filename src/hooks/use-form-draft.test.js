import { describe, it, expect } from "vitest";

import { serializeDraft } from "./use-form-draft";

describe("serializeDraft", () => {
  it("drops File and Blob values", () => {
    const file = new File(["hello"], "hello.txt", { type: "text/plain" });
    const blob = new Blob(["world"], { type: "text/plain" });

    expect(serializeDraft(file)).toBeUndefined();
    expect(serializeDraft(blob)).toBeUndefined();
  });

  it("drops File/Blob keys inside nested objects but keeps everything else", () => {
    const out = serializeDraft({
      name: "Invoice",
      attachment: new File(["a"], "a.pdf", { type: "application/pdf" }),
      nested: { title: "x", image: new Blob(["b"], { type: "image/png" }) },
      amount: 12.5,
      ok: true,
      nothing: null,
    });

    expect(out).toEqual({
      name: "Invoice",
      nested: { title: "x" },
      amount: 12.5,
      ok: true,
      nothing: null,
    });
  });

  it("filters File/Blob entries out of arrays and keeps nested objects/arrays", () => {
    const out = serializeDraft({
      items: [
        { name: "Item 1", quantity: 2, attachment: new File(["a"], "a.txt") },
        { name: "Item 2", quantity: 3, attachment: null },
        "plain",
        7,
        [1, { deep: "yes" }],
      ],
      tags: ["a", "b"],
    });

    expect(out).toEqual({
      items: [
        { name: "Item 1", quantity: 2 },
        { name: "Item 2", quantity: 3, attachment: null },
        "plain",
        7,
        [1, { deep: "yes" }],
      ],
      tags: ["a", "b"],
    });
  });

  it("returns primitives unchanged", () => {
    expect(serializeDraft("text")).toBe("text");
    expect(serializeDraft(42)).toBe(42);
    expect(serializeDraft(false)).toBe(false);
    expect(serializeDraft(null)).toBeNull();
  });

  it("does not mutate the input", () => {
    const input = {
      items: [{ name: "x", attachment: new File(["a"], "a.txt") }],
    };
    const out = serializeDraft(input);

    expect(input.items[0].attachment).toBeInstanceOf(File);
    expect(out.items[0].attachment).toBeUndefined();
  });
});
