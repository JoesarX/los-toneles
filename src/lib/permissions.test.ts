import { describe, expect, it } from "vitest";

import {
  ALL_PERMISSIONS,
  effectivePermissions,
  firstAllowedPath,
  hasAdminAccess,
  hasPermission,
  normalizePermissions,
  presetForPermissions,
} from "./permissions";

describe("normalizePermissions", () => {
  it("filters unknown keys, dedupes, and keeps canonical order", () => {
    expect(
      normalizePermissions(["users", "orders", "orders", "hack", 42, null])
    ).toEqual(["orders", "users"]);
  });

  it("handles empty input", () => {
    expect(normalizePermissions(undefined)).toEqual([]);
    expect(normalizePermissions([])).toEqual([]);
  });
});

describe("effectivePermissions", () => {
  it("admin role always has everything", () => {
    expect(effectivePermissions({ role: "admin", permissions: [] })).toEqual(
      ALL_PERMISSIONS
    );
  });

  it("legacy isAdmin rows (not yet migrated) keep full access", () => {
    expect(
      effectivePermissions({ role: "customer", permissions: [], isAdmin: true })
    ).toEqual(ALL_PERMISSIONS);
  });

  it("stored permissions win for custom/manager", () => {
    expect(
      effectivePermissions({ role: "manager", permissions: ["register"] })
    ).toEqual(["register"]);
  });

  it("falls back to the preset when a cashier/manager row has no list", () => {
    expect(
      effectivePermissions({ role: "cashier", permissions: [] })
    ).toEqual(["register"]);
    expect(
      effectivePermissions({ role: "manager", permissions: [] })
    ).toContain("products");
  });

  it("plain customers have nothing", () => {
    expect(
      effectivePermissions({ role: "customer", permissions: [], isAdmin: false })
    ).toEqual([]);
    expect(effectivePermissions(null)).toEqual([]);
    expect(effectivePermissions(undefined)).toEqual([]);
  });
});

describe("hasPermission / hasAdminAccess / firstAllowedPath", () => {
  const cashier = { role: "cashier", permissions: ["register"] };

  it("checks single permissions", () => {
    expect(hasPermission(cashier, "register")).toBe(true);
    expect(hasPermission(cashier, "users")).toBe(false);
  });

  it("blocked users have no admin access even with permissions", () => {
    expect(hasAdminAccess({ ...cashier, isBlocked: true })).toBe(false);
    expect(hasAdminAccess(cashier)).toBe(true);
    expect(hasAdminAccess({ role: "customer", permissions: [] })).toBe(false);
  });

  it("redirects to the first allowed section", () => {
    expect(firstAllowedPath(cashier)).toBe("/admin/register");
    expect(firstAllowedPath({ role: "admin", permissions: [] })).toBe(
      "/admin/orders"
    );
    expect(firstAllowedPath({ role: "customer", permissions: [] })).toBe("/");
  });
});

describe("presetForPermissions", () => {
  it("recognizes the friendly presets", () => {
    expect(presetForPermissions([])).toBe("customer");
    expect(presetForPermissions(["register"])).toBe("cashier");
    expect(presetForPermissions([...ALL_PERMISSIONS])).toBe("admin");
  });

  it("falls back to custom for mixed sets", () => {
    expect(presetForPermissions(["orders", "register"])).toBe("custom");
  });
});
