import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, onValue, query, limitToLast } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyB8q-_KnVde8Py6JylhqJP6ntaTKeiWIcU",
  authDomain: "monitoring-green-house-770f4.firebaseapp.com",
  databaseURL: "https://monitoring-green-house-770f4-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "monitoring-green-house-770f4",
  storageBucket: "monitoring-green-house-770f4.firebasestorage.app",
  messagingSenderId: "694934631265",
  appId: "1:694934631265:web:4a5aa2b13add5877394b20",
  measurementId: "G-L32VKYEBPP"
};

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);

const setText = (id, value) => {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
};

// Format waktu Indonesia
const formatTime = (ts) => {
  if (!ts) return "-";
  return new Date(ts).toLocaleString("id-ID", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  }) + " WIB";
};

// 1. LISTENER DATA REAL-TIME (/sensor/current)
onValue(ref(db, "sensor/current"), (snapshot) => {
  const data = snapshot.val();
  if (!data) return;

  const ph       = Number(data.ph ?? 0);
  const phVolt   = Number(data.ph_voltage ?? 0);
  const phStat   = data.ph_status ?? "-";
  const soil     = Number(data.soil_percent ?? 0);
  const soilRaw  = data.soil_raw ?? 0;
  const soilStat = data.soil_status ?? "-";
  const waktu    = formatTime(data.timestamp);

  // Batasi nilai visual untuk gauge & progress bar
  const clampedPh   = Math.min(14, Math.max(0, ph));
  const clampedSoil = Math.min(100, Math.max(0, soil));

  // Update teks nilai & status (berlaku di semua halaman)
  setText("ph-value", ph.toFixed(2));
  setText("ph-status", phStat);
  setText("ph-voltage", phVolt.toFixed(3));

  setText("soil-value", soil.toFixed(1));
  setText("soil-value-ring", `${clampedSoil.toFixed(0)}%`);
  setText("soil-status", soilStat);
  setText("soil-raw", soilRaw);

  setText("last-updated", waktu);
  setText("header-time", waktu);

  // Update posisi marker bar pH di index.html (skala 0-14)
  const phMarker = document.getElementById("ph-marker");
  if (phMarker) {
    phMarker.style.left = `${(clampedPh / 14) * 100}%`;
  }

  // Update jarum gauge pH di ph_kelembapan.html (-90deg s/d +90deg)
  const phNeedle = document.getElementById("ph-needle");
  if (phNeedle) {
    const deg = ((clampedPh / 14) * 180) - 90;
    phNeedle.setAttribute("transform", `rotate(${deg.toFixed(1)}, 120, 120)`);
  }

  // Update progress ring Soil di index.html (keliling 163.36)
  const soilRingIndex = document.getElementById("soil-ring-index");
  if (soilRingIndex) {
    soilRingIndex.setAttribute("stroke-dashoffset", (163.36 * (1 - clampedSoil / 100)).toFixed(2));
  }

  // Update progress ring & bar Soil di Kelembapan Tanah.html (keliling 251.2)
  const soilRingDetail = document.getElementById("soil-ring-detail");
  if (soilRingDetail) {
    soilRingDetail.setAttribute("stroke-dashoffset", (251.2 * (1 - clampedSoil / 100)).toFixed(2));
  }
  const soilBar = document.getElementById("soil-bar");
  if (soilBar) soilBar.style.width = `${clampedSoil}%`;
  const soilMarker = document.getElementById("soil-marker");
  if (soilMarker) soilMarker.style.left = `${clampedSoil}%`;

  // Update tabel Status Node di index.html
  const nodeBody = document.getElementById("node-status-body");
  if (nodeBody) {
    nodeBody.innerHTML = `
      <tr class="hover:bg-surface-container-low/60 transition-colors">
        <td class="py-3.5 px-4 font-label-lg text-label-lg tabular-nums">ESP32-MAIN</td>
        <td class="py-3.5 px-4">Node Utama (pH Air &amp; Soil Moisture)</td>
        <td class="py-3.5 px-4 tabular-nums">${ph.toFixed(2)} pH (${phStat})</td>
        <td class="py-3.5 px-4 tabular-nums">${soil.toFixed(1)}% (${soilStat})</td>
        <td class="py-3.5 px-4 tabular-nums text-primary">Online</td>
        <td class="py-3.5 px-4">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm">
            <span class="w-1.5 h-1.5 rounded-full bg-primary"></span>Aktif
          </span>
        </td>
      </tr>
    `;
  }
});

