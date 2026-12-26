import { z } from "zod";
import { isWebUrl } from "@/lib/url";

export const id = z.guid();
export const requiredText = (max: number) => z.string().trim().min(1).max(max);
export const optionalText = (max: number) => requiredText(max).nullish().transform((value) => value ?? null);

const hasTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
export const hours = z.number().positive().max(168).refine(hasTwoDecimals, "Use at most 2 decimal places");

export function distinct<T extends z.ZodType>(item: T, { min = 0, max }: { min?: number; max: number }) {
  return z
    .array(item)
    .min(min)
    .max(max)
    .refine((values) => new Set(values).size === values.length, "Values must be unique");
}

/** Links are rendered as anchors, so only http(s) is accepted: never `javascript:` or `data:`. */
export const httpUrl = (max: number) => z.string().trim().max(max).refine(isWebUrl, "Must be an http(s) URL without credentials");
