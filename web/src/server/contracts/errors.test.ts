import { describe, expect, it } from "vitest";

import {
  ConstraintError,
  GrocyError,
  HttpError,
  isHttpError,
  NotFoundError,
  NotImplementedError,
  PermissionMissingError,
  ValidationError,
} from "./errors";

describe("GrocyError hierarchy", () => {
  it("keeps legacy messages verbatim and sets the class name", () => {
    const error = new ConstraintError("Recursive nested recipe detected");
    expect(error).toBeInstanceOf(GrocyError);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("Recursive nested recipe detected");
    expect(error.name).toBe("ConstraintError");
    expect(isHttpError(error)).toBe(false);
  });

  it("domain errors carry no HTTP status", () => {
    expect(isHttpError(new NotFoundError("Product does not exist"))).toBe(false);
    expect(isHttpError(new ValidationError("Invalid"))).toBe(false);
  });

  it("HttpError carries its status", () => {
    const error = new HttpError(400, "Bad Content-Type");
    expect(isHttpError(error)).toBe(true);
    expect(error.status).toBe(400);
  });

  it("PermissionMissingError mirrors PermissionMissingException", () => {
    const error = new PermissionMissingError("STOCK_CONSUME");
    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(403);
    expect(error.message).toBe("Permission missing: STOCK_CONSUME");
    expect(error.permission).toBe("STOCK_CONSUME");
  });

  it("NotImplementedError carries the stub marker and status 501", () => {
    expect(new NotImplementedError("P9-93").message).toBe("Not implemented (WP P9-93)");
    const detailed = new NotImplementedError("P9-93", "read model stock_current");
    expect(detailed.message).toBe("Not implemented (WP P9-93): read model stock_current");
    expect(detailed.status).toBe(501);
    expect(detailed.wp).toBe("P9-93");
  });
});
