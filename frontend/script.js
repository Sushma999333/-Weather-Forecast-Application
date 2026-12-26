
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const errorMessage = document.getElementById("errorMessage");

const forecastContainer =
    document.getElementById("forecastContainer");

const suggestionsContainer =
    document.getElementById("suggestionsContainer");

const API_URL = "http://127.0.0.1:8000/api";

let debounceTimer;
let selectedLocation = null;
const recentSearches = document.getElementById("recentSearches");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const HISTORY_KEY = "weatherSearchHistory";

// --------------------------------------------------
// CITY SEARCH
// --------------------------------------------------

searchBtn.addEventListener("click", getWeather);


// Search when Enter is pressed
cityInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {

        event.preventDefault();

        clearTimeout(debounceTimer);

        suggestionsContainer.innerHTML = "";

        getWeather();
    }
});


// --------------------------------------------------
// LOCATION AUTOCOMPLETE
// --------------------------------------------------

cityInput.addEventListener("input", function() {

    clearTimeout(debounceTimer);

    selectedLocation = null;

    const query = cityInput.value.trim();

    if (query.length < 3) {

        suggestionsContainer.innerHTML = "";
        return;
    }

    debounceTimer = setTimeout(function() {

        getLocationSuggestions(query);

    }, 1000);
});


