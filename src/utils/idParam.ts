import { z } from "zod";

const POSTGRES_INTEGER_MAX = 2147483647;

function isValidId(value: string): boolean {
  if (!/^\d+$/.test(value)) {
    return false;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) && id >= 1 && id <= POSTGRES_INTEGER_MAX;
}

export const idParamSchema = z.object({
  id: z.string().refine(isValidId, "Invalid id"),
});
