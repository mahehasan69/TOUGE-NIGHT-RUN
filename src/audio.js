let ctx, master, engineGain, engineFilter, engineOsc, engineHarmonic, engineSub;
let windGain, windFilter, windSource, tireGain, tireOsc, tireNoiseGain, tireNoiseSource;
let muted = false, lastGear = 1, started = false, soundButton;

function smooth(param, value, time = 0.12) {
  if (!ctx || !param) return;
  param.cancelScheduledValues(ctx.currentTime);
  param.setTargetAtTime(value, ctx.currentTime, time);
}

function makeNoise(context, seconds = 2) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.82 + white * 0.18;
    data[i] = last;
  }
  return buffer;
}

function setButton() {
  if (!soundButton) return;
  soundButton.textContent = muted ? 'SOUND OFF · M' : 'SOUND ON · M';
  soundButton.style.opacity = muted ? '.62' : '1';
}

function buildAudio() {
  if (ctx) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  ctx = new AudioContextClass();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.72;
  master.connect(ctx.destination);

  // Layered synthesized V10-like engine: low combustion pulse, bright intake,
  // and filtered mechanical texture. Pitch follows road speed and throttle.
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 850;
  engineFilter.Q.value = 0.7;
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 48;
  const engineTone = ctx.createGain();
  engineTone.gain.value = 0.24;
  engineHarmonic = ctx.createOscillator();
  engineHarmonic.type = 'square';
  engineHarmonic.frequency.value = 96;
  const harmonicGain = ctx.createGain();
  harmonicGain.gain.value = 0.055;
  engineSub = ctx.createOscillator();
  engineSub.type = 'triangle';
  engineSub.frequency.value = 24;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.2;
  engineOsc.connect(engineTone).connect(engineFilter);
  engineHarmonic.connect(harmonicGain).connect(engineFilter);
  engineSub.connect(subGain).connect(engineFilter);
  engineFilter.connect(engineGain).connect(master);
  engineOsc.start(); engineHarmonic.start(); engineSub.start();

  const engineNoise = ctx.createBufferSource();
  engineNoise.buffer = makeNoise(ctx);
  engineNoise.loop = true;
  const engineNoiseFilter = ctx.createBiquadFilter();
  engineNoiseFilter.type = 'bandpass';
  engineNoiseFilter.frequency.value = 480;
  engineNoiseFilter.Q.value = 1.2;
  const engineNoiseGain = ctx.createGain();
  engineNoiseGain.gain.value = 0.035;
  engineNoise.connect(engineNoiseFilter).connect(engineNoiseGain).connect(master);
  engineNoise.start();

  windGain = ctx.createGain();
  windGain.gain.value = 0;
  windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.value = 500;
  const windSourceNode = ctx.createBufferSource();
  windSourceNode.buffer = makeNoise(ctx);
  windSourceNode.loop = true;
  windSource = windSourceNode;
  windSourceNode.connect(windFilter).connect(windGain).connect(master);
  windSourceNode.start();

  tireGain = ctx.createGain();
  tireGain.gain.value = 0;
  const tireFilter = ctx.createBiquadFilter();
  tireFilter.type = 'bandpass';
  tireFilter.frequency.value = 1700;
  tireFilter.Q.value = 1.1;
  tireOsc = ctx.createOscillator();
  tireOsc.type = 'sawtooth';
  tireOsc.frequency.value = 1250;
  tireNoiseSource = ctx.createBufferSource();
  tireNoiseSource.buffer = makeNoise(ctx);
  tireNoiseSource.loop = true;
  tireNoiseGain = ctx.createGain();
  tireNoiseGain.gain.value = 0.18;
  tireOsc.connect(tireFilter);
  tireNoiseSource.connect(tireFilter);
  tireFilter.connect(tireGain).connect(master);
  tireOsc.start(); tireNoiseSource.start();

  soundButton = document.createElement('button');
  soundButton.type = 'button';
  soundButton.id = 'soundToggle';
  soundButton.textContent = 'SOUND ON · M';
  soundButton.style.cssText = 'position:fixed;right:14px;top:14px;z-index:30;padding:9px 12px;border:1px solid #65d9e688;border-radius:8px;background:#07131ddd;color:#dffaff;font:700 10px system-ui;letter-spacing:1px;backdrop-filter:blur(8px)';
  soundButton.addEventListener('click', toggleSound);
  document.body.appendChild(soundButton);
}

export async function startAudio() {
  try {
    buildAudio();
    if (!ctx) return;
    await ctx.resume();
    started = true;
    smooth(engineGain.gain, 0.34, 0.3);
  } catch (error) {
    console.warn('Audio could not start:', error);
  }
}

export function updateAudio({ speed = 0, throttle = false, drifting = false, active = false, gear = 1 } = {}) {
  if (!ctx) return;
  const speedRatio = Math.min(1, Math.abs(speed) / 58);
  const rpm = 34 + speedRatio * 112 + (throttle ? 24 : 0);
  smooth(engineOsc.frequency, rpm, 0.075);
  smooth(engineHarmonic.frequency, rpm * 2.02, 0.08);
  smooth(engineSub.frequency, rpm * 0.5, 0.09);
  smooth(engineFilter.frequency, 620 + speedRatio * 1700 + (throttle ? 650 : 0), 0.12);
  smooth(engineGain.gain, active ? (0.16 + speedRatio * 0.2 + (throttle ? 0.09 : 0)) : 0, 0.18);
  smooth(windGain.gain, active ? speedRatio * 0.17 : 0, 0.22);
  smooth(windFilter.frequency, 350 + speedRatio * 2100, 0.18);
  smooth(tireGain.gain, active && drifting ? 0.11 + speedRatio * 0.13 : 0, 0.08);
  smooth(tireOsc.frequency, 1050 + speedRatio * 900, 0.1);
  if (gear !== lastGear && active && speedRatio > 0.04) {
    const now = ctx.currentTime;
    const pop = ctx.createOscillator();
    const gain = ctx.createGain();
    pop.type = 'sawtooth';
    pop.frequency.setValueAtTime(150 + speedRatio * 100, now);
    pop.frequency.exponentialRampToValueAtTime(58, now + 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    pop.connect(gain).connect(master);
    pop.start(now); pop.stop(now + 0.18);
  }
  lastGear = gear;
}

export function toggleSound() {
  muted = !muted;
  if (ctx && master) smooth(master.gain, muted ? 0 : 0.72, 0.06);
  setButton();
  return muted;
}

export function stopAudio() {
  started = false;
  updateAudio({ active: false });
}
