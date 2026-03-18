document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('location-input');
    const searchBtn = document.getElementById('search-btn');
    const suggestionsBox = document.getElementById('suggestions');
    const dashboard = document.getElementById('weather-dashboard');
    const loading = document.getElementById('loading');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');

    let debounceTimer;

    // Weather Codes Mapping (WMO Weather interpretation codes)
    const weatherCodes = {
        0: { desc: 'Clear sky', icon: 'wb_sunny' },
        1: { desc: 'Mainly clear', icon: 'wb_sunny' },
        2: { desc: 'Partly cloudy', icon: 'partly_cloudy_day' },
        3: { desc: 'Overcast', icon: 'cloud' },
        45: { desc: 'Fog', icon: 'foggy' },
        48: { desc: 'Depositing rime fog', icon: 'foggy' },
        51: { desc: 'Light drizzle', icon: 'grain' },
        53: { desc: 'Moderate drizzle', icon: 'grain' },
        55: { desc: 'Dense drizzle', icon: 'grain' },
        56: { desc: 'Light freezing drizzle', icon: 'ac_unit' },
        57: { desc: 'Dense freezing drizzle', icon: 'ac_unit' },
        61: { desc: 'Slight rain', icon: 'water_drop' },
        63: { desc: 'Moderate rain', icon: 'water_drop' },
        65: { desc: 'Heavy rain', icon: 'water_drop' },
        66: { desc: 'Light freezing rain', icon: 'ac_unit' },
        67: { desc: 'Heavy freezing rain', icon: 'ac_unit' },
        71: { desc: 'Slight snow fall', icon: 'snowing' },
        73: { desc: 'Moderate snow fall', icon: 'snowing' },
        75: { desc: 'Heavy snow fall', icon: 'snowing' },
        77: { desc: 'Snow grains', icon: 'snowing' },
        80: { desc: 'Slight rain showers', icon: 'water_drop' },
        81: { desc: 'Moderate rain showers', icon: 'water_drop' },
        82: { desc: 'Violent rain showers', icon: 'water_drop' },
        85: { desc: 'Slight snow showers', icon: 'snowing' },
        86: { desc: 'Heavy snow showers', icon: 'snowing' },
        95: { desc: 'Thunderstorm', icon: 'thunderstorm' },
        96: { desc: 'Thunderstorm with slight hail', icon: 'thunderstorm' },
        99: { desc: 'Thunderstorm with heavy hail', icon: 'thunderstorm' }
    };

    // Helper formatting
    const formatDate = () => {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date().toLocaleDateString('en-US', options);
    };

    // Update UI
    const updateUI = (weatherData, location) => {
        loading.classList.add('hidden');
        errorMessage.classList.add('hidden');
        
        const current = weatherData.current;
        const code = current.weather_code;
        const mappedWeather = weatherCodes[code] || { desc: 'Unknown', icon: 'cloud' };

        document.getElementById('city-name').textContent = location.name;
        document.getElementById('country-name').textContent = `${location.admin1 ? location.admin1 + ', ' : ''}${location.country}`;
        document.getElementById('date-time').textContent = formatDate();

        document.getElementById('temperature').textContent = Math.round(current.temperature_2m);
        document.getElementById('weather-description').textContent = mappedWeather.desc;
        
        const iconEl = document.getElementById('weather-icon');
        iconEl.textContent = mappedWeather.icon;
        
        // Dynamically style icon based on weather output
        if(mappedWeather.icon === 'wb_sunny' || mappedWeather.icon === 'partly_cloudy_day') {
            iconEl.style.background = '-webkit-linear-gradient(135deg, #ff7b72, #ffb86c)';
        } else if(['water_drop', 'thunderstorm'].includes(mappedWeather.icon)) {
            iconEl.style.background = '-webkit-linear-gradient(135deg, #58a6ff, #8a2be2)';
        } else if(['snowing', 'ac_unit'].includes(mappedWeather.icon)) {
            iconEl.style.background = '-webkit-linear-gradient(135deg, #f0f6fc, #58a6ff)';
        } else {
            iconEl.style.background = '-webkit-linear-gradient(135deg, #c9d1d9, #8b949e)';
        }
        iconEl.style.webkitBackgroundClip = 'text';
        iconEl.style.webkitTextFillColor = 'transparent';

        document.getElementById('feels-like').textContent = `${Math.round(current.apparent_temperature)}°C`;
        document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
        document.getElementById('wind-speed').textContent = `${current.wind_speed_10m} km/h`;
        document.getElementById('pressure').textContent = `${current.surface_pressure} hPa`;

        dashboard.classList.remove('hidden');
    };

    // Fetch weather given lat/lon
    const fetchWeather = async (location) => {
        dashboard.classList.add('hidden');
        errorMessage.classList.add('hidden');
        loading.classList.remove('hidden');

        try {
            const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m`);
            if(!res.ok) throw new Error('API Error');
            const data = await res.json();
            updateUI(data, location);
        } catch (err) {
            loading.classList.add('hidden');
            errorText.textContent = "Failed to load weather data. Please try again.";
            errorMessage.classList.remove('hidden');
        }
    };

    // Fetch city suggestions
    const fetchCitySuggestions = async (query) => {
        if (!query || query.length < 2) {
            suggestionsBox.style.display = 'none';
            return;
        }

        try {
            const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
            const data = await res.json();

            if (data.results && data.results.length > 0) {
                suggestionsBox.innerHTML = '';
                data.results.forEach(loc => {
                    const div = document.createElement('div');
                    div.className = 'suggestion-item';
                    div.textContent = `${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}, ${loc.country}`;
                    div.addEventListener('click', () => {
                        searchInput.value = div.textContent;
                        suggestionsBox.style.display = 'none';
                        fetchWeather(loc);
                    });
                    suggestionsBox.appendChild(div);
                });
                suggestionsBox.style.display = 'block';
            } else {
                suggestionsBox.style.display = 'none';
            }
        } catch (err) {
            console.error("Geocoding error", err);
        }
    };

    // Input handlers
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.trim();
        debounceTimer = setTimeout(() => {
            fetchCitySuggestions(query);
        }, 400);
    });

    searchInput.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim();
            if(!query) return;
            suggestionsBox.style.display = 'none';
            
            loading.classList.remove('hidden');
            dashboard.classList.add('hidden');
            errorMessage.classList.add('hidden');
            
            try {
                const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
                const data = await res.json();
                
                if (data.results && data.results.length > 0) {
                    fetchWeather(data.results[0]);
                } else {
                    loading.classList.add('hidden');
                    errorText.textContent = "Location not found.";
                    errorMessage.classList.remove('hidden');
                }
            } catch (err) {
                loading.classList.add('hidden');
                errorText.textContent = "Failed to search location.";
                errorMessage.classList.remove('hidden');
            }
        }
    });

    searchBtn.addEventListener('click', async () => {
        const ev = new KeyboardEvent('keypress', {'key': 'Enter'});
        searchInput.dispatchEvent(ev);
    });

    // Close suggestions on outside click
    document.addEventListener('click', (e) => {
        if(!searchInput.contains(e.target) && !suggestionsBox.contains(e.target)) {
            suggestionsBox.style.display = 'none';
        }
    });

    // Default load - London
    fetchWeather({ latitude: 51.5085, longitude: -0.1257, name: "London", admin1: "England", country: "United Kingdom" });
    searchInput.value = "London";
    
    // Refresh date time every minute
    setInterval(() => {
        if(!dashboard.classList.contains('hidden')) {
            document.getElementById('date-time').textContent = formatDate();
        }
    }, 60000);
});
