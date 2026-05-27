// Dom Elements
const videoElement = document.querySelector('.input_video');
const canvasElement = document.querySelector('.output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const statusLabel = document.getElementById('statusLabel');
const cameraSelect = document.getElementById('cameraSelect');

// HUD Elements
const hudFps = document.getElementById('hudFps');
const hudLatency = document.getElementById('hudLatency');
const hudCoords = document.getElementById('hudCoords');
const scannerGrid = document.getElementById('scannerGrid');
const scannerLine = document.getElementById('scannerLine');
const shutterFlash = document.getElementById('shutterFlash');
const shutterSound = document.getElementById('shutterSound');

// Floating Action Controls
const compareBtn = document.getElementById('compareBtn');
const snapshotBtn = document.getElementById('snapshotBtn');
const resetBtn = document.getElementById('resetBtn');

// Options Selectors
const toggleMesh = document.getElementById('toggleMesh');
const toggleScanner = document.getElementById('toggleScanner');
const styleOptions = document.querySelectorAll('.style-option');
const frameColorGroup = document.getElementById('frameColorGroup');
const lensConfigGroup = document.getElementById('lensConfigGroup');
const frameSwatches = document.querySelectorAll('#frameColorPalette .color-swatch');
const lensSwatches = document.querySelectorAll('#lensTintPalette .color-swatch');
const lensOpacityInput = document.getElementById('lensOpacity');
const lensOpacityValue = document.getElementById('lensOpacityValue');
const lipstickSwatches = document.querySelectorAll('#lipstickPalette .color-swatch');
const lipstickSliders = document.getElementById('lipstickSliders');
const lipOpacityInput = document.getElementById('lipOpacity');
const lipOpacityValue = document.getElementById('lipOpacityValue');
const lipGlossInput = document.getElementById('lipGloss');
const lipGlossValue = document.getElementById('lipGlossValue');

// AR Application State
let activeSunglassesStyle = 'none'; // 'none', 'aviator', 'cateye', 'cyberpunk', 'round'
let activeFrameColor = '#111111';
let activeLensTint = 'dark'; // 'dark', 'gold', 'cyan-magenta', 'emerald'
let activeLensOpacity = 0.75;
let activeLipColor = 'none'; // hex color code or 'none'
let activeLipOpacity = 0.6;
let activeLipGloss = 0.4;
let showLandmarks = true;
let showScannerHUD = false;
let isComparing = false; // If true, hides all overlays

// Camera variables
let camera = null;
let currentStream = null;
let activeDeviceId = "";

// Performance Monitoring
let lastFrameTime = performance.now();
let frameCount = 0;
let fps = 60;
let latencyHistory = [];

// Landmark connections mapping for HUD
const JAWLINE = [162, 21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127];
const L_EYEBROW = [70, 63, 105, 66, 107];
const R_EYEBROW = [300, 293, 334, 296, 336];
const NOSE_BRIDGE = [168, 6, 197, 195, 5, 4, 1];
const L_EYE = [33, 160, 158, 133, 153, 144];
const R_EYE = [362, 385, 387, 263, 373, 380];

// Lip Indices (Outer and Inner Boundaries)
const OUTER_LIP = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const INNER_LIP = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];

