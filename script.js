
// ============================================================
// PAGE NAVIGATION
// ============================================================
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  window.scrollTo(0, 0);
  if (name === 'howfar') renderCityGrid();
}
function toggleMenu() {
  document.getElementById('navLinks').classList.toggle('open');
}

// ============================================================
// DISTANCE CALCULATOR
// ============================================================
let currentMode = 'walk';
function setMode(mode, btn) {
  currentMode = mode;
  document.querySelectorAll('.toggle-group button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const origin = document.getElementById('origin');
  const dest = document.getElementById('destination');
  if (mode === 'flight') { origin.placeholder = 'e.g. JFK or New York (JFK)'; dest.placeholder = 'e.g. LAX or Los Angeles (LAX)'; }
  else if (mode === 'drive') { origin.placeholder = 'e.g. Chicago, IL'; dest.placeholder = 'e.g. Detroit, MI'; }
  else { origin.placeholder = 'e.g. Hotel address or landmark'; dest.placeholder = 'e.g. Museum, beach, or venue'; }
}
function haversine(lat1, lon1, lat2, lon2) {
  const R = 3958.8;
  const dLat = (lat2-lat1)*Math.PI/180, dLon = (lon2-lon1)*Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}
async function geocode(place) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&format=json&limit=1`;
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  const data = await res.json();
  if (!data.length) throw new Error('Location not found: ' + place);
  return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
}
async function getRouteDistance(lat1, lon1, lat2, lon2, profile) {
  const url = `https://router.project-osrm.org/route/v1/${profile}/${lon1},${lat1};${lon2},${lat2}?overview=false`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.code !== 'Ok') throw new Error('Route not found');
  const m = data.routes[0].distance;
  return { miles: m/1609.344, km: m/1000 };
}
async function calculate() {
  const origin = document.getElementById('origin').value.trim();
  const dest = document.getElementById('destination').value.trim();
  if (!origin || !dest) { alert('Please enter both a starting point and a destination.'); return; }
  const btn = document.querySelector('.calc-btn');
  btn.textContent = '⏳ Calculating…'; btn.disabled = true;
  try {
    const [g1, g2] = await Promise.all([geocode(origin), geocode(dest)]);
    let distMiles, distKm, distLabel, tipText, ctaLabel;
    if (currentMode === 'flight') {
      distMiles = haversine(g1.lat, g1.lon, g2.lat, g2.lon); distKm = distMiles * 1.60934;
      distLabel = '✈️ Air Distance (Great Circle)';
      const h = Math.floor(distMiles/550), m = Math.round((distMiles/550 - Math.floor(distMiles/550))*60);
      tipText = `💡 <strong>Flight tip:</strong> ~${h}h ${m}m flying at average speed. Booking early on this route can save 20–40%. Check rates below.`;
      ctaLabel = '✈️ Find Best Flights for This Route →';
    } else if (currentMode === 'drive') {
      const r = await getRouteDistance(g1.lat, g1.lon, g2.lat, g2.lon, 'driving');
      distMiles = r.miles; distKm = r.km; distLabel = '🚗 Driving Distance';
      if (distMiles > 200) {
        tipText = `💡 <strong>Road trip alert:</strong> ${distMiles.toFixed(0)} miles is a long haul. Consider a midway hotel stop or a fuel-efficient rental.`;
        ctaLabel = '🏨 Find Midway Hotels & Car Rentals →';
      } else if (distMiles > 50) {
        tipText = `💡 <strong>Tip:</strong> At ${distMiles.toFixed(0)} miles, compare rental rates vs. driving your own car — you might save more than you think.`;
        ctaLabel = '🚗 Compare Rental Car Rates →';
      } else {
        tipText = `💡 A quick ${distMiles.toFixed(1)}-mile drive. A rental could still beat rideshare costs over multiple trips.`;
        ctaLabel = '🚗 Check Best Car Rental Rates →';
      }
    } else {
      try {
        const r = await getRouteDistance(g1.lat, g1.lon, g2.lat, g2.lon, 'foot');
        distMiles = r.miles; distKm = r.km;
      } catch { distMiles = haversine(g1.lat, g1.lon, g2.lat, g2.lon); distKm = distMiles*1.60934; }
      distLabel = '🚶 Walking Distance';
      const wm = Math.round(distMiles*20);
      if (distMiles > 2) {
        tipText = `💡 <strong>Too far to walk comfortably!</strong> ${distMiles.toFixed(1)} miles (~${wm} min) — a car or transit will save you time and energy. Check local rental rates.`;
        ctaLabel = '🚗 Check Car Rentals for This Route →';
      } else if (distMiles > 1) {
        tipText = `💡 <strong>Long for a walk</strong> (${distMiles.toFixed(1)} miles, ~${wm} min). Multiple trips? A rental or rideshare pass could save money.`;
        ctaLabel = '🚗 Check Local Transport Deals →';
      } else {
        tipText = `✅ <strong>Walkable!</strong> ~${wm} min on foot. Need luggage transport or more stops? Check car rental options below.`;
        ctaLabel = '🏨 Find Hotels Within Walking Distance →';
      }
    }
    document.getElementById('distanceValue').textContent = `${distMiles.toFixed(1)} mi  /  ${distKm.toFixed(1)} km`;
    document.getElementById('distanceLabel').textContent = distLabel;
    document.getElementById('tipText').innerHTML = tipText;
    document.getElementById('ctaBtn').textContent = ctaLabel;
    const rb = document.getElementById('resultBox');
    rb.classList.add('show');
    rb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch(err) {
    alert('Could not calculate distance. Please check your location names and try again.');
    console.error(err);
  } finally { btn.textContent = '📍 Check Distance Now'; btn.disabled = false; }
}
document.addEventListener('keydown', e => { if (e.key === 'Enter') calculate(); });

// ============================================================
// HOW FAR IS DATA
// ============================================================
const cityPairs = [
  // A
  { from: 'Atlanta', to: 'Nashville', miles: 250, km: 402, emoji: '🎸' },
  { from: 'Atlanta', to: 'Charlotte', miles: 245, km: 394, emoji: '🌆' },
  { from: 'Atlanta', to: 'Miami', miles: 662, km: 1065, emoji: '🌴' },
  { from: 'Atlanta', to: 'New Orleans', miles: 469, km: 755, emoji: '🎷' },
  { from: 'Austin', to: 'Houston', miles: 162, km: 261, emoji: '🤠' },
  { from: 'Austin', to: 'San Antonio', miles: 80, km: 129, emoji: '🌵' },
  { from: 'Austin', to: 'Dallas', miles: 195, km: 314, emoji: '⭐' },
  // B
  { from: 'Boston', to: 'New York City', miles: 215, km: 346, emoji: '🗽' },
  { from: 'Boston', to: 'Philadelphia', miles: 296, km: 476, emoji: '🔔' },
  { from: 'Boston', to: 'Washington DC', miles: 440, km: 708, emoji: '🏛️' },
  // C
  { from: 'Chicago', to: 'New York City', miles: 790, km: 1271, emoji: '🗽' },
  { from: 'Chicago', to: 'Los Angeles', miles: 2017, km: 3246, emoji: '🌅' },
  { from: 'Chicago', to: 'Miami', miles: 1377, km: 2216, emoji: '🌴' },
  { from: 'Chicago', to: 'Toronto', miles: 537, km: 864, emoji: '🍁' },
  { from: 'Chicago', to: 'Detroit', miles: 281, km: 452, emoji: '🏭' },
  { from: 'Chicago', to: 'Indianapolis', miles: 181, km: 291, emoji: '🏎️' },
  // D
  { from: 'Dallas', to: 'Houston', miles: 239, km: 385, emoji: '⭐' },
  { from: 'Dallas', to: 'New Orleans', miles: 503, km: 810, emoji: '🎷' },
  { from: 'Dallas', to: 'Las Vegas', miles: 1230, km: 1980, emoji: '🎰' },
  { from: 'Denver', to: 'Las Vegas', miles: 750, km: 1207, emoji: '🎰' },
  { from: 'Denver', to: 'Salt Lake City', miles: 525, km: 845, emoji: '⛷️' },
  { from: 'Denver', to: 'Albuquerque', miles: 449, km: 723, emoji: '🌵' },
  // L
  { from: 'Las Vegas', to: 'Los Angeles', miles: 270, km: 435, emoji: '🎰' },
  { from: 'Las Vegas', to: 'Phoenix', miles: 297, km: 478, emoji: '🌵' },
  { from: 'Los Angeles', to: 'San Francisco', miles: 381, km: 613, emoji: '🌉' },
  { from: 'Los Angeles', to: 'San Diego', miles: 120, km: 193, emoji: '🏖️' },
  { from: 'Los Angeles', to: 'Phoenix', miles: 372, km: 599, emoji: '☀️' },
  { from: 'Los Angeles', to: 'Seattle', miles: 1135, km: 1827, emoji: '☕' },
  { from: 'Los Angeles', to: 'New York City', miles: 2791, km: 4491, emoji: '🗽' },
  // M
  { from: 'Miami', to: 'Orlando', miles: 236, km: 380, emoji: '🎡' },
  { from: 'Miami', to: 'Tampa', miles: 281, km: 452, emoji: '🌊' },
  { from: 'Miami', to: 'New York City', miles: 1280, km: 2060, emoji: '🗽' },
  { from: 'Miami', to: 'Cancún', miles: 767, km: 1234, emoji: '🏝️' },
  // N
  { from: 'Nashville', to: 'Memphis', miles: 212, km: 341, emoji: '🎵' },
  { from: 'Nashville', to: 'Louisville', miles: 176, km: 283, emoji: '🏇' },
  { from: 'New Orleans', to: 'Houston', miles: 349, km: 562, emoji: '🎷' },
  { from: 'New York City', to: 'Washington DC', miles: 226, km: 364, emoji: '🏛️' },
  { from: 'New York City', to: 'Philadelphia', miles: 95, km: 153, emoji: '🔔' },
  { from: 'New York City', to: 'Chicago', miles: 790, km: 1271, emoji: '🌃' },
  { from: 'New York City', to: 'Toronto', miles: 502, km: 808, emoji: '🍁' },
  { from: 'New York City', to: 'London', miles: 3459, km: 5567, emoji: '🎡' },
  // O
  { from: 'Orlando', to: 'Atlanta', miles: 439, km: 707, emoji: '🍑' },
  { from: 'Orlando', to: 'Charlotte', miles: 641, km: 1032, emoji: '🌆' },
  // P
  { from: 'Phoenix', to: 'Tucson', miles: 116, km: 187, emoji: '🌵' },
  { from: 'Phoenix', to: 'San Diego', miles: 355, km: 571, emoji: '🏖️' },
  // S
  { from: 'San Francisco', to: 'Seattle', miles: 808, km: 1300, emoji: '☕' },
  { from: 'San Francisco', to: 'Los Angeles', miles: 381, km: 613, emoji: '🌅' },
  { from: 'Seattle', to: 'Portland', miles: 174, km: 280, emoji: '🌲' },
  { from: 'Seattle', to: 'Vancouver', miles: 140, km: 225, emoji: '🍁' },
  // W
  { from: 'Washington DC', to: 'Philadelphia', miles: 140, km: 225, emoji: '🔔' },
  { from: 'Washington DC', to: 'Baltimore', miles: 39, km: 63, emoji: '🦀' },
];

let cityPairsFiltered = [...cityPairs];

function renderCityGrid() {
  const wrap = document.getElementById('cityGridWrap');
  if (!wrap) return;

  // Group by first letter of "from"
  const groups = {};
  cityPairsFiltered.forEach(p => {
    const letter = p.from[0].toUpperCase();
    if (!groups[letter]) groups[letter] = [];
    groups[letter].push(p);
  });

  let html = '';
  if (cityPairsFiltered.length === 0) {
    html = '<p style="color:var(--gray-text); text-align:center; padding:40px;">No routes found. Try a different city name.</p>';
  } else {
    Object.keys(groups).sort().forEach(letter => {
      html += `<div class="city-letter">${letter}</div><div class="city-grid">`;
      groups[letter].forEach(p => {
        html += `
          <a class="city-pair-card" href="#" onclick="useRoute('${p.from}','${p.to}');return false;">
            <div>
              <div class="route">${p.emoji} ${p.from} → ${p.to}</div>
              <div class="dist-info">~${p.miles} miles &nbsp;/&nbsp; ${p.km} km (driving est.)</div>
            </div>
            <div class="arrow">→</div>
          </a>`;
      });
      html += `</div>`;
    });
  }
  wrap.innerHTML = html;
}

function filterCities() {
  const q = document.getElementById('cityFilter').value.toLowerCase();
  cityPairsFiltered = cityPairs.filter(p =>
    p.from.toLowerCase().includes(q) || p.to.toLowerCase().includes(q)
  );
  renderCityGrid();
}

function useRoute(from, to) {
  document.getElementById('origin').value = from;
  document.getElementById('destination').value = to;
  setMode('drive', document.querySelectorAll('.toggle-group button')[1]);
  showPage('home');
  setTimeout(() => calculate(), 300);
}

// ============================================================
// CONTACT FORM
// ============================================================
function submitContact() {
  const fname = document.getElementById('cf-fname').value.trim();
  const email = document.getElementById('cf-email').value.trim();
  const message = document.getElementById('cf-message').value.trim();
  if (!fname || !email || !message) { alert('Please fill in your name, email, and message.'); return; }
  // Simulate success (no backend needed for basic form)
  document.getElementById('formSuccess').style.display = 'block';
  document.getElementById('cf-fname').value = '';
  document.getElementById('cf-lname').value = '';
  document.getElementById('cf-email').value = '';
  document.getElementById('cf-subject').value = '';
  document.getElementById('cf-message').value = '';
  setTimeout(() => { document.getElementById('formSuccess').style.display = 'none'; }, 5000);
}

