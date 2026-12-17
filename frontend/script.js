
/* MOBILE NAVIGATION */

const menuBtn = document.getElementById("menuBtn");
const navigation = document.getElementById("navigation");

menuBtn.addEventListener("click", () => {
    navigation.classList.toggle("open");
});

navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.classList.remove("open");
    });
});


/* LANGUAGE TRANSLATION */

const translations = {
    en: {
        home: "Home",
        dashboard: "Dashboard",
        soil: "Soil",
        recommend: "AI Crops",
        weather: "Weather",
        market: "Market",
        heroText: "Empowering Indian farmers with Artificial Intelligence for smarter crop selection and a brighter future.",
        explore: "Explore Dashboard →",
        dashboardTitle: "Farmer Dashboard",
        soilTitle: "Soil Information",
        recommendTitle: "AI Crop Recommendation",
        weatherTitle: "Weather Dashboard",
        marketTitle: "Market Price Dashboard"
    },

    bn: {
        home: "হোম",
        dashboard: "ড্যাশবোর্ড",
        soil: "মাটির তথ্য",
        recommend: "AI ফসল",
        weather: "আবহাওয়া",
        market: "বাজার",
        heroText: "কৃত্রিম বুদ্ধিমত্তার সাহায্যে ভারতীয় কৃষকদের সঠিক ফসল নির্বাচনে সহায়তা করি।",
        explore: "ড্যাশবোর্ড দেখুন →",
        dashboardTitle: "কৃষক ড্যাশবোর্ড",
        soilTitle: "মাটির তথ্য",
        recommendTitle: "AI ফসলের সুপারিশ",
        weatherTitle: "আবহাওয়া ড্যাশবোর্ড",
        marketTitle: "বাজার মূল্য ড্যাশবোর্ড"
    },

    hi: {
        home: "होम",
        dashboard: "डैशबोर्ड",
        soil: "मिट्टी की जानकारी",
        recommend: "AI फसल",
        weather: "मौसम",
        market: "बाज़ार",
        heroText: "कृत्रिम बुद्धिमत्ता की मदद से भारतीय किसानों को सही फसल चुनने में सहायता।",
        explore: "डैशबोर्ड देखें →",
        dashboardTitle: "किसान डैशबोर्ड",
        soilTitle: "मिट्टी की जानकारी",
        recommendTitle: "AI फसल सुझाव",
        weatherTitle: "मौसम डैशबोर्ड",
        marketTitle: "बाज़ार मूल्य डैशबोर्ड"
    }
};

const languageSelect = document.getElementById("languageSelect");

languageSelect.addEventListener("change", () => {

    const language = languageSelect.value;
    const dictionary = translations[language];

    document.querySelectorAll("[data-i18n]").forEach(element => {

        const key = element.dataset.i18n;

        if (dictionary[key]) {
            element.textContent = dictionary[key];
        }
    });

    document.getElementById("currentLanguage").textContent =
        language === "bn" ? "বাংলা" :
        language === "hi" ? "हिन्दी" : "English";

    document.documentElement.lang = language;
});


/* SOIL INFORMATION */

const soilForm = document.getElementById("soilForm");

soilForm.addEventListener("submit", event => {

    event.preventDefault();

    const soilData = {
        nitrogen: Number(document.getElementById("soilN").value),
        phosphorus: Number(document.getElementById("soilP").value),
        potassium: Number(document.getElementById("soilK").value),
        ph: Number(document.getElementById("soilPH").value),
        soilType: document.getElementById("soilType").value,
        landArea: Number(document.getElementById("landArea").value)
    };

    // Save temporarily in browser storage
    localStorage.setItem("soilData", JSON.stringify(soilData));

    document.getElementById("soilStatus").textContent = "Information saved";

    document.getElementById("soilMessage").textContent =
        "Your soil information has been saved successfully!";

    console.log("Soil information:", soilData);
});


/* AI CROP RECOMMENDATION */

const cropForm = document.getElementById("cropForm");

