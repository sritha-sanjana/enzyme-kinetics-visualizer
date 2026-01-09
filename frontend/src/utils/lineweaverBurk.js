/**
 * Transforms Michaelis-Menten curve data into Lineweaver-Burk reciprocal data.
 * @param {Array<number>} x - Substrate concentrations [S]
 * @param {Array<number>} y - Velocities v
 * @returns {Object} { xReciprocal, yReciprocal }
 */
export const transformToReciprocal = (x, y) => {
    // Filter out zero or tiny values to avoid division by zero
    const filteredPoints = x.map((val, i) => ({ s: val, v: y[i] }))
        .filter(p => p.s > 0 && p.v > 0);

    return {
        xReciprocal: filteredPoints.map(p => 1 / p.s),
        yReciprocal: filteredPoints.map(p => 1 / p.v)
    };
};

/**
 * Calculates Lineweaver-Burk parameters (intercepts and slope).
 * 1/v = (Km/Vmax) * (1/S) + 1/Vmax
 * y = mx + c
 * @param {Array<number>} xRecip - 1/S values
 * @param {Array<number>} yRecip - 1/v values
 * @returns {Object} { slope, interceptY, interceptX, km, vmax }
 */
export const calculateLBParameters = (km, vmax) => {
    if (!vmax || !km) return null;

    const slope = km / vmax;
    const interceptY = 1 / vmax;
    const interceptX = -1 / km;

    return {
        slope,
        interceptY,
        interceptX,
        km,
        vmax
    };
};
