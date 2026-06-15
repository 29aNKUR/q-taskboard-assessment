import { describe, it, expect } from "vitest";
import { canEditTasks, canEditProject } from "@/lib/auth";

describe("task authorization (canEditTasks)", () => {
  it("allows admins to edit tasks", () =>
    expect(canEditTasks("admin")).toBe(true));
  it("allows members to edit tasks", () =>
    expect(canEditTasks("member")).toBe(true));
  it("blocks viewers from editing tasks", () =>
    expect(canEditTasks("viewer")).toBe(false));
  it("blocks non-members from editing tasks", () => {
    expect(canEditTasks(null)).toBe(false);
    expect(canEditTasks(undefined)).toBe(false);
  });
});

describe("project authorization (canEditProject)", () => {
  it("only admins can edit project settings", () => {
    expect(canEditProject("admin")).toBe(true);
    expect(canEditProject("member")).toBe(false);
    expect(canEditProject("viewer")).toBe(false);
  });
});