// Initialize UI Interactions & Event Listeners
function initUI() {
    // Sync HUD switches
    toggleMesh.addEventListener('change', (e) => {
        showLandmarks = e.target.checked;
    });

    toggleScanner.addEventListener('change', (e) => {
        showScannerHUD = e.target.checked;
        if (showScannerHUD) {
            scannerGrid.classList.add('active');
            scannerLine.classList.add('active');
        } else {
            scannerGrid.classList.remove('active');
            scannerLine.classList.remove('active');
        }
    });

    // Sunglasses Style selector
    styleOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            styleOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            activeSunglassesStyle = opt.dataset.style;
            
            // Show/Hide relevant controls
            if (activeSunglassesStyle === 'none') {
                frameColorGroup.style.display = 'none';
                lensConfigGroup.style.display = 'none';
            } else {
                frameColorGroup.style.display = 'block';
                lensConfigGroup.style.display = 'block';
            }
        });
    });

    // Frame Swatch Selector
    frameSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            frameSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            activeFrameColor = swatch.dataset.color;
        });
    });

    // Lens Tint Swatch Selector
    lensSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            lensSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            activeLensTint = swatch.dataset.color;
        });
    });

    // Lens Opacity slider
    lensOpacityInput.addEventListener('input', (e) => {
        activeLensOpacity = e.target.value / 100;
        lensOpacityValue.innerText = `${e.target.value}%`;
    });

    // Lipstick Shade Swatch Selector
    lipstickSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            lipstickSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            activeLipColor = swatch.dataset.color;
            
            if (activeLipColor === 'none') {
                lipstickSliders.style.display = 'none';
            } else {
                lipstickSliders.style.display = 'block';
            }
        });
    });

    // Lip sliders
    lipOpacityInput.addEventListener('input', (e) => {
        activeLipOpacity = e.target.value / 100;
        lipOpacityValue.innerText = `${e.target.value}%`;
    });

    lipGlossInput.addEventListener('input', (e) => {
        activeLipGloss = e.target.value / 100;
        lipGlossValue.innerText = `${e.target.value}%`;
    });

    // Compare Action (Press and hold, or click toggle)
    const setCompare = (compareOn) => {
        isComparing = compareOn;
        if (compareOn) {
            compareBtn.classList.add('active');
        } else {
            compareBtn.classList.remove('active');
        }
    };
    compareBtn.addEventListener('mousedown', () => setCompare(true));
    compareBtn.addEventListener('mouseup', () => setCompare(false));
    compareBtn.addEventListener('mouseleave', () => setCompare(false));
    
    // Touch support for Compare
    compareBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        setCompare(true);
    });
    compareBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        setCompare(false);
    });

    // Reset Button
    resetBtn.addEventListener('click', () => {
        // Reset state variables
        activeSunglassesStyle = 'none';
        activeFrameColor = '#111111';
        activeLensTint = 'dark';
        activeLensOpacity = 0.75;
        activeLipColor = 'none';
        activeLipOpacity = 0.6;
        activeLipGloss = 0.4;
        
        // Reset DOM Controls
        styleOptions.forEach(o => o.classList.remove('active'));
        styleOptions[0].classList.add('active'); // None
        
        frameSwatches.forEach(s => s.classList.remove('active'));
        frameSwatches[0].classList.add('active'); // Black
        
        lensSwatches.forEach(s => s.classList.remove('active'));
        lensSwatches[0].classList.add('active'); // Dark
        
        lipstickSwatches.forEach(s => s.classList.remove('active'));
        lipstickSwatches[0].classList.add('active'); // None
        
        lensOpacityInput.value = 75;
        lensOpacityValue.innerText = '75%';
        lipOpacityInput.value = 60;
        lipOpacityValue.innerText = '60%';
        lipGlossInput.value = 40;
        lipGlossValue.innerText = '40%';
        
        frameColorGroup.style.display = 'none';
        lensConfigGroup.style.display = 'none';
        lipstickSliders.style.display = 'none';

        // Play standard sound
        playFuturisticClick();
    });

    // Capture Snapshot Button
    snapshotBtn.addEventListener('click', captureSnapshot);

    // Populate camera selector and start feed
    initCameraSelector();
}

function playFuturisticClick() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1500, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
        console.log("AudioContext blocked or unsupported", e);
    }
}

// Camera Device Enumeration and Startup
async function initCameraSelector() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        
        cameraSelect.innerHTML = '';
        
        if (videoDevices.length === 0) {
            cameraSelect.innerHTML = '<option value="">No camera detected</option>';
            statusLabel.innerText = "No Camera Found";
            return;
        }

        videoDevices.forEach((device, index) => {
            const option = document.createElement('option');
            option.value = device.deviceId;
            option.text = device.label || `Camera ${index + 1}`;
            cameraSelect.appendChild(option);
        });

        // Set default device
        activeDeviceId = videoDevices[0].deviceId;
        cameraSelect.value = activeDeviceId;

        cameraSelect.addEventListener('change', (e) => {
            activeDeviceId = e.target.value;
            restartCamera();
        });

        // Start initial camera
        startCameraStream();
    } catch (err) {
        console.error("Error listing cameras", err);
        statusLabel.innerText = "Camera Access Denied";
    }
}

