import React, {
  useRef,
  useCallback,
  useImperativeHandle,
  forwardRef,
  useMemo,
} from "react";
import { StyleSheet, View, Platform } from "react-native";
import { WebView } from "react-native-webview";
import { useTheme } from "@/hooks/useTheme";
import { countries, Country } from "@/data/countries";

export interface GlobeWebViewHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  setMetric: (
    payload: { values: Record<string, number>; invert: boolean } | null,
  ) => void;
}

interface GlobeWebViewProps {
  onCountrySelect: (country: Country | null) => void;
  selectedCountryId?: string | null;
  paused?: boolean;
}

export const GlobeWebView = forwardRef<GlobeWebViewHandle, GlobeWebViewProps>(
  ({ onCountrySelect, selectedCountryId, paused = false }, ref) => {
    const { isDark, theme } = useTheme();
    const webViewRef = useRef<WebView>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    // Send a no-arg command name (globePause, globeZoomIn, etc.)
    const sendCommand = useCallback((command: string) => {
      const code = `(function(){ if (window.${command}) window.${command}(); })(); true;`;
      if (Platform.OS === "web") {
        try {
          iframeRef.current?.contentWindow?.postMessage(
            { type: "globeCommand", command },
            "*",
          );
        } catch {}
      } else {
        webViewRef.current?.injectJavaScript(code);
      }
    }, []);

    // Send a command that takes a single JSON-serialisable argument
    const sendCommandWithArg = useCallback((fn: string, arg: unknown) => {
      const serialised = JSON.stringify(arg);
      const code = `(function(){ if (window.${fn}) window.${fn}(${serialised}); })(); true;`;
      if (Platform.OS === "web") {
        try {
          iframeRef.current?.contentWindow?.postMessage(
            { type: "globeCommand", command: fn, arg },
            "*",
          );
        } catch {}
      } else {
        webViewRef.current?.injectJavaScript(code);
      }
    }, []);

    // Pause / resume whenever the prop changes
    React.useEffect(() => {
      sendCommand(paused ? "globePause" : "globeResume");
    }, [paused, sendCommand]);

    // Update selected marker colour without reloading the WebView
    React.useEffect(() => {
      sendCommandWithArg("globeSelectCountry", selectedCountryId ?? null);
    }, [selectedCountryId, sendCommandWithArg]);

    useImperativeHandle(
      ref,
      () => ({
        zoomIn: () => sendCommand("globeZoomIn"),
        zoomOut: () => sendCommand("globeZoomOut"),
        resetZoom: () => sendCommand("globeResetZoom"),
        setMetric: (payload) => sendCommandWithArg("globeSetMetric", payload),
      }),
      [sendCommand, sendCommandWithArg],
    );

    const handleMessage = useCallback(
      (event: any) => {
        try {
          const data = JSON.parse(event.nativeEvent.data);
          if (data.type === "countrySelected") {
            const country = countries.find((c) => c.code === data.countryCode);
            onCountrySelect(country || null);
          }
        } catch (e) {
          console.error("Error parsing WebView message:", e);
        }
      },
      [onCountrySelect],
    );

    const countryData = countries.map((c) => ({
      code: c.code,
      name: c.name,
      lat: c.lat,
      lng: c.lng,
      gdp: c.gdp,
      perCapita: c.perCapita,
    }));

    // NOTE: neither selectedCountryId nor isDark are baked into this string.
    // Doing so would cause a full WebView reload (re-downloading Three.js +
    // D3 + TopoJSON from CDN) on every country tap or theme change. Both are
    // applied imperatively via injectJavaScript / postMessage after load.
    // The empty deps array keeps the HTML stable for the lifetime of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const globeHtml = useMemo(
      () => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { 
      width: 100%; 
      height: 100%; 
      overflow: hidden; 
      background: transparent; 
      touch-action: none;
    }
    #globe-container { 
      width: 100%; 
      height: 100%; 
      display: flex;
      align-items: center;
      justify-content: center;
    }
    canvas { 
      display: block; 
      touch-action: none;
    }
    #loading {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: ${isDark ? "#4A90D9" : "#1565C0"};
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 14px;
      text-align: center;
    }
    .spinner {
      width: 40px;
      height: 40px;
      border: 3px solid ${isDark ? "#1A1F29" : "#E0E0E0"};
      border-top: 3px solid ${isDark ? "#4A90D9" : "#1565C0"};
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 12px;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    #globe-fallback {
      display: none;
      position: absolute;
      inset: 0;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      padding: 32px;
      text-align: center;
      color: ${isDark ? "#E8EAF0" : "#0F1419"};
      font-family: system-ui, -apple-system, sans-serif;
    }
    .fallback-globe {
      position: relative;
      width: 188px;
      height: 188px;
      margin-bottom: 26px;
      overflow: hidden;
      border-radius: 50%;
      background:
        radial-gradient(circle at 34% 28%, rgba(114, 202, 255, 0.95) 0 3%, rgba(67, 160, 71, 0.9) 4% 9%, transparent 10%),
        radial-gradient(circle at 68% 58%, rgba(57, 157, 232, 0.8) 0 4%, rgba(46, 125, 50, 0.78) 5% 13%, transparent 14%),
        radial-gradient(circle at 50% 42%, #1669ad 0%, #0b2d55 56%, #061326 100%);
      box-shadow:
        inset -24px -18px 36px rgba(0, 0, 0, 0.48),
        inset 14px 10px 26px rgba(111, 205, 255, 0.22),
        0 0 0 1px rgba(116, 193, 255, 0.34),
        0 18px 44px rgba(21, 101, 192, 0.24);
    }
    .fallback-globe::before {
      content: "";
      position: absolute;
      inset: -18%;
      background:
        repeating-linear-gradient(90deg, transparent 0 27px, rgba(135, 211, 255, 0.26) 28px 29px, transparent 30px 56px),
        repeating-linear-gradient(0deg, transparent 0 27px, rgba(135, 211, 255, 0.2) 28px 29px, transparent 30px 56px);
      border-radius: 50%;
      transform: rotate(-18deg) skewX(-8deg);
      opacity: 0.7;
    }
    .fallback-globe::after {
      content: "";
      position: absolute;
      inset: 8px;
      border: 1px solid rgba(167, 224, 255, 0.26);
      border-radius: 50%;
      box-shadow: inset 10px 0 18px rgba(116, 193, 255, 0.12);
    }
    .fallback-kicker {
      margin-bottom: 8px;
      color: ${isDark ? "#72CAFF" : "#1565C0"};
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1.8px;
    }
    .fallback-title {
      margin-bottom: 8px;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.2px;
    }
    .fallback-message {
      max-width: 270px;
      color: ${isDark ? "#9BA3B4" : "#5C6370"};
      font-size: 13px;
      line-height: 19px;
    }
    #tooltip {
      position: absolute;
      pointer-events: none;
      background: ${isDark ? "rgba(26,31,41,0.95)" : "rgba(255,255,255,0.95)"};
      color: ${isDark ? "#E8EAF0" : "#0F1419"};
      padding: 6px 12px;
      border-radius: 14px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      transform: translate(-50%, -130%);
      opacity: 0;
      transition: opacity 0.18s ease-out;
      border: 1px solid ${isDark ? "rgba(74,144,217,0.4)" : "rgba(21,101,192,0.3)"};
      box-shadow: 0 4px 16px rgba(0,0,0,0.25);
      z-index: 10;
    }
    #tooltip.visible { opacity: 1; }
  </style>