// 2. LISTENER DATA RIWAYAT (/sensor/history)
onValue(query(ref(db, "sensor/history"), limitToLast(25)), (snapshot) => {
  const data = snapshot.val();
  if (!data) return;

  const list = Object.values(data).reverse();

  // Hitung KPI rata-rata untuk Riwayat.html
  const avgPh = list.reduce((a, b) => a + Number(b.ph ?? 0), 0) / list.length;
  const avgSoil = list.reduce((a, b) => a + Number(b.soil_percent ?? 0), 0) / list.length;
  setText("total-records", list.length);
  setText("avg-ph", avgPh.toFixed(2));
  setText("avg-soil", avgSoil.toFixed(1));

  // Isi tabel di Riwayat.html
  const historyBody = document.getElementById("history-table-body");
  if (historyBody) {
    historyBody.innerHTML = list.map((item) => `
      <tr class="hover:bg-surface-container-low/60 transition-colors border-b border-surface-container-low">
        <td class="py-space-sm px-space-md font-mono text-body-sm whitespace-nowrap">${formatTime(item.timestamp)}</td>
        <td class="py-space-sm px-space-md font-bold whitespace-nowrap">ESP32-MAIN</td>
        <td class="py-space-sm px-space-md font-mono font-semibold whitespace-nowrap">${Number(item.ph ?? 0).toFixed(2)} pH (${item.ph_status ?? "-"})</td>
        <td class="py-space-sm px-space-md font-mono whitespace-nowrap">${Number(item.ph_voltage ?? 0).toFixed(3)} V</td>
        <td class="py-space-sm px-space-md font-mono font-semibold whitespace-nowrap">${Number(item.soil_percent ?? 0).toFixed(1)}% (${item.soil_status ?? "-"})</td>
        <td class="py-space-sm px-space-md font-mono whitespace-nowrap">${item.soil_raw ?? "-"}</td>
      </tr>
    `).join("");
  }

  // Isi tabel riwayat mini di ph_kelembapan.html
  const phHistoryBody = document.getElementById("ph-history-body");
  if (phHistoryBody) {
    phHistoryBody.innerHTML = list.slice(0, 5).map((item) => `
      <tr class="hover:bg-surface-container-low/50 transition-colors">
        <td class="py-3 px-space-md font-semibold whitespace-nowrap">${formatTime(item.timestamp)}</td>
        <td class="py-3 px-space-md font-mono text-on-surface-variant whitespace-nowrap">ESP32-PH</td>
        <td class="py-3 px-space-md font-bold text-primary whitespace-nowrap">${Number(item.ph ?? 0).toFixed(2)} pH</td>
        <td class="py-3 px-space-md font-mono whitespace-nowrap">${Number(item.ph_voltage ?? 0).toFixed(3)} V</td>
        <td class="py-3 px-space-md text-right whitespace-nowrap">
          <span class="inline-flex items-center gap-1 bg-primary-fixed text-on-primary-fixed px-2.5 py-0.5 rounded-full font-semibold">${item.ph_status ?? "-"}</span>
        </td>
      </tr>
    `).join("");
  }

  // Isi tabel riwayat mini di Kelembapan Tanah.html
  const soilHistoryBody = document.getElementById("soil-history-body");
  if (soilHistoryBody) {
    soilHistoryBody.innerHTML = list.slice(0, 5).map((item) => `
      <tr class="hover:bg-surface-container-low/50 transition-colors">
        <td class="py-space-sm px-space-sm font-mono text-body-sm whitespace-nowrap">${formatTime(item.timestamp)}</td>
        <td class="py-space-sm px-space-sm font-semibold whitespace-nowrap">ESP32-SOIL</td>
        <td class="py-space-sm px-space-sm font-bold text-primary whitespace-nowrap">${Number(item.soil_percent ?? 0).toFixed(1)}%</td>
        <td class="py-space-sm px-space-sm font-mono text-on-surface-variant whitespace-nowrap">${item.soil_raw ?? "-"}</td>
        <td class="py-space-sm px-space-sm whitespace-nowrap">
          <span class="inline-flex items-center gap-1 bg-primary-fixed text-on-primary-fixed px-space-sm py-0.5 rounded-full text-[11px] font-semibold">${item.soil_status ?? "-"}</span>
        </td>
      </tr>
    `).join("");
  }
});