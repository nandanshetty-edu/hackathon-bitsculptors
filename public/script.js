document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '/api';
    const DEVICE_ID = 'TANK_A';

    // DOM elements
    const locationPrompt = document.getElementById('location-prompt');
    const mainHud = document.getElementById('main-hud');
    const allowLocationBtn = document.getElementById('allow-location-btn');
    const timeDisplay = document.getElementById('time-display');

    const weatherIcon = document.getElementById('weather-icon');
    const weatherTemp = document.getElementById('weather-temp');
    const weatherLocation = document.getElementById('weather-location');

    const waterFill = document.getElementById('water-fill');
    const waterSurface = document.getElementById('water-surface');
    const tankPercentText = document.getElementById('tank-percent-text');
    const tankLevelText = document.getElementById('tank-level-text');

    const adviceTitle = document.getElementById('advice-title');
    const adviceMessage = document.getElementById('advice-message');

    const tempValue = document.getElementById('temp-value');
    const turbidityValue = document.getElementById('turbidity-value');
    const humidityValue = document.getElementById('humidity-value');

    const healthStatus = document.getElementById('health-status');
    const healthMessage = document.getElementById('health-message');

    // Motor buttons and status
    const motorOnBtn = document.getElementById('motor-on-btn');
    const motorOffBtn = document.getElementById('motor-off-btn');
    const motorStatus = document.getElementById('motor-status');

    let userLocation = null;

    // Update clock
    function updateTime() {
        timeDisplay.textContent = new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
    }
    updateTime();
    setInterval(updateTime, 1000);

    // Location access
    allowLocationBtn.addEventListener('click', () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition((pos) => {
                userLocation = { lat: pos.coords.latitude, lon: pos.coords.longitude };
                locationPrompt.classList.add('hidden');
                mainHud.classList.remove('hidden');

                // Initial fetch
                fetchAnalysisLoop();

                // Connect SocketIO for real-time
                setupSocketIO();
            }, () => alert("Location access required for AI Advisor."));
        } else alert("Geolocation not supported.");
    });

    async function fetchAnalysisLoop() {
        if (!userLocation) return;
        try {
            const resp = await fetch(`${API_URL}/get-analysis`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({device_id: DEVICE_ID, ...userLocation})
            });
            if (!resp.ok) return;
            const data = await resp.json();
            updateDashboard(data);
        } catch (e) { console.error(e); }
    }

    function updateDashboard(data) {
        const { device_info, latest_reading, local_weather, ai_analysis } = data;

        // Weather
        weatherTemp.textContent = `${local_weather.current_temp.toFixed(1)}°C`;
        weatherLocation.textContent = local_weather.location_name;
        weatherIcon.src = `https://openweathermap.org/img/wn/${local_weather.icon}@2x.png`;

        // Tank fill
        const percent_full = Math.min(Math.max(parseFloat(latest_reading.water_level_percent),0),100);
        const liters_full = (percent_full/100)*device_info.capacity_liters;
        const svg_fill_height = percent_full*1.5;
        const y_pos = 150 - svg_fill_height;

        waterFill.setAttribute('y', y_pos);
        waterFill.setAttribute('height', svg_fill_height);
        waterSurface.setAttribute('y', y_pos - 2);

        tankPercentText.textContent = `${percent_full.toFixed(0)}%`;
        tankLevelText.textContent = `${liters_full.toFixed(0)} L`;

        // Sensor KPIs
        tempValue.textContent = `${parseFloat(latest_reading.temperature).toFixed(1)} °C`;
        turbidityValue.textContent = `${parseFloat(latest_reading.turbidity).toFixed(1)} NTU`;
        humidityValue.textContent = `Humidity: ${parseFloat(latest_reading.humidity).toFixed(1)}%`;

        // AI & Health
        adviceTitle.textContent = ai_analysis.advice.title;
        adviceMessage.textContent = ai_analysis.advice.message;
        healthStatus.textContent = ai_analysis.health.status;
        healthMessage.textContent = ai_analysis.health.message;

        healthStatus.parentElement.style.color = ai_analysis.health.status === 'CRITICAL' ? 'red' : 'black';
    }

    // --- Motor Controls ---
    function setMotorStatus(state) {
        motorStatus.textContent = `Status: ${state}`;
        if(state === "ON") {
            motorStatus.style.color = "#00d2ff";
        } else {
            motorStatus.style.color = "#ff00c1";
        }
    }

    motorOnBtn.addEventListener('click', () => {
        setMotorStatus("ON");
        // Optional: send to ESP32 via socket
        // socket.emit('motor', { state: 'ON' });
    });

    motorOffBtn.addEventListener('click', () => {
        setMotorStatus("OFF");
        // Optional: send to ESP32 via socket
        // socket.emit('motor', { state: 'OFF' });
    });

    // --- SocketIO real-time updates ---
    function setupSocketIO() {
        const socket = io();
        socket.on('new_reading', (data) => {
            console.log("📡 Real-time reading:", data);
            updateDashboard({
                device_info: { capacity_liters: 2000, tank_depth_cm: 180 },
                latest_reading: data,
                local_weather: {
                    location_name: weatherLocation.textContent || "Unknown",
                    current_temp: parseFloat(weatherTemp.textContent) || 25,
                    description: "",
                    icon: "01d",
                    rain: { "3h": 0 }
                },
                ai_analysis: {
                    health: { status: "NOMINAL", message: "Live update" },
                    advice: { title: "Live Update", message: "Dashboard updated." }
                }
            });
        });
    }
});
