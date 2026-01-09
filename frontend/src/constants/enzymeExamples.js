/**
 * Real-world enzyme examples with their kinetic parameters.
 * All values are in base units: Km in mM, Vmax in µM/min
 */
export const ENZYME_EXAMPLES = {
    lactase: {
        name: "Lactase",
        km: 0.015,
        vmax: 12,
        description: "Breaks down lactose (milk sugar) into glucose and galactose",
        emoji: "🥛",
        funFact: "Lactase deficiency affects ~65% of the world's population!"
    },
    hexokinase: {
        name: "Hexokinase",
        km: 0.1,
        vmax: 8,
        description: "Catalyzes the first step of glycolysis by phosphorylating glucose",
        emoji: "⚡",
        funFact: "One of the fastest enzymes in cellular metabolism"
    },
    catalase: {
        name: "Catalase",
        km: 25,
        vmax: 200,
        description: "Decomposes hydrogen peroxide into water and oxygen",
        emoji: "💧",
        funFact: "One of the most efficient enzymes - can process millions of molecules per second!"
    },
    pepsin: {
        name: "Pepsin",
        km: 0.3,
        vmax: 15,
        description: "Digestive enzyme that breaks down proteins in the stomach",
        emoji: "🍖",
        funFact: "Works best in highly acidic environments (pH 1.5-2)"
    },
    amylase: {
        name: "Amylase",
        km: 0.6,
        vmax: 18,
        description: "Breaks down starch into sugars, found in saliva and pancreas",
        emoji: "🍞",
        funFact: "Your saliva starts digesting carbs the moment you chew!"
    },
    carbonic_anhydrase: {
        name: "Carbonic Anhydrase",
        km: 8.0,
        vmax: 100,
        description: "Converts CO₂ to bicarbonate in blood, crucial for respiration",
        emoji: "🫁",
        funFact: "One of the fastest enzymes known - processes ~1 million molecules/second"
    }
};

/**
 * Parameter tooltips for educational mode.
 */
export const PARAMETER_TOOLTIPS = {
    km: {
        title: "Km (Michaelis Constant)",
        description: "The substrate concentration at which the reaction rate is half of Vmax. Lower Km = higher affinity (enzyme binds substrate more easily).",
        realWorld: "Think of it as how 'hungry' the enzyme is for its substrate!"
    },
    vmax: {
        title: "Vmax (Maximum Velocity)",
        description: "The maximum rate of the reaction when the enzyme is fully saturated with substrate. Represents the enzyme's capacity.",
        realWorld: "Like the top speed of a car - it can't go faster no matter how hard you push!"
    },
    substrate: {
        title: "[S] (Substrate Concentration)",
        description: "The amount of substrate available for the enzyme to work on. Higher [S] generally means faster reaction (until saturation).",
        realWorld: "More ingredients = more dishes cooked (until the chef is overwhelmed!)"
    }
};
