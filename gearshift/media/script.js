(function () {
  const vscode = acquireVsCodeApi();
  const gears = window.__GEARS__ || [];
  const soundEnabled = window.__SOUND_ENABLED__ !== false;

  const gaugeNum = document.getElementById('gauge-num');
  const gaugeLabel = document.getElementById('gauge-label');
  const gaugeCmd = document.getElementById('gauge-cmd');
  const needle = document.getElementById('needle');
  const ticker = document.getElementById('ticker');

  const shifterStick = document.getElementById('shifter-stick');
  const shifterKnob = document.getElementById('shifter-knob');
  const gatePlate = document.getElementById('gate-plate');
  const slotsGroup = document.getElementById('slots-group');
  const knobCap = document.getElementById('knob-cap');
  const topLabels = document.getElementById('shifter-labels-top');
  const bottomLabels = document.getElementById('shifter-labels-bottom');

  // Plate layout configurations
  const plateSize = 220;
  const margin = 45;
  const numCols = Math.max(1, Math.ceil(gears.length / 2));
  const colSpacing = numCols > 1 ? (plateSize - margin * 2) / (numCols - 1) : 0;
  
  // Calculate X coordinates for each column
  const colX = [];
  for (let c = 0; c < numCols; c++) {
    colX.push(numCols > 1 ? margin + c * colSpacing : plateSize / 2);
  }

  // Calculate coordinates for each gear
  const gearCoords = gears.map((gear, i) => {
    const col = Math.floor(i / 2);
    const isTop = (i % 2 === 0);
    return {
      x: colX[col],
      y: isTop ? 45 : 175
    };
  });

  // State
  let activeGearIndex = gears.length > 0 ? gears.length - 1 : -1;
  let currentPos = activeGearIndex !== -1 ? { ...gearCoords[activeGearIndex] } : { x: 110, y: 110 };
  let isDragging = false;
  let animId = null;

  // Initialize
  drawSlots();
  drawLabels();
  drawKnobPattern();
  
  // Place the knob and needle in their initial positions
  if (activeGearIndex !== -1) {
    selectGear(activeGearIndex);
  } else {
    updateShifterDOM(110, 110);
  }

  // Ticker initialization
  if (gears.length) {
    const parts = gears.map(g => '<span class="hl">' + escapeHtml(g.command) + '</span> \u2014 ' + escapeHtml(g.label));
    ticker.innerHTML = parts.concat(parts).join('&nbsp;&nbsp;&nbsp;&nbsp;\u2022&nbsp;&nbsp;&nbsp;&nbsp;');
  }

  // --- Dynamic Slot Rendering ---
  function drawSlots() {
    if (!slotsGroup) return;
    slotsGroup.innerHTML = '';
    
    let d = '';
    // Horizontal neutral bar
    if (numCols > 1) {
      d += `M ${colX[0]} 110 L ${colX[numCols-1]} 110 `;
    }
    // Vertical column slots
    for (let c = 0; c < numCols; c++) {
      d += `M ${colX[c]} 45 L ${colX[c]} 175 `;
    }
    
    // Bottom bevel highlight
    const bevel = document.createElementNS("http://www.w3.org/2000/svg", "path");
    bevel.setAttribute("d", d);
    bevel.setAttribute("fill", "none");
    bevel.setAttribute("stroke", "#ffffff");
    bevel.setAttribute("stroke-width", "16");
    bevel.setAttribute("stroke-linecap", "round");
    bevel.setAttribute("opacity", "0.1");
    bevel.setAttribute("transform", "translate(0, 1)");
    slotsGroup.appendChild(bevel);
    
    // Top inner shadow
    const shadow = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shadow.setAttribute("d", d);
    shadow.setAttribute("fill", "none");
    shadow.setAttribute("stroke", "#000000");
    shadow.setAttribute("stroke-width", "16");
    shadow.setAttribute("stroke-linecap", "round");
    shadow.setAttribute("opacity", "0.8");
    shadow.setAttribute("transform", "translate(0, -1)");
    slotsGroup.appendChild(shadow);
    
    // Slot interior trench
    const trench = document.createElementNS("http://www.w3.org/2000/svg", "path");
    trench.setAttribute("d", d);
    trench.setAttribute("fill", "none");
    trench.setAttribute("stroke", "#0c0a09");
    trench.setAttribute("stroke-width", "12");
    trench.setAttribute("stroke-linecap", "round");
    slotsGroup.appendChild(trench);
  }

  // --- Dynamic Labels ---
  function drawLabels() {
    if (!topLabels || !bottomLabels) return;
    topLabels.innerHTML = '';
    bottomLabels.innerHTML = '';
    
    gears.forEach((gear, i) => {
      const col = Math.floor(i / 2);
      const isTop = (i % 2 === 0);
      const x = colX[col];
      
      const div = document.createElement('div');
      div.className = 'label-group';
      div.dataset.index = String(i);
      div.style.left = `${x}px`;
      
      div.innerHTML = `
        <span class="num">${escapeHtml(gear.id)}</span>
        <span class="name">${escapeHtml(gear.label)}</span>
      `;
      
      div.addEventListener('click', () => {
        if (!isDragging) {
          selectGear(i);
        }
      });
      
      if (isTop) {
        topLabels.appendChild(div);
      } else {
        bottomLabels.appendChild(div);
      }
    });
  }

  // --- Dynamic Knob Cap Pattern ---
  function drawKnobPattern() {
    if (!knobCap) return;
    knobCap.innerHTML = '';
    
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 40 40");
    svg.setAttribute("class", "knob-pattern-svg");
    
    const miniMargin = 8;
    const miniAvailWidth = 40 - (miniMargin * 2);
    const miniSpacing = numCols > 1 ? miniAvailWidth / (numCols - 1) : 0;
    
    const miniColX = [];
    for (let c = 0; c < numCols; c++) {
      miniColX.push(numCols > 1 ? miniMargin + c * miniSpacing : 20);
    }
    
    let d = '';
    if (numCols > 1) {
      d += `M ${miniColX[0]} 20 L ${miniColX[numCols-1]} 20 `;
    }
    for (let c = 0; c < numCols; c++) {
      d += `M ${miniColX[c]} 12 L ${miniColX[c]} 28 `;
    }
    
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#282522");
    path.setAttribute("stroke-width", "2.2");
    path.setAttribute("stroke-linecap", "round");
    svg.appendChild(path);
    
    gears.forEach((gear, i) => {
      const col = Math.floor(i / 2);
      const isTop = (i % 2 === 0);
      const x = miniColX[col];
      const y = isTop ? 9 : 35;
      
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", String(x));
      text.setAttribute("y", String(y));
      text.setAttribute("font-size", "7.5");
      text.setAttribute("font-family", "var(--mono)");
      text.setAttribute("font-weight", "900");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("fill", "#282522");
      text.setAttribute("id", `k-text-${i}`);
      text.textContent = gear.id;
      
      svg.appendChild(text);
    });
    
    knobCap.appendChild(svg);
  }

  // --- H-Gate Constraints Solver ---
  function projectPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return { x: x1, y: y1, dist: Math.hypot(px - x1, py - y1) };
    
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    
    return {
      x: projX,
      y: projY,
      dist: Math.hypot(px - projX, py - projY)
    };
  }

  function getClosestGatePoint(mx, my) {
    let closest = { x: 110, y: 110 };
    let minD = Infinity;
    
    // Check neutral line
    if (numCols > 1) {
      const proj = projectPointOnSegment(mx, my, colX[0], 110, colX[numCols-1], 110);
      if (proj.dist < minD) {
        minD = proj.dist;
        closest = { x: proj.x, y: proj.y };
      }
    }
    
    // Check vertical columns
    for (let c = 0; c < numCols; c++) {
      const proj = projectPointOnSegment(mx, my, colX[c], 45, colX[c], 175);
      if (proj.dist < minD) {
        minD = proj.dist;
        closest = { x: proj.x, y: proj.y };
      }
    }
    
    return closest;
  }

  // --- Path Animator for Shifting ---
  function getPath(fromX, fromY, toX, toY) {
    const p = [];
    let cx = fromX;
    let cy = fromY;
    
    // If in the same column and on the same side of neutral, go directly to target.
    // This avoids bouncing back to neutral line when snapping to a gear after dragging.
    if (fromX === toX && (fromY - 110) * (toY - 110) > 0) {
      if (fromY !== toY) {
        p.push({ x: toX, y: toY, label: 'gear' });
      }
      return p;
    }

    if (cy !== 110) {
      cy = 110;
      p.push({ x: cx, y: cy, label: 'neutral' });
    }
    if (cx !== toX) {
      cx = toX;
      p.push({ x: cx, y: cy, label: 'column' });
    }
    if (toY !== 110) {
      cy = toY;
      p.push({ x: cx, y: cy, label: 'gear' });
    }
    return p;
  }

  function animateShifter(targetX, targetY, onComplete) {
    if (animId) {
      cancelAnimationFrame(animId);
    }
    
    const path = getPath(currentPos.x, currentPos.y, targetX, targetY);
    if (path.length === 0) {
      if (onComplete) onComplete();
      return;
    }
    
    let segmentIndex = 0;
    let startX = currentPos.x;
    let startY = currentPos.y;
    let targetSegment = path[0];
    let progress = 0;
    
    if (soundEnabled) playClunk('unslot');
    
    function step() {
      const dx = targetSegment.x - startX;
      const dy = targetSegment.y - startY;
      const dist = Math.hypot(dx, dy);
      
      const velocity = 8.5; // pixels per frame
      const speed = dist > 0 ? velocity / dist : 1;
      
      progress += speed;
      if (progress >= 1) {
        progress = 1;
      }
      
      const x = startX + dx * progress;
      const y = startY + dy * progress;
      
      updateShifterDOM(x, y);
      
      if (progress >= 1) {
        currentPos = { x: targetSegment.x, y: targetSegment.y };
        
        if (soundEnabled) {
          if (targetSegment.label === 'neutral') {
            playClunk('neutral');
          }
        }
        
        segmentIndex++;
        if (segmentIndex < path.length) {
          startX = currentPos.x;
          startY = currentPos.y;
          targetSegment = path[segmentIndex];
          progress = 0;
          animId = requestAnimationFrame(step);
        } else {
          animId = null;
          if (soundEnabled) playClunk('gate');
          if (onComplete) onComplete();
        }
      } else {
        animId = requestAnimationFrame(step);
      }
    }
    
    animId = requestAnimationFrame(step);
  }

  function updateShifterDOM(x, y) {
    // 1. Position the knob
    shifterKnob.style.left = `${x}px`;
    shifterKnob.style.top = `${y}px`;
    
    // 2. Position/rotate the stick
    const dx = x - 110;
    const dy = y - 110;
    const distance = Math.hypot(dx, dy);
    const angle = Math.atan2(dx, -dy) * (180 / Math.PI);
    
    shifterStick.style.height = `${distance}px`;
    shifterStick.style.transform = `translate(-50%, -100%) rotate(${angle}deg)`;
  }

  function highlightKnobText(activeIdx) {
    document.querySelectorAll('.knob-pattern-svg text').forEach((t, idx) => {
      if (idx === activeIdx) {
        t.setAttribute('fill', 'var(--accent)');
      } else {
        t.setAttribute('fill', '#282522');
      }
    });
  }

  // --- Gear Selection Logic ---
  function selectGear(i) {
    const gear = gears[i];
    if (!gear) return;
    
    activeGearIndex = i;
    
    // Highlight labels
    document.querySelectorAll('.label-group').forEach((g, idx) => {
      if (idx === i) {
        g.classList.add('active');
      } else {
        g.classList.remove('active');
      }
    });
    
    // Update gauge readout
    gaugeNum.textContent = gear.id;
    gaugeLabel.textContent = gear.label;
    gaugeCmd.textContent = gear.command;
    
    // Rotate dial needle
    const angle = angleForIndex(i, gears.length);
    needle.setAttribute('transform', `rotate(${angle} 60 65)`);
    
    const targetCoord = gearCoords[i];
    
    if (!isDragging) {
      animateShifter(targetCoord.x, targetCoord.y, () => {
        highlightKnobText(i);
        vscode.postMessage({ command: 'shift', text: gear.command });
      });
    } else {
      highlightKnobText(i);
      currentPos = { x: targetCoord.x, y: targetCoord.y };
      updateShifterDOM(currentPos.x, currentPos.y);
      if (soundEnabled) playClunk('gate');
      vscode.postMessage({ command: 'shift', text: gear.command });
    }
  }

  // --- Drag & Drop Interactivity ---
  shifterKnob.addEventListener('mousedown', (e) => {
    e.preventDefault();
    if (animId) cancelAnimationFrame(animId);
    isDragging = true;
    
    if (soundEnabled) playClunk('unslot');
    
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  });

  function onMouseMove(e) {
    if (!isDragging) return;
    
    const rect = gatePlate.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    
    const constrained = getClosestGatePoint(mx, my);
    updateShifterDOM(constrained.x, constrained.y);
    currentPos = constrained;
  }

  function onMouseUp(e) {
    if (!isDragging) return;
    isDragging = false;
    
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    
    snapToNearestGear();
  }

  // Touch support for touch screens
  shifterKnob.addEventListener('touchstart', (e) => {
    if (e.touches.length === 0) return;
    e.preventDefault();
    if (animId) cancelAnimationFrame(animId);
    isDragging = true;
    
    if (soundEnabled) playClunk('unslot');
    
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
  });

  function onTouchMove(e) {
    if (!isDragging || e.touches.length === 0) return;
    e.preventDefault();
    
    const touch = e.touches[0];
    const rect = gatePlate.getBoundingClientRect();
    const mx = touch.clientX - rect.left;
    const my = touch.clientY - rect.top;
    
    const constrained = getClosestGatePoint(mx, my);
    updateShifterDOM(constrained.x, constrained.y);
    currentPos = constrained;
  }

  function onTouchEnd(e) {
    if (!isDragging) return;
    isDragging = false;
    
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onTouchEnd);
    
    snapToNearestGear();
  }

  function snapToNearestGear() {
    let closestIdx = activeGearIndex;
    let minD = Infinity;
    
    gearCoords.forEach((coord, idx) => {
      const d = Math.hypot(currentPos.x - coord.x, currentPos.y - coord.y);
      if (d < minD) {
        minD = d;
        closestIdx = idx;
      }
    });
    
    // Snap threshold: if close enough to slot endpoint, engage gear. Otherwise, return to active gear.
    if (minD < 32) {
      selectGear(closestIdx);
    } else {
      // Animate returning to active gear position
      const activeCoord = gearCoords[activeGearIndex];
      animateShifter(activeCoord.x, activeCoord.y, () => {
        highlightKnobText(activeGearIndex);
      });
    }
  }

  // --- Audio Synthesis (Web Audio API) ---
  let audioCtx;
  function getCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playClunk(type = 'gate') {
    try {
      const ctx = getCtx();
      const now = ctx.currentTime;

      if (type === 'unslot') {
        // High click sound disengaging the gear
        const click = ctx.createOscillator();
        click.type = 'square';
        click.frequency.setValueAtTime(950, now);
        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.06, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
        
        click.connect(clickGain).connect(ctx.destination);
        click.start(now);
        click.stop(now + 0.015);
      } 
      else if (type === 'neutral') {
        // Light slide/click as it passes through the center neutral track
        const click = ctx.createOscillator();
        click.type = 'triangle';
        click.frequency.setValueAtTime(550, now);
        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.08, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        
        click.connect(clickGain).connect(ctx.destination);
        click.start(now);
        click.stop(now + 0.03);
      } 
      else {
        // Full satisfying mechanical slot-in thunk
        // Layer 1: Metal friction noise
        const bufferSize = Math.floor(ctx.sampleRate * 0.08);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.5);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.value = 850;
        noiseFilter.Q.value = 0.8;

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.4, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        noise.connect(noiseFilter).connect(noiseGain).connect(ctx.destination);

        // Layer 2: Metal casing impact (pitch-drop thunk)
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);

        const oscGain = ctx.createGain();
        oscGain.gain.setValueAtTime(0.5, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        osc.connect(oscGain).connect(ctx.destination);

        // Layer 3: Initial crisp contact latch click
        const click = ctx.createOscillator();
        click.type = 'square';
        click.frequency.setValueAtTime(1100, now);
        
        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.12, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
        
        click.connect(clickGain).connect(ctx.destination);

        noise.start(now);
        noise.stop(now + 0.08);
        osc.start(now);
        osc.stop(now + 0.15);
        click.start(now);
        click.stop(now + 0.02);
      }
    } catch (e) {
      console.warn('GearShift: could not play sound', e);
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function angleForIndex(i, total) {
    if (total <= 1) return 0;
    const t = i / (total - 1);
    return -55 + t * 110;
  }
})();
