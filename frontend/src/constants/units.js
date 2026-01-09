export const UNITS = {
    S: { // Substrate & Km
        mM: { label: "mM", multiplier: 1, step: 0.1, max: 10 },
        uM: { label: "µM", multiplier: 1000, step: 10, max: 10000 }
    },
    V: { // Velocity & Vmax
        uM_min: { label: "µM/min", multiplier: 1, step: 0.1, max: 20 },
        mM_min: { label: "mM/min", multiplier: 0.001, step: 0.001, max: 0.02 },
        uM_sec: { label: "µM/s", multiplier: 1 / 60, step: 0.01, max: 1 },
        mM_sec: { label: "mM/s", multiplier: 0.001 / 60, step: 0.0001, max: 0.001 }
    }
};