// Fetch location suggestions
async function getLocationSuggestions(query) {

    try {

        const response = await fetch(
            `${API_URL}/suggestions/?q=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to load suggestions."
            );
        }

        // Ignore outdated search results
        if (cityInput.value.trim() !== query) {
            return;
        }

        displaySuggestions(data.suggestions);

    } catch (error) {

        suggestionsContainer.innerHTML = "";

        console.error(
            "Suggestion error:",
            error.message
        );
    }
}


// Display location suggestions
function displaySuggestions(suggestions) {

    suggestionsContainer.innerHTML = "";

    suggestions.forEach(function(location) {

        const item = document.createElement("div");

        item.className = "suggestion-item";

        const name = document.createElement("strong");

        name.textContent = location.name;

        const details = document.createElement("small");

        details.textContent = location.display_name;

        item.append(name, details);

        // Select a location
        item.addEventListener("click", function() {

            selectedLocation = location;

            cityInput.value = location.display_name;

            suggestionsContainer.innerHTML = "";

            getWeather();
        });

        suggestionsContainer.appendChild(item);
    });
}


// --------------------------------------------------
// FETCH WEATHER USING CITY OR SELECTED LOCATION
// --------------------------------------------------

async function getWeather() {

    const city = cityInput.value.trim();

    if (!city) {

        errorMessage.textContent =
            "Please enter a city or village name.";

        return;
    }

    suggestionsContainer.innerHTML = "";

    let params;

    if (selectedLocation) {

        // Use exact coordinates of selected suggestion
        params =
            `?lat=${selectedLocation.latitude}&lon=${selectedLocation.longitude}`;

    } else {

        // Search using entered city name
        params =
            `?city=${encodeURIComponent(city)}`;
    }

    await loadWeather(params);
}


// --------------------------------------------------
// CURRENT GPS LOCATION
// --------------------------------------------------

locationBtn.addEventListener("click", getCurrentLocation);


function getCurrentLocation() {

    if (!navigator.geolocation) {

        errorMessage.textContent =
            "Geolocation is not supported by your browser.";

        return;
    }

    clearTimeout(debounceTimer);

    suggestionsContainer.innerHTML = "";

    selectedLocation = null;

    errorMessage.textContent =
        "Detecting your current location...";

    forecastContainer.textContent = "";

    searchBtn.disabled = true;
    locationBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(

        async function(position) {

            const latitude = position.coords.latitude;

            const longitude = position.coords.longitude;

            const params =
                `?lat=${latitude}&lon=${longitude}`;

            await loadWeather(params);
        },

        function(error) {

            let message = "";

            switch (error.code) {

                case error.PERMISSION_DENIED:

                    message =
                        "Location permission denied. Please allow location access.";

                    break;

                case error.POSITION_UNAVAILABLE:

                    message =
                        "Your current location is unavailable.";

                    break;

                case error.TIMEOUT:

                    message =
                        "Location request timed out. Please try again.";

                    break;

                default:

                    message =
                        "Unable to detect your location.";
            }

            errorMessage.textContent = message;

            searchBtn.disabled = false;
            locationBtn.disabled = false;
        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}


// --------------------------------------------------
// COMMON WEATHER FUNCTION
// --------------------------------------------------

async function loadWeather(params) {

    errorMessage.textContent = "Loading weather...";

    forecastContainer.textContent = "Loading forecast...";

    searchBtn.disabled = true;
    locationBtn.disabled = true;

    try {

        // Fetch current weather
        const response = await fetch(
            `${API_URL}/weather/${params}`
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Unable to fetch weather data."
            );
        }

        // Display current weather
        document.getElementById("cityName").textContent =
            `${data.city}, ${data.country}`;

        document.getElementById("description").textContent =
            data.description;

        document.getElementById("temperature").textContent =
            `${Number(data.temperature).toFixed(1)} °C`;

        document.getElementById("feelsLike").textContent =
            `${Number(data.feels_like).toFixed(1)} °C`;

        document.getElementById("humidity").textContent =
            `${data.humidity} %`;

        document.getElementById("windSpeed").textContent =
            `${Number(data.wind_speed).toFixed(1)} m/s`;

        errorMessage.textContent = "";

        // Fetch forecast for the same location
        await getForecast(params);
        // Save successful search to history
        const locationToSave = selectedLocation || {
            name: `${data.city}, ${data.country}`,
            latitude: params.includes("lat=")
            ? new URLSearchParams(params).get("lat")
            : null, 
            longitude: params.includes("lon=")
            ? new URLSearchParams(params).get("lon")
            : null
        };
        saveSearch(locationToSave);

    } catch (error) {

        errorMessage.textContent = error.message;

        forecastContainer.textContent = "";

    } finally {

        searchBtn.disabled = false;

        locationBtn.disabled = false;
    }
}


// --------------------------------------------------
// 5-DAY WEATHER FORECAST
// --------------------------------------------------

async function getForecast(params) {

    try {

        const response = await fetch(
            `${API_URL}/forecast/${params}`
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Unable to fetch forecast."
            );
        }

        forecastContainer.innerHTML = "";

        // Display each forecast day
        data.forecast.forEach(function(day) {

            const card = document.createElement("div");

            card.className = "forecast-card";

            // Format date
            const forecastDate =
                new Date(day.date + "T00:00:00");

            const weekday =
                forecastDate.toLocaleDateString("en-IN", {
                    weekday: "long"
                });

            const formattedDate =
                forecastDate.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                });

            const date = document.createElement("h3");

            date.textContent = weekday;

            const dateText = document.createElement("p");

            dateText.textContent = formattedDate;

            // Temperature
            const temperature = document.createElement("p");

            temperature.textContent =
                `${Number(day.temperature).toFixed(1)} °C`;

            // Weather icon
            const icon = document.createElement("img");

            icon.src =
                `https://openweathermap.org/img/wn/${day.icon}@2x.png`;

            icon.alt = day.description;

            icon.className = "weather-icon";

            // Description
            const description = document.createElement("p");

            description.textContent = day.description;

            // Humidity
            const humidity = document.createElement("p");

            humidity.textContent =
                `Humidity: ${day.humidity}%`;

            card.append(
                date,
                dateText,
                temperature,
                icon,
                description,
                humidity
            );

            forecastContainer.appendChild(card);
        });

        if (data.forecast.length === 0) {

            forecastContainer.textContent =
                "No forecast information available.";
        }

    } catch (error) {

        forecastContainer.textContent = error.message;
    }
}

// Save a location to recent search history
function saveSearch(location) {
    let history = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

    const exists = history.some(item =>
        item.name.toLowerCase() === location.name.toLowerCase()
    );

    if (!exists) {
        history.unshift(location);
    }

    history = history.slice(0, 5);

    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));

    displayRecentSearches();
}


// Display recent searches
function displayRecentSearches() {
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

    recentSearches.innerHTML = "";

    if (history.length === 0) {
        recentSearches.textContent = "No recent searches yet.";
        return;
    }

    history.forEach(location => {
        const button = document.createElement("button");

        button.className = "history-item";
        button.textContent = location.name;

        button.addEventListener("click", () => {
            selectedLocation = location;
            cityInput.value = location.name;

            loadWeather(
                `?lat=${location.latitude}&lon=${location.longitude}`
            );
        });

        recentSearches.appendChild(button);
    });
}


// Clear search history
clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    displayRecentSearches();
});


// Load history when page opens
displayRecentSearches();