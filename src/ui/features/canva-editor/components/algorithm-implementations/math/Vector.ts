export type Vector = { x: number; y: number };

export function normalizeVector(v: Vector): Vector {
    const len = Math.hypot(v.x, v.y);
    return len === 0 ? { x: 0, y: 0 } : { x: v.x / len, y: v.y / len };
}
