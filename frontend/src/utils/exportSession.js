/**
 * Export session data as CSV.
 * @param {Object} sessionData - Current session parameters
 * @param {number} sessionData.km - Km value in mM
 * @param {number} sessionData.vmax - Vmax value in µM/min
 * @param {number} sessionData.S - Substrate concentration in mM
 * @param {number} sessionData.velocity - Calculated velocity
 * @param {string} sessionData.scenario - Current scenario
 * @param {number} sessionData.score - Current score (if in challenge)
 * @param {string} sessionData.difficulty - Difficulty level
 */
export const exportSessionCSV = (sessionData) => {
    const { km, vmax, S, velocity, scenario, score, difficulty } = sessionData;

    const timestamp = new Date().toISOString();

    // CSV Header
    const headers = ['Timestamp', 'Km (mM)', 'Vmax (µM/min)', '[S] (mM)', 'Velocity (µM/min)', 'Scenario', 'Score', 'Difficulty'];

    // CSV Row
    const row = [
        timestamp,
        km.toFixed(3),
        vmax.toFixed(3),
        S.toFixed(3),
        velocity.toFixed(5),
        scenario || 'none',
        score || 0,
        difficulty || 'N/A'
    ];

    // Create CSV content
    const csvContent = [
        headers.join(','),
        row.join(',')
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `enzyme_session_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
};

/**
 * Export session data as JSON (alternative format).
 * @param {Object} sessionData - Current session parameters
 */
export const exportSessionJSON = (sessionData) => {
    const data = {
        timestamp: new Date().toISOString(),
        ...sessionData
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `enzyme_session_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
};
