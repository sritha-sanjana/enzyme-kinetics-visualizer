/**
 * Generate a shareable score card image.
 * @param {Object} data - Score card data
 * @param {number} data.score - Final score
 * @param {string} data.difficulty - 'easy' or 'hard'
 * @param {number} data.targetVelocity - Challenge target
 * @param {boolean} data.isHighScore - Whether this is a new high score
 * @returns {string} - Data URL of the generated image
 */
export const generateScoreCard = (data) => {
    const { score, difficulty, targetVelocity, isHighScore } = data;

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');

    // Background gradient (cyberpunk theme)
    const gradient = ctx.createLinearGradient(0, 0, 600, 400);
    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(1, '#1e293b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 600, 400);

    // Neon border
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 580, 380);

    // Title
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🧬 Enzyme Kinetics', 300, 60);

    // Badge based on score
    let badge = '🥉';
    let badgeText = 'Bronze';
    let badgeColor = '#cd7f32';

    if (score >= 600) {
        badge = '🥇';
        badgeText = 'Gold';
        badgeColor = '#ffd700';
    } else if (score >= 300) {
        badge = '🥈';
        badgeText = 'Silver';
        badgeColor = '#c0c0c0';
    }

    // Badge
    ctx.font = '80px Arial';
    ctx.fillText(badge, 300, 160);

    ctx.font = 'bold 24px Arial';
    ctx.fillStyle = badgeColor;
    ctx.fillText(badgeText, 300, 190);

    // Score
    ctx.fillStyle = '#fcd34d';
    ctx.font = 'bold 48px Arial';
    ctx.fillText(score.toString(), 300, 250);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '20px Arial';
    ctx.fillText('Final Score', 300, 280);

    // Details
    ctx.fillStyle = '#fff';
    ctx.font = '18px Arial';
    ctx.fillText(`Difficulty: ${difficulty.toUpperCase()}`, 300, 320);
    ctx.fillText(`Target: ${targetVelocity.toFixed(2)} µM/min`, 300, 345);

    // High score indicator
    if (isHighScore) {
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 20px Arial';
        ctx.fillText('🎉 NEW HIGH SCORE! 🎉', 300, 375);
    } else {
        ctx.fillStyle = '#64748b';
        ctx.font = '16px Arial';
        const timestamp = new Date().toLocaleDateString();
        ctx.fillText(timestamp, 300, 375);
    }

    return canvas.toDataURL('image/png');
};

/**
 * Download score card as PNG.
 * @param {Object} data - Score card data
 */
export const downloadScoreCard = (data) => {
    const dataUrl = generateScoreCard(data);
    const link = document.createElement('a');
    link.download = `enzyme_score_${data.score}_${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
};
