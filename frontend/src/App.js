import { useEffect, useState, useMemo, useRef } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Title,
  Tooltip,
  Legend,
  Filler
} from "chart.js";
import "./App.css";
import EnzymeSimulation from "./EnzymeSimulation";
import { UNITS } from "./constants/units";
import { getAnalysis } from "./utils/analysis";
import confetti from 'canvas-confetti';
import useDebounce from "./hooks/useDebounce";
import { downloadScoreCard } from "./utils/scoreCard";
import { exportSessionCSV } from "./utils/exportSession";
import { ENZYME_EXAMPLES, PARAMETER_TOOLTIPS } from "./constants/enzymeExamples";
import { getRandomFact } from "./constants/enzymeFacts";
import { transformToReciprocal, calculateLBParameters } from "./utils/lineweaverBurk";

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Title, Tooltip, Legend, Filler);

export default function App() {
  // --- STATE ---
  const [kmBase, setKmBase] = useState(0.5); // mM
  const [vmaxBase, setVmaxBase] = useState(10.0); // µM/min
  const [sUnit, setSUnit] = useState("mM");
  const [vUnit, setVUnit] = useState("uM_min");
  const [checkSBase, setCheckSBase] = useState(1.0); // mM
  const [curve, setCurve] = useState({ x: [], y: [] });
  const [targetVelocity, setTargetVelocity] = useState(null);
  const [challengeActive, setChallengeActive] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [scenario, setScenario] = useState('none');
  const [highScore, setHighScore] = useState(0);
  const [difficulty, setDifficulty] = useState('easy');
  const [gameOver, setGameOver] = useState(false);
  const [lowPowerMode, setLowPowerMode] = useState(false);
  const [learningMode, setLearningMode] = useState(false);
  const [selectedEnzymeKey, setSelectedEnzymeKey] = useState('');
  const [selectedEnzymeInfo, setSelectedEnzymeInfo] = useState(null);
  const [currentFact, setCurrentFact] = useState(getRandomFact());
  const [showFactPanel, setShowFactPanel] = useState(true);
  const [partyMode, setPartyMode] = useState(false);
  const [simulationKey, setSimulationKey] = useState(0);
  const [plotType, setPlotType] = useState('mm'); // 'mm' for Michaelis-Menten, 'lb' for Lineweaver-Burk
  const [inhibitorConc, setInhibitorConc] = useState(0); // [I] in mM
  const [ki, setKi] = useState(1.0); // Ki in mM

  const chartRef = useRef(null);

  // --- HANDLERS ---
  function handleKmChange(val) { setKmBase(parseFloat(val) / UNITS.S[sUnit].multiplier); }
  function handleVmaxChange(val) { setVmaxBase(parseFloat(val) / UNITS.V[vUnit].multiplier); }
  function handleCheckSChange(val) { setCheckSBase(parseFloat(val) / UNITS.S[sUnit].multiplier); }

  function startChallenge() {
    const randomTarget = (Math.random() * 10 + 5).toFixed(2);
    setTargetVelocity(parseFloat(randomTarget));
    setChallengeActive(true);
    setGameOver(false);
    setTimeLeft(60);
    setScore(0);
    setScenario('none');
    setKmBase(2.0);
    setVmaxBase(5.0);
    setCheckSBase(1.0);
    setInhibitorConc(0);
  }

  function randomMutation() {
    const newKm = Math.random() * 4.9 + 0.1;
    const newVmax = Math.random() * 19 + 1;
    const newS = Math.random() * 10;
    const scenarios = ['none', 'competitive', 'non_competitive', 'uncompetitive'];
    setKmBase(newKm);
    setVmaxBase(newVmax);
    setCheckSBase(newS);
    setInhibitorConc(Math.random() < 0.5 ? 0 : Math.random() * 5);
    setScenario(scenarios[Math.floor(Math.random() * scenarios.length)]);
    setSimulationKey(k => k + 1);
  }

  function resetSimulation() {
    setKmBase(0.5);
    setVmaxBase(10.0);
    setCheckSBase(1.0);
    setScenario('none');
    setInhibitorConc(0);
    setSimulationKey(k => k + 1);
  }

  // --- DERIVED & DEBOUNCED ---
  const debouncedCheckS = useDebounce(checkSBase, 200);

  // Local calculation of velocity based on scenario
  const calculateVelocity = (S, Km, Vmax, I, Ki, type) => {
    if (type === 'competitive') {
      const alpha = 1 + (I / Ki);
      return (Vmax * S) / (Km * alpha + S);
    } else if (type === 'non_competitive') {
      const alpha = 1 + (I / Ki);
      return (Vmax / alpha * S) / (Km + S);
    } else if (type === 'uncompetitive') {
      const alpha = 1 + (I / Ki);
      return (Vmax / alpha * S) / (Km / alpha + S);
    }
    return (Vmax * S) / (Km + S || 1);
  };

  const kmDisplay = kmBase * UNITS.S[sUnit].multiplier;
  const vmaxDisplay = vmaxBase * UNITS.V[vUnit].multiplier;
  const checkSDisplay = checkSBase * UNITS.S[sUnit].multiplier;

  const calculatedVBase = calculateVelocity(
    checkSBase,
    kmBase,
    vmaxBase,
    inhibitorConc,
    ki,
    scenario
  );

  const calculatedVDisplay = calculatedVBase * UNITS.V[vUnit].multiplier;

  const analysis = getAnalysis(kmBase, vmaxBase, scenario);

  // --- EFFECTS ---
  useEffect(() => {
    const saved = localStorage.getItem('enzymeHighScore');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  useEffect(() => {
    if (score > 900 && challengeActive && !partyMode) {
      setPartyMode(true);
      const interval = setInterval(() => {
        confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
      }, 300);
      setTimeout(() => { clearInterval(interval); setPartyMode(false); }, 10000);
      return () => clearInterval(interval);
    }
  }, [score, challengeActive, partyMode]);

  useEffect(() => {
    let interval = null;
    if (challengeActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((t) => t - 1);
        if (targetVelocity !== null) {
          const diff = Math.abs(calculatedVDisplay - targetVelocity);
          const tolerance = difficulty === 'hard' ? 0.05 : 0.2;
          const multiplier = difficulty === 'hard' ? 2 : 1;
          let pts = 0;
          if (diff < tolerance) pts = 10;
          else if (diff < tolerance * 3) pts = 5;
          else if (diff < tolerance * 6) pts = 1;
          if (pts > 0) setScore(s => s + (pts * multiplier));
        }
      }, 1000);
    } else if (timeLeft === 0 && challengeActive) {
      setChallengeActive(false);
      setGameOver(true);
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('enzymeHighScore', score);
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
      }
    }
    return () => clearInterval(interval);
  }, [challengeActive, timeLeft, calculatedVDisplay, targetVelocity, difficulty, highScore, score]);

  useEffect(() => {
    const maxS = Math.max(10, kmBase * 10);
    const step = maxS / 100;
    const xs = Array.from({ length: 101 }, (_, i) => i * step);
    const ys = xs.map(s => calculateVelocity(s, kmBase, vmaxBase, inhibitorConc, ki, scenario));
    setCurve({ x: xs, y: ys });
  }, [kmBase, vmaxBase, inhibitorConc, ki, scenario]);


  const downloadChart = () => {
    if (chartRef.current) {
      const canvas = chartRef.current.canvas;
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const ctx = tempCanvas.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
      ctx.drawImage(canvas, 0, 0);
      const link = document.createElement('a');
      link.download = `enzyme_kinetics.png`;
      link.href = tempCanvas.toDataURL('image/png');
      link.click();
    }
  };

  // --- CHART CONFIG ---
  const lbData = useMemo(() => {
    if (plotType === 'lb') {
      return transformToReciprocal(curve.x, curve.y);
    }
    return null;
  }, [curve, plotType]);

  const lbSelectedPoint = useMemo(() => {
    if (plotType === 'lb' && checkSBase > 0 && calculatedVDisplay > 0) {
      return { x: 1 / (checkSBase), y: 1 / (calculatedVDisplay / UNITS.V[vUnit].multiplier) };
    }
    return null;
  }, [checkSBase, calculatedVDisplay, plotType, vUnit]);

  const chartData = {
    labels: plotType === 'mm'
      ? curve.x.map(x => (x * UNITS.S[sUnit].multiplier).toFixed(1))
      : lbData?.xReciprocal.map(x => x.toFixed(2)),
    datasets: [
      {
        label: plotType === 'mm' ? `Velocity (${UNITS.V[vUnit].label})` : `1/v`,
        data: plotType === 'mm'
          ? curve.y.map(y => y * UNITS.V[vUnit].multiplier)
          : lbData?.yReciprocal,
        borderColor: plotType === 'mm' ? "#6366f1" : "#f472b6",
        backgroundColor: plotType === 'mm' ? "rgba(99, 102, 241, 0.1)" : "rgba(244, 114, 182, 0.1)",
        pointRadius: 0,
        borderWidth: 3,
        tension: plotType === 'mm' ? 0.4 : 0,
        fill: true,
      },
      {
        label: "Selected Point",
        data: plotType === 'mm'
          ? [{ x: checkSDisplay, y: calculatedVDisplay }]
          : (lbSelectedPoint ? [lbSelectedPoint] : []),
        type: 'scatter',
        backgroundColor: "#F59E0B",
        pointRadius: 8,
        pointHoverRadius: 10
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        type: 'linear',
        title: {
          display: true,
          text: plotType === 'mm' ? `[S] (${UNITS.S[sUnit].label})` : `1/[S] (1/${UNITS.S[sUnit].label})`,
          color: "#9ca3af"
        },
        grid: { color: "rgba(255, 255, 255, 0.1)" },
        ticks: { color: "#d1d5db" }
      },
      y: {
        title: {
          display: true,
          text: plotType === 'mm' ? `v (${UNITS.V[vUnit].label})` : `1/v (1/${UNITS.V[vUnit].label})`,
          color: "#9ca3af"
        },
        grid: { color: "rgba(255, 255, 255, 0.1)" },
        ticks: { color: "#d1d5db" },
        beginAtZero: plotType === 'mm'
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(17, 24, 39, 0.9)",
        callbacks: {
          label: (ctx) => plotType === 'mm'
            ? `v = ${ctx.parsed.y.toFixed(2)}`
            : `1/v = ${ctx.parsed.y.toFixed(2)}`
        }
      }
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🧬 Enzyme Kinetics Simulator</h1>
        <p>Interactive 3D Molecular Simulation & Real-Time Analysis</p>
      </header>

      <main className="main-content">
        {/* LEFT COLUMN: Controls & Learning */}
        <aside className="sidebar-left">
          <div className="controls-panel">
            <h4 className="panel-title">Kinetic Parameters</h4>
            <div className="control-group">
              <div className="label-row">
                <span className="label-text">Km (Affinity)</span>
                <select value={sUnit} onChange={e => setSUnit(e.target.value)} className="unit-select">
                  <option value="mM">mM</option>
                  <option value="uM">µM</option>
                </select>
              </div>
              <div className="input-row">
                <input type="range"
                  min={0.1 * UNITS.S[sUnit].multiplier}
                  max={5 * UNITS.S[sUnit].multiplier}
                  step={UNITS.S[sUnit].step}
                  value={kmBase * UNITS.S[sUnit].multiplier} onChange={e => handleKmChange(e.target.value)} />
                <input type="number" className="number-input"
                  value={(kmBase * UNITS.S[sUnit].multiplier).toFixed(2)} onChange={e => handleKmChange(e.target.value)} />
              </div>
            </div>

            <div className="control-group">
              <div className="label-row">
                <span className="label-text">Vmax (Capacity)</span>
                <select value={vUnit} onChange={e => setVUnit(e.target.value)} className="unit-select">
                  <option value="uM_min">µM/min</option>
                  <option value="mM_min">mM/min</option>
                  <option value="uM_sec">µM/s</option>
                  <option value="mM_sec">mM/s</option>
                </select>
              </div>
              <div className="input-row">
                <input type="range"
                  min={1 * UNITS.V[vUnit].multiplier}
                  max={20 * UNITS.V[vUnit].multiplier}
                  step={UNITS.V[vUnit].step}
                  value={vmaxBase * UNITS.V[vUnit].multiplier} onChange={e => handleVmaxChange(e.target.value)} />
                <input type="number" className="number-input"
                  value={(vmaxBase * UNITS.V[vUnit].multiplier).toFixed(2)} onChange={e => handleVmaxChange(e.target.value)} />
              </div>
            </div>

            <div className="control-group highlight-group">
              <div className="label-row">
                <span className="label-text">Check at [Substrate]</span>
                <select value={sUnit} onChange={e => setSUnit(e.target.value)} className="unit-select">
                  <option value="mM">mM</option>
                  <option value="uM">µM</option>
                </select>
              </div>
              <div className="input-row">
                <input type="range"
                  min={0}
                  max={10 * UNITS.S[sUnit].multiplier}
                  step={UNITS.S[sUnit].step}
                  value={checkSBase * UNITS.S[sUnit].multiplier} onChange={e => handleCheckSChange(e.target.value)} />
                <input type="number" className="number-input"
                  value={(checkSBase * UNITS.S[sUnit].multiplier).toFixed(2)} onChange={e => handleCheckSChange(e.target.value)} />
              </div>
            </div>

            {scenario !== 'none' && (
              <div className="control-group inhibitor-group">
                <div className="label-row">
                  <span className="label-text">Inhibitor [I] ({sUnit})</span>
                  <input type="number" className="number-input"
                    value={(inhibitorConc * UNITS.S[sUnit].multiplier).toFixed(2)}
                    onChange={e => setInhibitorConc(parseFloat(e.target.value) / UNITS.S[sUnit].multiplier)} />
                </div>
                <input type="range"
                  min={0}
                  max={10 * UNITS.S[sUnit].multiplier}
                  step={UNITS.S[sUnit].step}
                  value={inhibitorConc * UNITS.S[sUnit].multiplier}
                  onChange={e => setInhibitorConc(parseFloat(e.target.value) / UNITS.S[sUnit].multiplier)} />
              </div>
            )}

            <div className="formula-card">
              <h4>Current Result</h4>
              <div className="formula-math">v = Vmax·S / (Km + S)</div>
              <div className="formula-result">{calculatedVDisplay.toFixed(4)} {UNITS.V[vUnit].label}</div>
            </div>

            {/* Learning Module */}
            <div className="control-group highlight-group" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', border: '1px solid rgba(255,255,255,0.2)' }}>
              <div className="label-row">
                <span className="label-text" style={{ color: '#fff' }}>Learning Module</span>
                <button
                  onClick={() => setLearningMode(!learningMode)}
                  style={{ background: learningMode ? '#10b981' : 'rgba(255,255,255,0.3)', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 800 }}
                >
                  {learningMode ? 'ON' : 'OFF'}
                </button>
              </div>
              {learningMode && (
                <div style={{ marginTop: '1rem' }}>
                  <select
                    value={selectedEnzymeKey}
                    onChange={(e) => {
                      if (e.target.value) {
                        const enzyme = ENZYME_EXAMPLES[e.target.value];
                        setKmBase(enzyme.km);
                        setVmaxBase(enzyme.vmax);
                        setCheckSBase(enzyme.km);
                        setScenario('none');
                        setSelectedEnzymeKey(e.target.value);
                        setSelectedEnzymeInfo(enzyme);
                      } else {
                        setSelectedEnzymeKey('');
                        setSelectedEnzymeInfo(null);
                      }
                    }}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'rgba(0,0,0,0.3)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}
                  >
                    <option value="">-- Choose Enzyme --</option>
                    {Object.entries(ENZYME_EXAMPLES).map(([key, e]) => (
                      <option key={key} value={key}>{e.emoji} {e.name}</option>
                    ))}
                  </select>
                  {selectedEnzymeInfo && (
                    <div style={{ marginTop: '10px', padding: '10px', borderRadius: '10px', background: 'rgba(0,0,0,0.2)', fontSize: '0.85rem' }}>
                      <p style={{ margin: '0 0 5px 0', color: '#fde68a' }}>{selectedEnzymeInfo.description}</p>
                      <p style={{ margin: 0, fontStyle: 'italic', opacity: 0.8 }}>Fact: {selectedEnzymeInfo.funFact}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN: 3D Simulation & Modes */}
        <section className="simulation-center-col">
          <div className="simulation-box">
            <EnzymeSimulation
              key={simulationKey}
              S={debouncedCheckS}
              vmax={vmaxBase}
              km={kmBase}
              scenario={scenario}
              inhibitorConc={inhibitorConc}
              lowPowerMode={lowPowerMode}
              partyMode={partyMode}
            />
            <div style={{ position: 'absolute', top: '15px', right: '15px', display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setLowPowerMode(!lowPowerMode)}
                className={`action-btn ${lowPowerMode ? 'eco-active' : ''}`}
              >
                {lowPowerMode ? '⚡ Eco' : '⚡ High'}
              </button>
              <button
                onClick={() => setPartyMode(!partyMode)}
                className={`action-btn ${partyMode ? 'party-active' : ''}`}
              >
                {partyMode ? '🎉 Party' : '🎊 Fun'}
              </button>
            </div>
          </div>

          <div className="bottom-grid">
            <div className="quick-presets-panel">
              <h4 className="panel-title">Scenarios & Presets</h4>
              <div className="preset-buttons">
                <button className="game-btn" onClick={() => { setKmBase(0.2); setVmaxBase(15); setCheckSBase(2); setScenario('none'); setInhibitorConc(0); }}>🚀 Turbo</button>
                <button className="game-btn" onClick={() => { setKmBase(0.5); setVmaxBase(5); setCheckSBase(1); setScenario('none'); setInhibitorConc(0); }}>🌀 Normal</button>
                <button className="game-btn" onClick={randomMutation} style={{ background: 'linear-gradient(135deg, #ec4899, #8b5cf6)' }}>🧬 Mutate</button>
                <button className="game-btn" style={{ background: '#334155' }} onClick={resetSimulation}>↺ Reset</button>
              </div>

              <div className="scenario-buttons" style={{ marginTop: '1.2rem' }}>
                <button className="game-btn" style={{ background: scenario === 'competitive' ? '#ef4444' : '' }} onClick={() => { setScenario(s => s === 'competitive' ? 'none' : 'competitive'); if (inhibitorConc === 0) setInhibitorConc(2); }}>💊 Competitive</button>
                <button className="game-btn" style={{ background: scenario === 'non_competitive' ? '#f59e0b' : '' }} onClick={() => { setScenario(s => s === 'non_competitive' ? 'none' : 'non_competitive'); if (inhibitorConc === 0) setInhibitorConc(2); }}>🧬 Non-Comp</button>
                <button className="game-btn" style={{ background: scenario === 'uncompetitive' ? '#3b82f6' : '', gridColumn: 'span 2' }} onClick={() => { setScenario(s => s === 'uncompetitive' ? 'none' : 'uncompetitive'); if (inhibitorConc === 0) setInhibitorConc(2); }}>🧊 Uncompetitive</button>
              </div>
            </div>

            <div className="analysis-panel">
              <h4 className="panel-title">Biological Analysis</h4>
              <div className="conclusions">
                <h3 style={{ margin: '0 0 10px 0', fontSize: '1.4rem', color: '#fff' }}>{analysis.emoji} {analysis.title}</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.5', opacity: 0.9 }}>{analysis.desc}</p>
              </div>
              {showFactPanel && (
                <div className="fact-box" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <div className="label-row" style={{ marginBottom: '5px' }}>
                    <span className="label-text" style={{ fontSize: '0.7rem' }}>Did you know?</span>
                    <button onClick={() => setCurrentFact(getRandomFact())} className="text-btn">Next</button>
                  </div>
                  <p className="fact-text" style={{ margin: 0, fontSize: '0.8rem' }}>{currentFact}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Charts & Challenges */}
        <section className="stats-right-col">
          <div className="chart-panel">
            <div className="chart-header">
              <h4 className="panel-title" style={{ margin: 0 }}>Kinetic Plot</h4>
              <div className="plot-toggle">
                <button className={`toggle-btn ${plotType === 'mm' ? 'active' : ''}`} onClick={() => setPlotType('mm')}>M-M</button>
                <button className={`toggle-btn ${plotType === 'lb' ? 'active' : ''}`} onClick={() => setPlotType('lb')}>L-B</button>
              </div>
            </div>

            <div className="chart-wrapper" style={{ flex: 1, minHeight: '280px', marginTop: '1rem' }}>
              <Line ref={chartRef} data={chartData} options={chartOptions} />
            </div>

            <div className="chart-actions" style={{ marginTop: '1rem' }}>
              <button onClick={downloadChart} className="action-btn download" style={{ background: '#3b82f6' }}>📥 PNG</button>
              <button onClick={() => exportSessionCSV({ km: kmBase, vmax: vmaxBase, S: checkSBase, velocity: calculatedVBase, scenario, score, difficulty })} className="action-btn export" style={{ background: '#10b981' }}>📊 CSV</button>
            </div>

            {plotType === 'lb' && (
              <div className="lb-stats" style={{ marginTop: '1rem', background: 'rgba(0,0,0,0.3)', padding: '10px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span>Slope:</span> <span style={{ color: '#60a5fa' }}>{(kmBase / vmaxBase).toFixed(4)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span>Y-Int:</span> <span style={{ color: '#f472b6' }}>{(1 / vmaxBase).toFixed(4)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span>X-Int:</span> <span style={{ color: '#34d399' }}>{(-1 / kmBase).toFixed(4)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="challenge-panel">
            <h4 className="panel-title">Quiz Mode</h4>
            <div className="challenge-card" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <div className="card-header" style={{ marginBottom: '1rem' }}>
                <span style={{ fontWeight: 800 }}>🏆 BEST: {highScore}</span>
                <button
                  onClick={() => setDifficulty(d => d === 'easy' ? 'hard' : 'easy')}
                  style={{ background: difficulty === 'hard' ? '#ef4444' : '#6366f1', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 900, cursor: 'pointer' }}
                >
                  {difficulty.toUpperCase()}
                </button>
              </div>
              {!challengeActive ? (
                <button className="game-btn start-btn" onClick={startChallenge}>Start Quiz</button>
              ) : (
                <div className="active-challenge">
                  <div className="challenge-stats" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span className="target" style={{ color: '#f59e0b' }}>TARGET: {targetVelocity}</span>
                    <span className="timer" style={{ color: '#ef4444' }}>⏱️ {timeLeft}s</span>
                  </div>
                  <div className="current-score" style={{ fontSize: '2rem', fontWeight: 900, textAlign: 'center', color: '#10b981' }}>{score}</div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {
        gameOver && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '16px', textAlign: 'center', border: '2px solid #6366f1' }}>
              <h2 style={{ color: '#fff' }}>Game Over!</h2>
              <p style={{ fontSize: '1.5rem', color: '#fcd34d' }}>Score: {score}</p>
              <div style={{ display: 'flex', gap: '10px', marginTop: '1rem' }}>
                <button className="game-btn" onClick={() => downloadScoreCard({ score, difficulty, targetVelocity, isHighScore: score === highScore })}>Share</button>
                <button className="game-btn" onClick={() => setGameOver(false)}>Close</button>
                <button className="game-btn" onClick={startChallenge}>Try Again</button>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}