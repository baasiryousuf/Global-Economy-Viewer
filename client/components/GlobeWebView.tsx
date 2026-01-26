import React, { useRef, useCallback } from "react";
import { StyleSheet, View, Platform } from "react-native";
import { WebView } from "react-native-webview";
import { useTheme } from "@/hooks/useTheme";
import { countries, Country } from "@/data/countries";

interface GlobeWebViewProps {
  onCountrySelect: (country: Country | null) => void;
  selectedCountryId?: string | null;
}

export function GlobeWebView({ onCountrySelect, selectedCountryId }: GlobeWebViewProps) {
  const { isDark, theme } = useTheme();
  const webViewRef = useRef<WebView>(null);

  const handleMessage = useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "countrySelected") {
        const country = countries.find(c => c.code === data.countryCode);
        onCountrySelect(country || null);
      }
    } catch (e) {
      console.error("Error parsing WebView message:", e);
    }
  }, [onCountrySelect]);

  const countryData = countries.map(c => ({
    code: c.code,
    name: c.name,
    lat: c.lat,
    lng: c.lng,
    gdp: c.gdp,
    perCapita: c.perCapita,
  }));

  const globeHtml = `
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
      background: ${isDark ? '#0A0E14' : '#F5F7FA'}; 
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
  </style>
</head>
<body>
  <div id="globe-container"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/d3@7"></script>
  <script src="https://cdn.jsdelivr.net/npm/topojson-client@3"></script>
  <script>
    const countries = ${JSON.stringify(countryData)};
    const isDark = ${isDark};
    const primaryColor = 0x1E88E5;
    const secondaryColor = 0x43A047;
    const selectedId = ${selectedCountryId ? `"${selectedCountryId}"` : 'null'};
    
    let scene, camera, renderer, globe, markers = [], countryMeshes = [];
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let autoRotate = true;
    let targetRotation = { x: 0, y: 0 };
    let currentRotation = { x: 0, y: 0 };
    
    async function init() {
      const container = document.getElementById('globe-container');
      const width = container.clientWidth;
      const height = container.clientHeight;
      
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
      camera.position.z = 3.5;
      
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(isDark ? 0x0A0E14 : 0xF5F7FA, 1);
      container.appendChild(renderer.domElement);
      
      createGlobe();
      createStars();
      await createCountryBorders();
      createMarkers();
      createAtmosphere();
      
      addEventListeners();
      animate();
    }
    
    function createGlobe() {
      const geometry = new THREE.SphereGeometry(1, 64, 64);
      
      const material = new THREE.MeshPhongMaterial({
        color: isDark ? 0x1A1F29 : 0xE8EAF0,
        shininess: 5,
        transparent: true,
        opacity: 0.95,
      });
      
      globe = new THREE.Mesh(geometry, material);
      scene.add(globe);
      
      const gridGeometry = new THREE.SphereGeometry(1.001, 24, 12);
      const gridMaterial = new THREE.MeshBasicMaterial({
        color: isDark ? 0x2D3542 : 0xD0D4DC,
        wireframe: true,
        transparent: true,
        opacity: 0.15,
      });
      const grid = new THREE.Mesh(gridGeometry, gridMaterial);
      globe.add(grid);
      
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
      scene.add(ambientLight);
      
      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(5, 3, 5);
      scene.add(directionalLight);
      
      const backLight = new THREE.DirectionalLight(0x4477ff, 0.2);
      backLight.position.set(-5, -3, -5);
      scene.add(backLight);
    }
    
    function createStars() {
      if (!isDark) return;
      
      const starsGeometry = new THREE.BufferGeometry();
      const starsMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.02,
        transparent: true,
        opacity: 0.6,
      });
      
      const starsVertices = [];
      for (let i = 0; i < 1000; i++) {
        const x = (Math.random() - 0.5) * 20;
        const y = (Math.random() - 0.5) * 20;
        const z = (Math.random() - 0.5) * 20;
        const dist = Math.sqrt(x*x + y*y + z*z);
        if (dist > 5) {
          starsVertices.push(x, y, z);
        }
      }
      
      starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
      const stars = new THREE.Points(starsGeometry, starsMaterial);
      scene.add(stars);
    }
    
    async function createCountryBorders() {
      try {
        const response = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json');
        const world = await response.json();
        const countries110 = topojson.feature(world, world.objects.countries);
        
        const borderMaterial = new THREE.LineBasicMaterial({
          color: isDark ? 0x4A90D9 : 0x1565C0,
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
      const atmosphereGeometry = new THREE.SphereGeometry(1.15, 64, 64);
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
            float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
            gl_FragColor = vec4(0.12, 0.53, 0.90, 1.0) * intensity;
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
    
    function createMarkers() {
      const maxGdp = Math.max(...countries.map(c => c.gdp));
      
      countries.forEach((country, index) => {
        const position = latLngToVector3(country.lat, country.lng, 1.02);
        
        const size = 0.02 + (country.gdp / maxGdp) * 0.04;
        const geometry = new THREE.SphereGeometry(size, 16, 16);
        
        const isSelected = selectedId === country.code;
        const color = isSelected ? secondaryColor : primaryColor;
        
        const material = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: isSelected ? 1.0 : 0.9,
        });
        
        const marker = new THREE.Mesh(geometry, material);
        marker.position.copy(position);
        marker.userData = { countryCode: country.code, baseSize: size };
        
        globe.add(marker);
        markers.push(marker);
        
        const pulseGeometry = new THREE.RingGeometry(size * 1.3, size * 1.6, 32);
        const pulseMaterial = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
        });
        const pulse = new THREE.Mesh(pulseGeometry, pulseMaterial);
        pulse.position.copy(position);
        pulse.lookAt(new THREE.Vector3(0, 0, 0));
        pulse.userData = { phase: index * 0.2 };
        globe.add(pulse);
        
        const beamGeometry = new THREE.CylinderGeometry(0.002, 0.002, size * 2, 8);
        const beamMaterial = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: 0.5,
        });
        const beam = new THREE.Mesh(beamGeometry, beamMaterial);
        beam.position.copy(position.clone().multiplyScalar(1 + size));
        beam.lookAt(new THREE.Vector3(0, 0, 0));
        beam.rotateX(Math.PI / 2);
        globe.add(beam);
      });
    }
    
    function addEventListeners() {
      const canvas = renderer.domElement;
      
      canvas.addEventListener('touchstart', onTouchStart, { passive: false });
      canvas.addEventListener('touchmove', onTouchMove, { passive: false });
      canvas.addEventListener('touchend', onTouchEnd, { passive: false });
      canvas.addEventListener('mousedown', onMouseDown);
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mouseup', onMouseUp);
      canvas.addEventListener('click', onClick);
      
      window.addEventListener('resize', onResize);
    }
    
    function onTouchStart(e) {
      e.preventDefault();
      if (e.touches.length === 1) {
        isDragging = true;
        autoRotate = false;
        previousMousePosition = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        };
      }
    }
    
    function onTouchMove(e) {
      e.preventDefault();
      if (!isDragging || e.touches.length !== 1) return;
      
      const deltaX = e.touches[0].clientX - previousMousePosition.x;
      const deltaY = e.touches[0].clientY - previousMousePosition.y;
      
      targetRotation.y += deltaX * 0.005;
      targetRotation.x += deltaY * 0.005;
      targetRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotation.x));
      
      previousMousePosition = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    }
    
    function onTouchEnd(e) {
      isDragging = false;
      setTimeout(() => { autoRotate = true; }, 3000);
      
      if (e.changedTouches.length === 1) {
        const touch = e.changedTouches[0];
        checkMarkerClick(touch.clientX, touch.clientY);
      }
    }
    
    function onMouseDown(e) {
      isDragging = true;
      autoRotate = false;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    }
    
    function onMouseMove(e) {
      if (!isDragging) return;
      
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;
      
      targetRotation.y += deltaX * 0.005;
      targetRotation.x += deltaY * 0.005;
      targetRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotation.x));
      
      previousMousePosition = { x: e.clientX, y: e.clientY };
    }
    
    function onMouseUp() {
      isDragging = false;
      setTimeout(() => { autoRotate = true; }, 3000);
    }
    
    function onClick(e) {
      checkMarkerClick(e.clientX, e.clientY);
    }
    
    function checkMarkerClick(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);
      
      const intersects = raycaster.intersectObjects(markers);
      
      if (intersects.length > 0) {
        const countryCode = intersects[0].object.userData.countryCode;
        window.ReactNativeWebView?.postMessage(JSON.stringify({
          type: 'countrySelected',
          countryCode: countryCode
        }));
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
      
      if (autoRotate) {
        targetRotation.y += 0.0008;
      }
      
      currentRotation.x += (targetRotation.x - currentRotation.x) * 0.05;
      currentRotation.y += (targetRotation.y - currentRotation.y) * 0.05;
      
      globe.rotation.x = currentRotation.x;
      globe.rotation.y = currentRotation.y;
      
      const time = Date.now() * 0.001;
      globe.children.forEach((child, i) => {
        if (child.geometry && child.geometry.type === 'RingGeometry') {
          const phase = child.userData.phase || 0;
          const scale = 1 + Math.sin(time * 2 + phase) * 0.3;
          child.scale.set(scale, scale, scale);
          child.material.opacity = 0.4 * (1 - (scale - 1) / 0.3);
        }
      });
      
      renderer.render(scene, camera);
    }
    
    init();
  </script>
</body>
</html>
`;

  if (Platform.OS === "web") {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <iframe
          srcDoc={globeHtml}
          style={{ width: "100%", height: "100%", border: "none" }}
          title="Globe"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <WebView
        ref={webViewRef}
        source={{ html: globeHtml }}
        style={styles.webview}
        scrollEnabled={false}
        bounces={false}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={["*"]}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
