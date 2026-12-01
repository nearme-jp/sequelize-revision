import debug from "debug";
import deepDiff from "deep-diff";

const console = debug("sequelize-revision");

/**
 * Drop-in replacement for `lodash.pick@4.4.0` (which has an unfixed advisory, GHSA-p6mc-m468-83gw).
 * Keys are used as plain property names (no deep paths), arrays/arguments/spreadable values in
 * `props` are flattened one level, and inherited keys are picked too, as in lodash.
 */
export function pick(object: any, ...props: any[]): { [key: string]: any } {
  if (object == null) return {};
  const source = Object(object);
  const result: { [key: string]: any } = {};
  for (const prop of props) {
    const list = isFlattenable(prop) ? Array.from(prop as ArrayLike<unknown>) : [prop];
    for (const item of list) {
      const key = toKey(item);
      if (key in source) result[key as string] = source[key];
    }
  }
  return result;
}

function isFlattenable(value: any): boolean {
  if (Array.isArray(value) || (value && value[Symbol.isConcatSpreadable])) return true;
  // `arguments` object: an array-like carrying an own `callee`.
  return (
    !!value &&
    typeof value === "object" &&
    Object.prototype.toString.call(value) === "[object Arguments]" &&
    Number.isSafeInteger(value.length) &&
    value.length >= 0
  );
}

function toKey(value: any): string | symbol {
  if (typeof value === "string" || typeof value === "symbol") return value;
  if (typeof value === "object" && value !== null && Object.prototype.toString.call(value) === "[object Symbol]") {
    return value as symbol;
  }
  return Object.is(value, -0) ? "-0" : `${value}`;
}

export function capitalizeFirstLetter(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function calcDelta(
  current: { [key: string]: any },
  next: { [key: string]: any },
  exclude: string[],
  strict: boolean,
): { [key: string]: any }[] | null {
  const di = deepDiff.diff(current, next);

  let diffs = [];
  if (di) {
    diffs = di
      .map((i) => JSON.parse(JSON.stringify(i).replace('"__data",', "")))
      .filter((i) => {
        if (!strict && i.kind === "E") {
          if (i.lhs != i.rhs) return i;
        } else return i;
        return false;
      })
      .filter((i) => exclude.every((x) => i.path.indexOf(x) === -1));
  }

  if (diffs.length > 0) {
    return diffs;
  }
  return null;
}

export function diffToString(val: unknown): string {
  if (typeof val === "undefined" || val === null) {
    return "";
  }
  if (typeof val === "boolean") {
    return val ? "1" : "0";
  }
  if (typeof val === "string") {
    return val;
  }
  if (!Number.isNaN(Number(val))) {
    return String(val);
  }
  if (typeof val === "object" || Array.isArray(val)) {
    return JSON.stringify(val);
  }
  return "";
}

export function debugConsole(formatter: unknown, ...args: unknown[]): void {
  console(formatter, ...args);
}