</head>
<body>
  <div id="globe-container">
    <div id="loading">
      <div class="spinner"></div>
      Loading Earth...
    </div>
    <div id="globe-fallback" aria-live="polite">
      <div class="fallback-globe"></div>
      <div class="fallback-kicker">GLOBAL ECONOMY</div>
      <div class="fallback-title">Explore the world economy</div>
      <div class="fallback-message">Interactive globe graphics are unavailable in this preview. Use Countries or Markets to browse the data.</div>
    </div>
  </div>
  <div id="tooltip"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/d3@7"></script>
  <script src="https://cdn.jsdelivr.net/npm/topojson-client@3"></script>
  <script>
    const countries = ${JSON.stringify(countryData)};
    const isDark = ${isDark};
    const primaryColor = 0x1E88E5;
    const secondaryColor = 0x43A047;

    let scene, camera, renderer, globe, markers = [], labels = [], clouds;
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let isPaused = false;
    let autoRotate = true;
    let targetRotation = { x: 0, y: 0 };
    let currentRotation = { x: 0, y: 0 };
    let targetRoll = 23.5 * (Math.PI / 180);
    let currentRoll = targetRoll;

    const MIN_ZOOM = 1.6;
    const MAX_ZOOM = 6.0;
    const DEFAULT_ZOOM = 3.5;
    let targetZoom = DEFAULT_ZOOM;
    let currentZoom = DEFAULT_ZOOM;

    let pinchStartDistance = 0;
    let pinchStartZoom = DEFAULT_ZOOM;
    let previousTouchCenter = { x: 0, y: 0 };
    let previousTouchAngle = 0;
    let touchMoved = false;
    let touchStartTime = 0;
    let touchStartPos = { x: 0, y: 0 };

    const textureLoader = new THREE.TextureLoader();
    let texturesLoaded = 0;
    const totalTextures = 3;

    function hideLoading() {
      const loading = document.getElementById('loading');
      if (loading) loading.style.display = 'none';
    }

    function showFallback() {
      hideLoading();
      const fallback = document.getElementById('globe-fallback');
      if (fallback) fallback.style.display = 'flex';
    }

    function supportsWebGL() {
      try {
        const canvas = document.createElement('canvas');
        return Boolean(
          window.WebGLRenderingContext &&
          (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
        );
      } catch {
        return false;
      }
    }

    function onTextureLoad() {
      texturesLoaded++;
      if (texturesLoaded >= totalTextures) {
        hideLoading();
      }
    }

    async function init() {
      const container = document.getElementById('globe-container');
      const width = container.clientWidth;
      const height = container.clientHeight;

      if (!supportsWebGL()) {
        showFallback();
        return;
      }

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
      camera.position.z = DEFAULT_ZOOM;

      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        showFallback();
        return;
      }
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);
      container.appendChild(renderer.domElement);

      await createEarth();
      createStars();
      await createCountryBorders();
      createMarkers();
      createLabels();
      createAtmosphere();

      addEventListeners();
      animate();
    }

    async function createEarth() {
      const geometry = new THREE.SphereGeometry(1, 64, 64);

      const earthTexture = textureLoader.load(
        'https://unpkg.com/three-globe@2.31.1/example/img/earth-blue-marble.jpg',
        onTextureLoad,
        undefined,
        () => {
          textureLoader.load(
            'https://eoimages.gsfc.nasa.gov/images/imagerecords/74000/74393/world.200412.3x5400x2700.jpg',
            onTextureLoad
          );
        }
      );

      const bumpTexture = textureLoader.load(
        'https://unpkg.com/three-globe@2.31.1/example/img/earth-topology.png',
        onTextureLoad,
        undefined,
        onTextureLoad
      );

      const specTexture = textureLoader.load(
        'https://unpkg.com/three-globe@2.31.1/example/img/earth-water.png',
        onTextureLoad,
        undefined,
        onTextureLoad
      );

      const material = new THREE.MeshPhongMaterial({
        map: earthTexture,
        bumpMap: bumpTexture,
        bumpScale: 0.05,
        specularMap: specTexture,
        specular: new THREE.Color(0x6699cc),
        shininess: 35,
      });

      globe = new THREE.Mesh(geometry, material);
      // Earth's axial tilt — makes auto-rotation look much more realistic
      globe.rotation.z = 23.5 * (Math.PI / 180);
      scene.add(globe);

      const cloudGeometry = new THREE.SphereGeometry(1.014, 64, 64);
      const cloudTexture = textureLoader.load(
        'https://unpkg.com/three-globe@2.31.1/example/img/earth-clouds.png',
        () => {},
        undefined,
        () => {}
      );
      const cloudMaterial = new THREE.MeshPhongMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      clouds = new THREE.Mesh(cloudGeometry, cloudMaterial);
      globe.add(clouds);

      const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
      scene.add(ambientLight);
    }

    function createStars() {
      if (!isDark) return;

      // Two layers: dense small stars + sparse bright ones
      const layers = [
        { count: 3500, minR: 8,  maxR: 50, size: 0.012, opacity: 0.75 },
        { count: 400,  minR: 8,  maxR: 40, size: 0.028, opacity: 0.95 },
      ];

      layers.forEach(({ count, minR, maxR, size, opacity }) => {
        const geo = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        for (let i = 0; i < count; i++) {
          // Uniform sphere distribution
          const theta = Math.random() * 2 * Math.PI;
          const phi   = Math.acos(2 * Math.random() - 1);
          const r     = minR + Math.random() * (maxR - minR);
          positions.push(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi)
          );
          // Slight color variation: white / warm / cool
          const t = Math.random();
          if (t < 0.15)      colors.push(0.8, 0.85, 1.0); // cool blue-white
          else if (t < 0.25) colors.push(1.0, 0.95, 0.8); // warm yellow-white
          else               colors.push(1.0, 1.0, 1.0);  // pure white
        }
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('color',    new THREE.Float32BufferAttribute(colors, 3));

        const mat = new THREE.PointsMaterial({
          vertexColors: true,
          size,
          sizeAttenuation: true,
          transparent: true,
          opacity,
        });
        scene.add(new THREE.Points(geo, mat));
      });
    }

    async function createCountryBorders() {
      try {
        const response = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json');
        const world = await response.json();
        const countries110 = topojson.feature(world, world.objects.countries);

        const borderMaterial = new THREE.LineBasicMaterial({
          color: isDark ? 0x5BA8F5 : 0x1976D2,
          transparent: true,
          opacity: 0.6,
          linewidth: 1,
        });

        countries110.features.forEach(feature => {
          if (feature.geometry.type === 'Polygon') {
            createCountryBorder(feature.geometry.coordinates, borderMaterial);
          } else if (feature.geometry.type === 'MultiPolygon') {
            feature.geometry.coordinates.forEach(polygon => {
              createCountryBorder(polygon, borderMaterial);
            });
          }
        });
      } catch (e) {
        console.error('Failed to load country borders:', e);
      }
    }

    function createCountryBorder(coordinates, material) {
      coordinates.forEach(ring => {
        const points = [];
        ring.forEach(coord => {
          const [lng, lat] = coord;
          const pos = latLngToVector3(lat, lng, 1.003);
          points.push(pos);
        });

        if (points.length > 1) {
          const geometry = new THREE.BufferGeometry().setFromPoints(points);
          const line = new THREE.Line(geometry, material);
          globe.add(line);
        }
      });
    }

    function createAtmosphere() {
      const atmosphereGeometry = new THREE.SphereGeometry(1.12, 64, 64);
      const atmosphereMaterial = new THREE.ShaderMaterial({
        vertexShader: \`
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        \`,
        fragmentShader: \`
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.6 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
            gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity;
          }
        \`,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
      });

      const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
      scene.add(atmosphere);
    }

    function latLngToVector3(lat, lng, radius) {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lng + 180) * (Math.PI / 180);

      return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
      );
    }

    // Soft glow canvas for markers
    function makeGlowTexture() {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0,   'rgba(100,180,255,0.9)');
      g.addColorStop(0.35,'rgba(30,136,229,0.5)');
      g.addColorStop(1,   'rgba(30,136,229,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    }
    const glowTexture = makeGlowTexture();

    function createMarkers() {
      const maxGdp = Math.max(...countries.map(c => c.gdp));

      countries.forEach((country, index) => {
        const position = latLngToVector3(country.lat, country.lng, 1.02);
        const size = 0.016 + (country.gdp / maxGdp) * 0.030;

        // Core dot — bright solid sphere
        const geometry = new THREE.SphereGeometry(size, 16, 16);
        const material = new THREE.MeshBasicMaterial({
          color: 0x64B4FF,
          transparent: true,
          opacity: 1.0,
        });
        const marker = new THREE.Mesh(geometry, material);
        marker.position.copy(position);
        marker.userData = { countryCode: country.code, countryName: country.name, baseSize: size };
        globe.add(marker);
        markers.push(marker);

        // Soft glow halo behind the dot (additive sprite)
        const glowMat = new THREE.SpriteMaterial({
          map: glowTexture,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.7,
          depthWrite: false,
        });
        const glow = new THREE.Sprite(glowMat);
        glow.position.copy(position);
        const gs = size * 8;
        glow.scale.set(gs, gs, 1);
        globe.add(glow);

        // Pulsing ring
        const pulseGeometry = new THREE.RingGeometry(size * 1.4, size * 1.75, 32);
        const pulseMaterial = new THREE.MeshBasicMaterial({
          color: 0x1E88E5,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        });
        const pulse = new THREE.Mesh(pulseGeometry, pulseMaterial);
        pulse.position.copy(position);
        pulse.lookAt(new THREE.Vector3(0, 0, 0));
        pulse.userData = { phase: index * 0.37 };
        globe.add(pulse);
      });
    }

    function createTextSprite(text) {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const fontSize = 15;
      const px = 9, py = 4;

      ctx.font = \`500 \${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif\`;
      const textW = ctx.measureText(text).width;
      canvas.width = Math.ceil(textW + px * 2);
      canvas.height = Math.ceil(fontSize + py * 2);

      // Re-set font after canvas resize (resets context state)
      ctx.font = \`500 \${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif\`;

      // Pill background
      const r = canvas.height / 2;
      const bg = isDark ? 'rgba(10,14,20,0.78)' : 'rgba(255,255,255,0.82)';
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(canvas.width - r, 0);
      ctx.arcTo(canvas.width, 0, canvas.width, r, r);
      ctx.arcTo(canvas.width, canvas.height, canvas.width - r, canvas.height, r);
      ctx.lineTo(r, canvas.height);
      ctx.arcTo(0, canvas.height, 0, canvas.height - r, r);
      ctx.arcTo(0, 0, r, 0, r);
      ctx.closePath();
      ctx.fillStyle = bg;
      ctx.fill();

      // Subtle border
      ctx.strokeStyle = isDark ? 'rgba(74,144,217,0.45)' : 'rgba(30,136,229,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Text
      ctx.fillStyle = isDark ? 'rgba(232,234,240,0.96)' : 'rgba(10,14,20,0.92)';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, px, canvas.height / 2);

      const texture = new THREE.CanvasTexture(canvas);
      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(material);
      // Base world-space size — kept constant; we'll scale each frame with zoom
      const baseH = 0.055;
      const baseW = baseH * (canvas.width / canvas.height);
      sprite.scale.set(baseW, baseH, 1);
      sprite.userData = { baseW, baseH };
      return sprite;
    }

    function createLabels() {
      countries.forEach(country => {
        // Position labels slightly above the marker radius
        const position = latLngToVector3(country.lat, country.lng, 1.20);
        const sprite = createTextSprite(country.name);
        sprite.position.copy(position);
        sprite.userData.countryCode = country.code;
        globe.add(sprite);
        labels.push(sprite);
      });
    }

    // Reusable vectors to avoid per-frame allocations
    const _worldPos = new THREE.Vector3();
    const _camDir = new THREE.Vector3();

    // Update the selected marker colour imperatively — no reload needed
    window.globeSelectCountry = function(code) {
      markers.forEach(m => {
        const isSelected = code !== null && m.userData.countryCode === code;
        m.material.color.setHex(isSelected ? 0x66FF99 : 0x64B4FF);
        m.material.opacity = 1.0;
      });
    };

    window.globeSetMetric = function(payload) {
      if (!payload || !payload.values) {
        markers.forEach(m => { m.material.color.setHex(0x64B4FF); m.material.opacity = 1.0; });
        return;
      }
      var values = payload.values;
      var invert = !!payload.invert;
      var rawVals = Object.values(values).filter(function(v) { return isFinite(v); });
      if (rawVals.length === 0) return;
      var min = Math.min.apply(null, rawVals);
      var max = Math.max.apply(null, rawVals);
      var range = max - min || 1;
      markers.forEach(function(m) {
        var code = m.userData.countryCode;
        var raw = values[code];
        if (raw === undefined || !isFinite(raw)) {
          m.material.color.setHex(0x3A4556);
          m.material.opacity = 0.42;
          return;
        }
        var t = (raw - min) / range;
        var r, g, b;
        if (invert) {
          r = Math.round(55 + t * 200);
          g = Math.round(185 - t * 135);
          b = 70;
        } else {
          r = 50;
          g = Math.round(50 + t * 185);
          b = Math.round(245 - t * 195);
        }
        m.material.color.setRGB(r/255, g/255, b/255);
        m.material.opacity = 0.82 + t * 0.18;
      });
    };

    function addEventListeners() {
      const canvas = renderer.domElement;

      canvas.addEventListener('touchstart', onTouchStart, { passive: false });
      canvas.addEventListener('touchmove', onTouchMove, { passive: false });
      canvas.addEventListener('touchend', onTouchEnd, { passive: false });
      canvas.addEventListener('mousedown', onMouseDown);
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mouseup', onMouseUp);
      canvas.addEventListener('click', onClick);
      canvas.addEventListener('wheel', onWheel, { passive: false });

      window.addEventListener('resize', onResize);
      window.addEventListener('message', onWindowMessage);
    }

    function onWindowMessage(e) {
      if (!e || !e.data || e.data.type !== 'globeCommand') return;
      const { command, arg } = e.data;
      if (command === 'globeSelectCountry') {
        window.globeSelectCountry(typeof arg !== 'undefined' ? arg : null);
      } else if (command === 'globeSetMetric') {
        window.globeSetMetric(typeof arg !== 'undefined' ? arg : null);
      } else {
        const fn = window[command];
        if (typeof fn === 'function') fn();
      }
    }

    function clampZoom(z) {
      return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
    }

    function setZoom(z) {
      targetZoom = clampZoom(z);
      autoRotate = false;
      clearTimeout(window._autoRotateTimer);
      window._autoRotateTimer = setTimeout(() => {
        if (!isPaused) autoRotate = true;
      }, 3000);
    }

    window.globeZoomIn = function() { setZoom(targetZoom * 0.75); };
    window.globeZoomOut = function() { setZoom(targetZoom * 1.33); };
    window.globeResetZoom = function() { setZoom(DEFAULT_ZOOM); };

    window.globePause = function() {
      isPaused = true;
      autoRotate = false;
      isDragging = false;
      pinchStartDistance = 0;
      clearTimeout(window._autoRotateTimer);
      targetRotation.x = currentRotation.x;
      targetRotation.y = currentRotation.y;
      targetRoll = currentRoll;
    };

    window.globeResume = function() {
      isPaused = false;
      clearTimeout(window._autoRotateTimer);
      window._autoRotateTimer = setTimeout(() => { autoRotate = true; }, 800);
    };

    function distance(t1, t2) {
      const dx = t1.clientX - t2.clientX;
      const dy = t1.clientY - t2.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    function getTouchCenter(t1, t2) {
      return {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
    }

    function getTouchAngle(t1, t2) {
      return Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX);
    }

    function normalizeAngleDelta(angle) {
      while (angle > Math.PI) angle -= Math.PI * 2;
      while (angle < -Math.PI) angle += Math.PI * 2;
      return angle;
    }

    function beginTwoFingerGesture(touches) {
      const first = touches[0];
      const second = touches[1];
      isDragging = true;
      autoRotate = false;
      touchMoved = true;
      pinchStartDistance = distance(first, second);
      pinchStartZoom = targetZoom;
      previousTouchCenter = getTouchCenter(first, second);
      previousTouchAngle = getTouchAngle(first, second);
    }

    function onTouchStart(e) {
      e.preventDefault();
      hideTooltip();

      if (e.touches.length === 1) {
        isDragging = true;
        autoRotate = false;
        touchMoved = false;
        touchStartTime = Date.now();
        touchStartPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length >= 2) {
        beginTwoFingerGesture(e.touches);
      }
    }

    function onTouchMove(e) {
      e.preventDefault();

      if (e.touches.length >= 2 && pinchStartDistance > 0) {
        const first = e.touches[0];
        const second = e.touches[1];
        const newDist = distance(first, second);
        const ratio = pinchStartDistance / newDist;
        targetZoom = clampZoom(pinchStartZoom * ratio);
        const center = getTouchCenter(first, second);
        const sens = 0.005 * (currentZoom / DEFAULT_ZOOM);
        targetRotation.y += (center.x - previousTouchCenter.x) * sens;
        targetRotation.x += (center.y - previousTouchCenter.y) * sens;
        targetRotation.x = Math.max(
          -Math.PI / 2,
          Math.min(Math.PI / 2, targetRotation.x),
        );
        const angle = getTouchAngle(first, second);
        targetRoll += normalizeAngleDelta(angle - previousTouchAngle);
        previousTouchCenter = center;
        previousTouchAngle = angle;
        touchMoved = true;
        return;
      }

      if (!isDragging || e.touches.length !== 1) return;

      const deltaX = e.touches[0].clientX - previousMousePosition.x;
      const deltaY = e.touches[0].clientY - previousMousePosition.y;

      const totalDx = e.touches[0].clientX - touchStartPos.x;
      const totalDy = e.touches[0].clientY - touchStartPos.y;
      if (Math.sqrt(totalDx * totalDx + totalDy * totalDy) > 5) {
        touchMoved = true;
      }

      const sens = 0.005 * (currentZoom / DEFAULT_ZOOM);
      targetRotation.y += deltaX * sens;
      targetRotation.x += deltaY * sens;
      targetRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotation.x));

      previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }

    function onTouchEnd(e) {
      if (e.touches.length >= 2) {
        beginTwoFingerGesture(e.touches);
        return;
      }

      if (e.touches.length === 1) {
        const remainingTouch = e.touches[0];
        isDragging = true;
        autoRotate = false;
        touchMoved = true;
        pinchStartDistance = 0;
        previousMousePosition = {
          x: remainingTouch.clientX,
          y: remainingTouch.clientY,
        };
        touchStartPos = {
          x: remainingTouch.clientX,
          y: remainingTouch.clientY,
        };
        return;
      }

      isDragging = false;
      pinchStartDistance = 0;
      clearTimeout(window._autoRotateTimer);
      window._autoRotateTimer = setTimeout(() => {
        if (!isPaused) autoRotate = true;
      }, 3000);

      if (e.changedTouches.length === 1 && !touchMoved && Date.now() - touchStartTime < 400) {
        const touch = e.changedTouches[0];
        checkMarkerClick(touch.clientX, touch.clientY);
      }
    }

    function onMouseDown(e) {
      isDragging = true;
      autoRotate = false;
      touchMoved = false;
      touchStartPos = { x: e.clientX, y: e.clientY };
      previousMousePosition = { x: e.clientX, y: e.clientY };
      hideTooltip();
    }

    function onMouseMove(e) {
      if (isDragging) {
        const deltaX = e.clientX - previousMousePosition.x;
        const deltaY = e.clientY - previousMousePosition.y;

        const totalDx = e.clientX - touchStartPos.x;
        const totalDy = e.clientY - touchStartPos.y;
        if (Math.sqrt(totalDx * totalDx + totalDy * totalDy) > 5) {
          touchMoved = true;
        }

        const sens = 0.005 * (currentZoom / DEFAULT_ZOOM);
        targetRotation.y += deltaX * sens;
        targetRotation.x += deltaY * sens;
        targetRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotation.x));

        previousMousePosition = { x: e.clientX, y: e.clientY };
      } else {
        showHoverTooltip(e.clientX, e.clientY);
      }
    }

    function onMouseUp() {
      isDragging = false;
      clearTimeout(window._autoRotateTimer);
      window._autoRotateTimer = setTimeout(() => {
        if (!isPaused) autoRotate = true;
      }, 3000);
    }

    function onClick(e) {
      if (touchMoved) return;
      checkMarkerClick(e.clientX, e.clientY);
    }

    function onWheel(e) {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.1 : 0.9;
      setZoom(targetZoom * factor);
    }

    function getMarkerAtPoint(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);
      const visibleLabels = labels.filter(l => l.visible);
      const intersects = raycaster.intersectObjects([...markers, ...visibleLabels]);
      return intersects.length > 0 ? intersects[0].object : null;
    }

    function showHoverTooltip(clientX, clientY) {
      const marker = getMarkerAtPoint(clientX, clientY);
      const tooltip = document.getElementById('tooltip');
      if (!tooltip) return;
      if (marker) {
        tooltip.textContent = marker.userData.countryName;
        tooltip.style.left = clientX + 'px';
        tooltip.style.top = clientY + 'px';
        tooltip.classList.add('visible');
        document.body.style.cursor = 'pointer';
      } else {
        hideTooltip();
        document.body.style.cursor = 'grab';
      }
    }

    function hideTooltip() {
      const tooltip = document.getElementById('tooltip');
      if (tooltip) tooltip.classList.remove('visible');
    }

    function checkMarkerClick(clientX, clientY) {
      const marker = getMarkerAtPoint(clientX, clientY);
      if (marker) {
        const countryCode = marker.userData.countryCode;
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'countrySelected',
            countryCode: countryCode
          }));
        } else if (window.parent) {
          window.parent.postMessage({
            type: 'countrySelected',
            countryCode: countryCode
          }, '*');
        }
      }
    }

    function onResize() {
      const container = document.getElementById('globe-container');
      const width = container.clientWidth;
      const height = container.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }

    function animate() {
      requestAnimationFrame(animate);

      if (autoRotate && !isPaused && !isDragging) {
        targetRotation.y += 0.0004;
      }

      if (isPaused && !isDragging) {
        targetRotation.x = currentRotation.x;
        targetRotation.y = currentRotation.y;
        targetRoll = currentRoll;
      } else {
        currentRotation.x += (targetRotation.x - currentRotation.x) * 0.05;
        currentRotation.y += (targetRotation.y - currentRotation.y) * 0.05;
        currentRoll += (targetRoll - currentRoll) * 0.05;
      }

      currentZoom += (targetZoom - currentZoom) * 0.1;
      camera.position.z = currentZoom;

      globe.rotation.x = currentRotation.x;
      globe.rotation.y = currentRotation.y;
      globe.rotation.z = currentRoll;

      if (clouds && !isPaused) {
        clouds.rotation.y += 0.0002;
      }

      const time = Date.now() * 0.001;
      globe.children.forEach((child) => {
        if (child.geometry && child.geometry.type === 'RingGeometry') {
          const phase = child.userData.phase || 0;
          const scale = 1 + Math.sin(time * 2 + phase) * 0.3;
          child.scale.set(scale, scale, scale);
          child.material.opacity = 0.35 * (1 - (scale - 1) / 0.3);
        }
      });

      // Update label visibility and scale every frame
      _camDir.copy(camera.position).normalize();
      const zoomFactor = currentZoom / DEFAULT_ZOOM;
      labels.forEach(label => {
        label.getWorldPosition(_worldPos);
        // dot > 0  → label is on the front hemisphere
        const dot = _worldPos.clone().normalize().dot(_camDir);
        if (dot < 0.08) {
          label.visible = false;
          return;
        }
        label.visible = true;
        // Scale sprite so it keeps a roughly constant screen size as you zoom
        const s = zoomFactor;
        const { baseW, baseH } = label.userData;
        label.scale.set(baseW * s, baseH * s, 1);
        // Fade edges of the globe softly
        label.material.opacity = Math.min(1, (dot - 0.08) / 0.15);
      });

      renderer.render(scene, camera);
    }

    init();
  </script>
</body>
</html>
`,
      [],
    );

    if (Platform.OS === "web") {
      return (
        <View
          style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
        >
          <iframe
            ref={iframeRef}
            srcDoc={globeHtml}
            style={{ width: "100%", height: "100%", border: "none" }}
            title="Globe"
            onLoad={() => {
              const w = iframeRef.current?.contentWindow;
              if (!w) return;
              window.addEventListener("message", (e: MessageEvent) => {
                if (e.source === w && e.data?.type === "countrySelected") {
                  const country = countries.find(
                    (c) => c.code === e.data.countryCode,
                  );
                  onCountrySelect(country || null);
                }
              });
              // Re-apply state after load
              setTimeout(() => {
                sendCommand(paused ? "globePause" : "globeResume");
              }, 100);
            }}
          />
        </View>
      );
    }

    return (
      <View
        style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      >
        <WebView
          ref={webViewRef}
          source={{ html: globeHtml }}
          style={styles.webview}
          scrollEnabled={false}
          bounces={false}
          onMessage={handleMessage}
          onLoadEnd={() => {
            // Re-apply pause state once WebView is ready
            setTimeout(
              () => sendCommand(paused ? "globePause" : "globeResume"),
              100,
            );
          }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          originWhitelist={["*"]}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
        />
      </View>
    );
  },
);

GlobeWebView.displayName = "GlobeWebView";

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
