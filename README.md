# AR GlamFit Studio - Web-Based Augmented Reality Try-On

An elegant, client-side Augmented Reality (AR) fitting room and makeup trial dashboard built using pure HTML, CSS, JavaScript, and Google's **MediaPipe Face Mesh** machine learning models.

![AR GlamFit Studio Mockup](https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&q=80&w=800) *(Visual representation of virtual cosmetics)*

## ✨ Key Features
- **Sophisticated Sunglasses Engine**: Fits 4 distinct virtual frame models (Aviator, Cat-Eye, Cyberpunk Visor, Retro Round) onto the user's face. Rims and lenses rotate, scale, and adjust in real-time according to face tilt and distance.
- **Precision Lip Color Overlay**: Draws digital lip color (lipstick) using Face Mesh contours. Employs advanced canvas masking (`destination-out`) to cut out the teeth/inner mouth, ensuring natural expressions, and applies an adjustable **specular gloss highlight** over the lip centers.
- **AI Sci-Fi Diagnostic HUD**: Connects 468 3D landmarks into a glowing network visual mapping facial geometry.
- **Cyberpunk Scanner Mode**: Toggles vertical neon scan lasers and telemetry patterns directly across the viewfinder.
- **Camera Selection & Config**: Dynamically detects available webcams, allowing you to swap video sources on the fly.
- **Mirror-Flipped Snapshot Studio**: Click the shutter to capture a photo. Includes a flash overlay animation, authentic shutter noise, and automatically downloads a **mirror-corrected image** (so it matches what you see in the viewport).

## 🧮 Mathematical & Coordinate Landmark Mapping
To achieve seamless tracking without an external 3D WebGL engine, the project maps coordinates from the MediaPipe Face Mesh output directly to a 2D HTML5 Canvas:

1. **Temple-to-Temple Scale & Tilt**:
   - Left Temple Anchor: Landmark `127`
   - Right Temple Anchor: Landmark `356`
   - Midpoint formula: $Center(x, y) = (\frac{X_{127} + X_{356}}{2}, \frac{Y_{127} + Y_{356}}{2})$
   - Angular Tilt: $\theta = \text{atan2}(Y_{356} - Y_{127}, X_{356} - X_{127})$
   - Distance (Scale): $Width = \sqrt{(X_{356} - X_{127})^2 + (Y_{356} - Y_{127})^2}$

2. **Lip Contours Masking**:
   - Outer Lip Outline: `[61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]`
   - Inner Lip Outline: `[78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]`
   - Destination-Out Cut: The inner path is erased from the outer colored shape to avoid coloring the user's teeth.

## 🚀 How to Run Locally
1. Clone or download the repository directory.
2. Double-click the `index.html` file to run it in any modern browser (Chrome, Edge, Safari, Firefox).
3. Allow webcam permission when prompted.
4. Enjoy try-on presets, adjust frame styles, modify colors, or download custom portraits!
