/**
 * Fun enzyme facts for the "Did You Know?" panel.
 */
export const ENZYME_FACTS = [
    "🧬 Enzymes are biological catalysts that speed up reactions by up to 10¹⁷ times!",
    "⚡ Carbonic anhydrase is one of the fastest enzymes, processing ~1 million molecules per second!",
    "🌡️ Most human enzymes work best at 37°C (98.6°F) - your body temperature!",
    "🔬 The first enzyme discovered was diastase (amylase) in 1833 by Anselme Payen.",
    "💊 Many drugs work by inhibiting specific enzymes (like aspirin blocks COX enzymes).",
    "🧪 Enzymes are so specific that they can distinguish between mirror-image molecules!",
    "🍞 Your saliva contains amylase, which starts breaking down starch the moment you chew!",
    "🥛 About 65% of adults worldwide are lactose intolerant due to low lactase production.",
    "🧬 Enzymes can be reused - one enzyme molecule can catalyze thousands of reactions!",
    "🌟 Some enzymes need 'helpers' called cofactors (like vitamins) to work properly.",
    "🔥 Extremophile enzymes can work in boiling water or freezing temperatures!",
    "🧫 Restriction enzymes are 'molecular scissors' used in genetic engineering.",
    "💧 Catalase in your blood breaks down toxic hydrogen peroxide into water and oxygen.",
    "🍖 Pepsin in your stomach can digest proteins in highly acidic conditions (pH 1.5).",
    "⏱️ Without enzymes, some biological reactions would take millions of years!"
];

/**
 * Get a random enzyme fact.
 * @returns {string} Random fact
 */
export const getRandomFact = () => {
    return ENZYME_FACTS[Math.floor(Math.random() * ENZYME_FACTS.length)];
};
