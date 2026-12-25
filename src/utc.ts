/** An element set's time, or another the sources give: UTC unless it says its own offset. Milliseconds since 1970, or `NaN`. */
export const utcMs = (text: string): number => Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(text) ? text : `${text}Z`);
