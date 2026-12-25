import Ajv2020 from "ajv/dist/2020";
import type { ErrorObject } from "ajv";
import checkSchema from "../../checks/check.schema.json";
import runSchema from "../../checks/run.schema.json";
import type { Check, Run } from "./evaluate";

const validator = new Ajv2020();
const checkShape = validator.compile<Check>(checkSchema);
const runShape = validator.compile<Run>(runSchema);
const maxBytes = 512 * 1024;

function describeError(error: ErrorObject | undefined): string {
  if (!error) return "The file does not match the expected format.";
  if (error.keyword === "required") return `Missing ${error.params.missingProperty}.`;
  if (error.keyword === "additionalProperties") {
    return `Unexpected field ${error.params.additionalProperty}.`;
  }
  if (error.instancePath === "/schemaVersion") return "Only schema version 1 is supported.";
  const field = error.instancePath.slice(1).replaceAll("/", ".");
  return `${field || "The file"} ${error.message || "is invalid"}.`;
}

export function checkData(value: unknown): Check {
  if (!checkShape(value)) throw new Error(describeError(checkShape.errors?.[0]));
  const { requiredEvents, passEvent, failEvent } = value;
  if (passEvent === failEvent) throw new Error("Use different pass and fail events.");
  if (requiredEvents.includes(passEvent) || requiredEvents.includes(failEvent)) {
    throw new Error("Keep pass and fail events out of the required sequence.");
  }
  return value;
}

export function runData(value: unknown): Run {
  if (!runShape(value)) throw new Error(describeError(runShape.errors?.[0]));
  return value;
}

export async function readJson(file: File): Promise<unknown> {
  if (file.size > maxBytes) throw new Error("Choose a JSON file smaller than 512 KiB.");
  const text = await file.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
}
