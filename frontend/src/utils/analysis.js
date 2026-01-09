/**
 * Analyzes enzyme efficiency based on Km and Vmax.
 * @param {number} kmBase - Km in mM.
 * @param {number} vmaxBase - Vmax in µM/min.
 * @returns {Object} { title, emoji, desc }
 */
export const getAnalysis = (kmBase, vmaxBase, scenario = 'none') => {
    const isKmLow = kmBase < 1.0;
    const isVmaxHigh = vmaxBase > 5.0;

    if (scenario === 'competitive') {
        return {
            title: "Competitive Inhibition",
            emoji: "💊⚔️",
            desc: "The inhibitor mimics the substrate and competes for the active site. Notice how Km increases while Vmax remains reachable at very high [S]."
        };
    }

    if (scenario === 'non_competitive') {
        return {
            title: "Non-Competitive Inhibition",
            emoji: "🧬🛑",
            desc: "The inhibitor binds elsewhere, reducing the enzyme's capacity. Vmax is effectively lowered, but the enzyme's affinity for substrate (Km) stays the same."
        };
    }

    if (scenario === 'uncompetitive') {
        return {
            title: "Uncompetitive Inhibition",
            emoji: "🧊🔒",
            desc: "The inhibitor only binds to the Enzyme-Substrate complex, locking it in. Both Vmax and Km decrease proportionally. Rare but powerful!"
        };
    }

    let title = "";
    let emoji = "";
    let desc = "";

    if (isKmLow && isVmaxHigh) {
        title = "Perfect Catalyst!";
        emoji = "⚡🚀";
        desc = "High Affinity + High Capacity. This enzyme binds substrate easily (even at low [S]) and processes it incredibly fast. The ideal metabolic machine!";
    } else if (isKmLow && !isVmaxHigh) {
        title = "Efficient but Limited";
        emoji = "⚡🐢";
        desc = "High Affinity but Low Capacity. It grabs substrate quickly, but gets saturated easily. Good for scavenging trace nutrients.";
    } else if (!isKmLow && isVmaxHigh) {
        title = "Powerhouse Needs Fuel";
        emoji = "🐌🚀";
        desc = "Low Affinity but High Capacity. It ignores low [S], but once substrate is abundant, it roars to life and processes huge amounts.";
    } else {
        title = "Sluggish Enzyme";
        emoji = "🐌🐢";
        desc = "Low Affinity + Low Capacity. It struggles to bind substrate and works slowly. Often a regulatory bottleneck or a target for activators.";
    }

    return { title, emoji, desc };
};