cropForm.addEventListener("submit", async event => {

    event.preventDefault();

    const formData = new FormData(cropForm);

    const farmerData = Object.fromEntries(
        [...formData.entries()].map(
            ([key, value]) => [key, Number(value)]
        )
    );

    const result = document.getElementById("result");

    result.textContent = "Analysing your farming data...";

    try {

        const response = await fetch(
            "http://127.0.0.1:8000/predict",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(farmerData)
            }
        );

        if (!response.ok) {
            throw new Error("AI backend error");
        }

        const data = await response.json();

        result.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Your Recommended Crops";
        result.appendChild(heading);

        data.recommendations.forEach(item => {

            const paragraph = document.createElement("p");

            paragraph.textContent =
                item.crop + " — Model score: " + item.score;

            result.appendChild(paragraph);
        });

        if (data.recommendations.length > 0) {
            document.getElementById("lastCrop").textContent =
                data.recommendations[0].crop;
        }

    } catch (error) {

        result.textContent =
            "AI backend is not connected. Start your Python API first.";

        console.error(error);
    }
});


/* WEATHER DASHBOARD */

document.getElementById("weatherBtn").addEventListener("click", async () => {

    const city = document.getElementById("weatherCity").value.trim();
    const message = document.getElementById("weatherMessage");
    const button = document.getElementById("weatherBtn");

    if (!city) {
        message.textContent = "Please enter your city or village.";
        return;
    }

    button.disabled = true;
    button.textContent = "Fetching weather...";
    message.textContent = "Getting current weather information...";

    try {
        const response = await fetch(
            `http://127.0.0.1:8000/weather?city=${encodeURIComponent(city)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to fetch weather.");
        }

        document.getElementById("temperatureValue").textContent =
            `${data.temperature ?? "--"} °C`;

        document.getElementById("humidityValue").textContent =
            `${data.humidity ?? "--"} %`;

        document.getElementById("rainfallValue").textContent =
            `${data.rainfall ?? "--"} mm`;

        document.getElementById("windValue").textContent =
            `${data.wind_speed ?? "--"} km/h`;

        message.textContent = `Current weather in ${data.city}`;

    } catch (error) {
        message.textContent = error.message;
        console.error("Weather error:", error);

    } finally {
        button.disabled = false;
        button.textContent = "Check Weather";
    }
});



/* MARKET SEARCH */

const marketSearch = document.getElementById("marketSearch");
const marketState = document.getElementById("marketState");

let marketData = [];

function displayMarketData() {

    const search = marketSearch.value.trim().toLowerCase();
    const state = marketState.value;

    const filtered = marketData.filter(item =>
        item.crop.toLowerCase().includes(search) &&
        (!state || item.state === state)
    );

    const body = document.getElementById("marketBody");
    body.replaceChildren();

    if (filtered.length === 0) {
        const row = body.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 5;
        cell.textContent = "No market records available.";
        return;
    }

    filtered.forEach(item => {

        const row = body.insertRow();

      [
        item.crop,
        item.market,
        item.state,
        "₹" + item.price,
        item.date
    ].forEach(value => {

            const cell = row.insertCell();
            cell.textContent = value;

        });
    });
}

async function loadMarketData() {

    const body = document.getElementById("marketBody");
    body.replaceChildren();

    const row = body.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.textContent = "Loading mandi prices...";

    try {

        const response = await fetch("http://127.0.0.1:8000/market");

        if (!response.ok) {
            throw new Error("Unable to fetch market prices.");
        }

        const result = await response.json();

        if (result.status !== "success") {
            throw new Error("Market data is not available.");
        }

        marketData = result.data || [];

        displayMarketData();

        console.log("Mandi records loaded:", result.total_records);

    } catch (error) {

        body.replaceChildren();

        const errorRow = body.insertRow();
        const errorCell = errorRow.insertCell();
        errorCell.colSpan = 5;
        errorCell.textContent = "Could not load market prices. Please start the backend.";

        console.error("Market API error:", error);
    }
}

marketSearch.addEventListener("input", displayMarketData);
marketState.addEventListener("change", displayMarketData);

loadMarketData();