async function startCameraStream() {
    statusLabel.innerText = "Starting Camera...";
    
    // Stop any existing stream
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
    }

    const constraints = {
        video: {
            deviceId: activeDeviceId ? { exact: activeDeviceId } : undefined,
            width: { ideal: 640 },
            height: { ideal: 480 }
        }
    };

    try {
        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        videoElement.srcObject = currentStream;
        
        // Wait for video metadata to load so size matches
        videoElement.onloadedmetadata = () => {
            videoElement.play();
            
            // Adjust canvas size to match video resolution
            canvasElement.width = videoElement.videoWidth || 640;
            canvasElement.height = videoElement.videoHeight || 480;
            
            // Initialize MediaPipe Camera helper
            if (!camera) {
                camera = new Camera(videoElement, {
                    onFrame: async () => {
                        const startTime = performance.now();
                        await faceMesh.send({ image: videoElement });
                        const duration = performance.now() - startTime;
                        
                        latencyHistory.push(duration);
                        if (latencyHistory.length > 30) latencyHistory.shift();
                        const avgLatency = latencyHistory.reduce((a, b) => a + b, 0) / latencyHistory.length;
                        hudLatency.innerText = `LATENCY: ${Math.round(avgLatency)}ms`;
                    },
                    width: canvasElement.width,
                    height: canvasElement.height
                });
                camera.start();
            }
            statusLabel.innerText = "AR Engine Active";
        };
    } catch (err) {
        console.error("Error accessing camera stream: ", err);
        statusLabel.innerText = "Camera Start Failed";
    }
}

function restartCamera() {
    if (camera) {
        camera.stop();
        camera = null;
    }
    startCameraStream();
}

// MediaPipe Results Processing Loop
function onResults(results) {
    // FPS tracking
    const now = performance.now();
    frameCount++;
    if (now > lastFrameTime + 1000) {
        fps = Math.round((frameCount * 1000) / (now - lastFrameTime));
        hudFps.innerText = `${fps} FPS`;
        frameCount = 0;
        lastFrameTime = now;
    }

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    
    // Draw raw video stream
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

    // If "Compare" mode is active, do not render any overlays
    if (isComparing) {
        canvasCtx.restore();
        return;
    }

    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
        const landmarks = results.multiFaceLandmarks[0];

        // Update Coordinate HUD with Nose Landmark coordinates
        const noseX = landmarks[1].x * canvasElement.width;
        const noseY = landmarks[1].y * canvasElement.height;
        hudCoords.innerText = `X: ${Math.round(noseX)} | Y: ${Math.round(noseY)}`;

        // 1. Draw virtual lipstick (behind sunglasses / overlays)
        if (activeLipColor !== 'none') {
            drawLipstick(canvasCtx, landmarks, OUTER_LIP, INNER_LIP, activeLipColor, activeLipOpacity, activeLipGloss);
        }

        // 2. Draw Eyewear
        if (activeSunglassesStyle !== 'none') {
            drawSunglasses(canvasCtx, landmarks, activeSunglassesStyle, activeFrameColor, activeLensTint, activeLensOpacity);
        }

        // 3. Draw Landmark Mesh if enabled
        if (showLandmarks) {
            drawFacialMesh(canvasCtx, landmarks);
        }
    }

    canvasCtx.restore();
}

// Facial Mesh Drawer
function drawFacialMesh(ctx, landmarks) {
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.22)';
    ctx.lineWidth = 1;

    // Helper to draw connection lines between ordered landmarks
    function drawFeaturePath(indices, closed = false) {
        ctx.beginPath();
        indices.forEach((idx, i) => {
            const pt = landmarks[idx];
            const px = pt.x * canvasElement.width;
            const py = pt.y * canvasElement.height;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        });
        if (closed) ctx.closePath();
        ctx.stroke();
    }

    // Draw lines
    drawFeaturePath(JAWLINE);
    drawFeaturePath(L_EYEBROW);
    drawFeaturePath(R_EYEBROW);
    drawFeaturePath(NOSE_BRIDGE);
    drawFeaturePath(L_EYE, true);
    drawFeaturePath(R_EYE, true);
    drawFeaturePath(OUTER_LIP, true);

    // Draw all 468 landmarks as glowing cyber dots
    ctx.fillStyle = 'rgba(0, 243, 255, 0.65)';
    for (let i = 0; i < landmarks.length; i += 2) { // draw alternate to save overhead
        const pt = landmarks[i];
        ctx.fillRect(pt.x * canvasElement.width - 0.75, pt.y * canvasElement.height - 0.75, 1.5, 1.5);
    }
}

