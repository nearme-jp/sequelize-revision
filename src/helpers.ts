import debug from "debug";
import deepDiff from "deep-diff";

const console = debug("sequelize-revision");

/**
 * Port of `lodash.pick@4.4.0` (which has an unfixed advisory, GHSA-p6mc-m468-83gw), kept
 * line-for-line so edge cases match: keys are plain property names (no deep paths), arrays,
 * `arguments`-like and spreadable values in `props` are flattened one level by `length` and
 * index, and inherited keys are picked too.
 */
export function pick(object: any, ...props: any[]): { [key: string]: any } {
  if (object == null) return {};
  const keys = baseFlatten(props).map(toKey);
  const source = Object(object);
  const result: { [key: string]: any } = {};
  for (const key of keys) {
    const value = source[key];
    if (key in source) result[key as string] = value;
  }
  return result;
}

function baseFlatten(array: any[]): any[] {
  const result: any[] = [];
  for (let index = 0; index < array.length; index++) {
    const value = array[index];
    if (isFlattenable(value)) {
      arrayPush(result, value);
    } else {
      result[result.length] = value;
    }
  }
  return result;
}

function arrayPush(array: any[], values: any): any[] {
  const length = values.length;
  const offset = array.length;
  for (let index = 0; index < length; index++) {
    array[offset + index] = values[index];
  }
  return array;
}

function isFlattenable(value: any): boolean {
  return Array.isArray(value) || isArguments(value) || !!(value && value[Symbol.isConcatSpreadable]);
}

function isArguments(value: any): boolean {
  return (
    isArrayLikeObject(value) &&
    Object.prototype.hasOwnProperty.call(value, "callee") &&
    (!Object.prototype.propertyIsEnumerable.call(value, "callee") ||
      Object.prototype.toString.call(value) === "[object Arguments]")
  );
}

function isArrayLikeObject(value: any): boolean {
  return isObjectLike(value) && value != null && isLength(value.length) && !isFunction(value);
}

function isFunction(value: any): boolean {
  const tag = isObject(value) ? Object.prototype.toString.call(value) : "";
  return tag === "[object Function]" || tag === "[object GeneratorFunction]";
}

function isLength(value: any): boolean {
  return typeof value === "number" && value > -1 && value % 1 === 0 && value <= Number.MAX_SAFE_INTEGER;
}

function isObject(value: any): boolean {
  const type = typeof value;
  return !!value && (type === "object" || type === "function");
}

function isObjectLike(value: any): boolean {
  return !!value && typeof value === "object";
}

function isSymbol(value: any): boolean {
  return typeof value === "symbol" || (isObjectLike(value) && Object.prototype.toString.call(value) === "[object Symbol]");
}

function toKey(value: any): any {
  if (typeof value === "string" || isSymbol(value)) return value;
  // eslint-disable-next-line @typescript-eslint/restrict-plus-operands
  const result = value + "";
  // eslint-disable-next-line eqeqeq
  return result == "0" && 1 / value == -Infinity ? "-0" : result;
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