// Lip Shading and Specular Gloss Overlay
function drawLipstick(ctx, landmarks, outerIdx, innerIdx, color, opacity, gloss) {
    ctx.save();

    // 1. Draw outer lip polygon filled with color
    ctx.beginPath();
    outerIdx.forEach((idx, i) => {
        const pt = landmarks[idx];
        const px = pt.x * canvasElement.width;
        const py = pt.y * canvasElement.height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    });
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    ctx.fill();

    // 2. Erase the inner mouth opening to reveal teeth/mouth center
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1.0;
    
    ctx.beginPath();
    innerIdx.forEach((idx, i) => {
        const pt = landmarks[idx];
        const px = pt.x * canvasElement.width;
        const py = pt.y * canvasElement.height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();

    // Restore standard blend mode for additional layers
    ctx.globalCompositeOperation = 'source-over';

    // 3. Apply glossy specular highlight overlay
    if (gloss > 0) {
        // Landmark 14 (inner center bottom lip) and 17 (outer center bottom lip)
        const pt14 = landmarks[14];
        const pt17 = landmarks[17];
        const gx = ((pt14.x + pt17.x) / 2) * canvasElement.width;
        const gy = ((pt14.y + pt17.y) / 2) * canvasElement.height;
        
        // Calculate lip width/scale for gloss size
        const pL = landmarks[61]; // outer corner
        const pR = landmarks[291]; // outer corner
        const dx = (pR.x - pL.x) * canvasElement.width;
        const dy = (pR.y - pL.y) * canvasElement.height;
        const lipWidth = Math.sqrt(dx*dx + dy*dy);

        // Draw radial highlight for shine
        const highlightWidth = lipWidth * 0.25;
        const highlightHeight = highlightWidth * 0.2;
        
        ctx.globalAlpha = gloss * 0.65;
        const gradient = ctx.createRadialGradient(gx, gy, 0, gx, gy, highlightWidth);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
        gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(gx, gy, highlightWidth, highlightHeight, 0, 0, 2 * Math.PI);
        ctx.fill();
    }

    ctx.restore();
}

// Sunglasses Drawer using head tracking landmarks
function drawSunglasses(ctx, landmarks, style, frameColor, lensTint, lensOpacity) {
    // Face anchors: temple left (127), temple right (356)
    const ptL = landmarks[127];
    const ptR = landmarks[356];

    const xL = ptL.x * canvasElement.width;
    const yL = ptL.y * canvasElement.height;
    const xR = ptR.x * canvasElement.width;
    const yR = ptR.y * canvasElement.height;

    // Face rotation and width
    const dx = xR - xL;
    const dy = yR - yL;
    const faceWidth = Math.sqrt(dx * dx + dy * dy);
    const rotationAngle = Math.atan2(dy, dx);

    // Midpoint between temples (eyewear center)
    const midX = (xL + xR) / 2;
    const midY = (yL + yR) / 2;

    ctx.save();
    
    // Position, rotate, and scale canvas context around center
    ctx.translate(midX, midY);
    ctx.rotate(rotationAngle);

    const w = faceWidth * 1.02; // adjusted sunglasses width multiplier
    const h = w * 0.38;          // height factor

    // Draw side temple arms (recessive back lines)
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = w * 0.02;
    ctx.lineCap = 'round';
    
    // Left temple arm
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, 0);
    ctx.lineTo(-w * 0.52, -h * 0.25);
    ctx.stroke();

    // Right temple arm
    ctx.beginPath();
    ctx.moveTo(w * 0.44, 0);
    ctx.lineTo(w * 0.52, -h * 0.25);
    ctx.stroke();

    // Render lenses & frame depending on style selection
    drawEyewearGeometry(ctx, style, w, h, frameColor, lensTint, lensOpacity);

    ctx.restore();
}

function drawEyewearGeometry(ctx, style, w, h, frameColor, lensTint, lensOpacity) {
    // Resolve Lens Fill Gradient
    let lensFill;
    const topY = -h * 0.1;
    const botY = h * 0.6;
    
    if (lensTint === 'dark') {
        lensFill = ctx.createLinearGradient(0, topY, 0, botY);
        lensFill.addColorStop(0, `rgba(15, 15, 20, ${lensOpacity})`);
        lensFill.addColorStop(1, `rgba(40, 40, 45, ${lensOpacity * 0.7})`);
    } else if (lensTint === 'gold') {
        lensFill = ctx.createLinearGradient(0, topY, 0, botY);
        lensFill.addColorStop(0, `rgba(230, 126, 34, ${lensOpacity})`);
        lensFill.addColorStop(0.5, `rgba(241, 196, 15, ${lensOpacity})`);
        lensFill.addColorStop(1, `rgba(243, 156, 18, ${lensOpacity * 0.5})`);
    } else if (lensTint === 'cyan-magenta') {
        lensFill = ctx.createLinearGradient(0, topY, 0, botY);
        lensFill.addColorStop(0, `rgba(0, 243, 255, ${lensOpacity})`);
        lensFill.addColorStop(1, `rgba(255, 0, 127, ${lensOpacity * 0.8})`);
    } else if (lensTint === 'emerald') {
        lensFill = ctx.createLinearGradient(0, topY, 0, botY);
        lensFill.addColorStop(0, `rgba(46, 204, 113, ${lensOpacity})`);
        lensFill.addColorStop(0.6, `rgba(26, 188, 156, ${lensOpacity})`);
        lensFill.addColorStop(1, `rgba(52, 152, 219, ${lensOpacity * 0.6})`);
    }

    const frameWidth = w * 0.025;
    ctx.lineWidth = frameWidth;
    ctx.strokeStyle = frameColor;
    ctx.fillStyle = lensFill;

    if (style === 'aviator') {
        // Left Lens Path
        ctx.beginPath();
        ctx.moveTo(-w * 0.04, -h * 0.1);
        ctx.bezierCurveTo(-w * 0.16, -h * 0.35, -w * 0.42, -h * 0.15, -w * 0.42, h * 0.2);
        ctx.bezierCurveTo(-w * 0.41, h * 0.58, -w * 0.24, h * 0.72, -w * 0.16, h * 0.5);
        ctx.bezierCurveTo(-w * 0.12, h * 0.35, -w * 0.04, h * 0.15, -w * 0.04, -h * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Right Lens Path
        ctx.beginPath();
        ctx.moveTo(w * 0.04, -h * 0.1);
        ctx.bezierCurveTo(w * 0.16, -h * 0.35, w * 0.42, -h * 0.15, w * 0.42, h * 0.2);
        ctx.bezierCurveTo(w * 0.41, h * 0.58, w * 0.24, h * 0.72, w * 0.16, h * 0.5);
        ctx.bezierCurveTo(w * 0.12, h * 0.35, w * 0.04, h * 0.15, w * 0.04, -h * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Aviator Double Bridge Bars
        ctx.lineWidth = w * 0.015;
        ctx.beginPath();
        ctx.moveTo(-w * 0.12, -h * 0.18);
        ctx.lineTo(w * 0.12, -h * 0.18); // top brow bar
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-w * 0.05, 0.02);
        ctx.lineTo(w * 0.05, 0.02);  // nose bar
        ctx.stroke();

    } else if (style === 'cateye') {
        // Sharp Upswept Cat-eye structure
        // Left Lens
        ctx.beginPath();
        ctx.moveTo(-w * 0.04, -h * 0.05);
        ctx.lineTo(-w * 0.44, -h * 0.35); // top outer flick
        ctx.bezierCurveTo(-w * 0.46, h * 0.1, -w * 0.3, h * 0.55, -w * 0.2, h * 0.55);
        ctx.bezierCurveTo(-w * 0.12, h * 0.55, -w * 0.04, h * 0.2, -w * 0.04, -h * 0.05);
        ctx.closePath();
        ctx.fill();
        
        // Thick cat eye outer rims
        ctx.lineWidth = w * 0.05;
        ctx.stroke();

        // Right Lens
        ctx.beginPath();
        ctx.moveTo(w * 0.04, -h * 0.05);
        ctx.lineTo(w * 0.44, -h * 0.35); // top outer flick
        ctx.bezierCurveTo(w * 0.46, h * 0.1, w * 0.3, h * 0.55, w * 0.2, h * 0.55);
        ctx.bezierCurveTo(w * 0.12, h * 0.55, w * 0.04, h * 0.2, w * 0.04, -h * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bridge nosepiece connection
        ctx.lineWidth = w * 0.035;
        ctx.beginPath();
        ctx.moveTo(-w * 0.05, -h * 0.05);
        ctx.quadraticCurveTo(0, -h * 0.1, w * 0.05, -h * 0.05);
        ctx.stroke();

    } else if (style === 'cyberpunk') {
        // Continuous Cyber Visor Shield
        ctx.save();
        
        // Single continuous path spanning both eyes
        ctx.beginPath();
        ctx.moveTo(-w * 0.44, -h * 0.25);
        ctx.lineTo(w * 0.44, -h * 0.25);
        ctx.lineTo(w * 0.41, h * 0.45);
        ctx.lineTo(w * 0.16, h * 0.55);
        ctx.lineTo(w * 0.08, h * 0.2); // nose cutout indentation
        ctx.lineTo(-w * 0.08, h * 0.2);
        ctx.lineTo(-w * 0.16, h * 0.55);
        ctx.lineTo(-w * 0.41, h * 0.45);
        ctx.closePath();
        ctx.fill();

        // Draw futuristic cyber scan glows
        ctx.shadowColor = frameColor;
        ctx.shadowBlur = 15;
        ctx.lineWidth = w * 0.02;
        ctx.strokeStyle = frameColor;
        ctx.stroke();

        // Draw central laser circuit grid
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.moveTo(-w * 0.42, 0);
        ctx.lineTo(w * 0.42, 0);
        ctx.stroke();

        ctx.restore();

    } else if (style === 'round') {
        // Retro John Lennon style circular shapes
        const rRadius = w * 0.17;
        const leftCenterX = -w * 0.21;
        const rightCenterX = w * 0.21;

        // Left Lens
        ctx.beginPath();
        ctx.arc(leftCenterX, 0, rRadius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // Right Lens
        ctx.beginPath();
        ctx.arc(rightCenterX, 0, rRadius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // Metal arched bridge
        ctx.lineWidth = w * 0.015;
        ctx.beginPath();
        ctx.arc(0, -h * 0.08, w * 0.07, Math.PI, 2 * Math.PI);
        ctx.stroke();
    }
}

// Capture Snapshot Studio Flow
function captureSnapshot() {
    // 1. Play Shutter Sound
    try {
        shutterSound.currentTime = 0;
        shutterSound.play().catch(err => console.log("Shutter audio blocked: ", err));
    } catch(e) {}

    // 2. Trigger Flash UI overlay Animation
    shutterFlash.classList.add('flash-active');
    setTimeout(() => {
        shutterFlash.classList.remove('flash-active');
    }, 500);

    // 3. Create Mirror-Corrected Canvas export
    // The main canvas is visually mirrored using CSS scaleX(-1).
    // Exporting via toDataURL() captures the raw unmirrored coordinates.
    // To match what the user sees, we render it onto a temporary flipped canvas!
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvasElement.width;
    exportCanvas.height = canvasElement.height;
    const exportCtx = exportCanvas.getContext('2d');

    // Flip horizontal axis
    exportCtx.translate(exportCanvas.width, 0);
    exportCtx.scale(-1, 1);
    
    // Draw visual output onto the export canvas
    exportCtx.drawImage(canvasElement, 0, 0);

    // 4. Download Trigger
    const imageURL = exportCanvas.toDataURL('image/jpeg', 0.95);
    const downloadLink = document.createElement('a');
    
    const now = new Date();
    const ts = now.toISOString().replace(/[:.]/g, '-');
    downloadLink.download = `GlamFit_AR_${ts}.jpg`;
    downloadLink.href = imageURL;
    
    // Append to body, click, and clean up
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    // Play click confirmation
    playFuturisticClick();
}

// MediaPipe FaceMesh Instance Config
const faceMesh = new FaceMesh({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
    }
});

faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true, // required to get accurate iris and lip coordinates
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
});

faceMesh.onResults(onResults);

// Setup on window load
window.addEventListener('DOMContentLoaded', () => {
    initUI();
});
