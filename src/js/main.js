const loading = document.getElementById("app-loading-overlay");
const recipesGrid = document.getElementById("recipes-grid");
const recipesCount = document.getElementById("recipes-count");
const categoriesGrid = document.getElementById("categories-grid");
const searchInput = document.getElementById("search-input");
const mealDetails = document.getElementById("meal-details");
const backBtn = document.getElementById("back-to-meals-btn");
const logMealBtn = document.getElementById("log-meal-btn");
const mealsPage = document.getElementById("search-filters-section");
const categoriesSection = document.getElementById("meal-categories-section");
const allRecipesSection = document.getElementById("all-recipes-section");
const foodlogSection = document.getElementById("foodlog-section");
const productsSection = document.getElementById("products-section");
const navLinks = document.querySelectorAll(".nav-link");
const productInput = document.getElementById("product-search-input");
const barcodeInput = document.getElementById("barcode-input");
const searchProductBtn = document.getElementById("search-product-btn");
const barcodeBtn = document.getElementById("lookup-barcode-btn");
const productsGrid = document.getElementById("products-grid");

let currentMeal = null;
let searchTimer = null;

function hideAllPages() {
    [mealsPage, categoriesSection, allRecipesSection, mealDetails, foodlogSection].forEach(page => {
        if (page) page.style.display = "none";
    });
    if (productsSection) productsSection.style.display = "none";
}

function showMealsPage() {
    hideAllPages();
    mealsPage.style.display = "";
    categoriesSection.style.display = "";
    allRecipesSection.style.display = "";
    history.pushState(null, "", "#meals");
}

function showFoodLogPage() {
    hideAllPages();
    if (foodlogSection) foodlogSection.style.display = "";
    showFoodLog();
    history.pushState(null, "", "#foodlog");
}

function showProductsPage() {
    hideAllPages();
    if (productsSection) productsSection.style.display = "";
    history.pushState(null, "", "#products");
}

const pageViewMappers = [showMealsPage, showProductsPage, showFoodLogPage];
navLinks.forEach((link, index) => {
    if (pageViewMappers[index]) {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            pageViewMappers[index]();
        });
    }
});

async function loadMeals() {
    recipesGrid.innerHTML = "<p>Loading...</p>";
    try {
        const response = await fetch("https://www.themealdb.com/api/json/v1/1/search.php?s=");
        const data = await response.json();
        showMeals(data.meals ? data.meals.slice(0, 25) : []);
    } catch (error) {
        recipesGrid.innerHTML = "<p class='text-center py-8 text-red-500'>Error loading meals.</p>";
    } finally {
        if (loading) loading.style.display = "none";
    }
}

function showMeals(meals) {
    recipesGrid.innerHTML = "";

    if (!meals || meals.length === 0) {
        recipesGrid.innerHTML = "<p class='text-center py-8 text-gray-500'>No results</p>";
        recipesCount.textContent = "0 Recipes";
        return;
    }

    recipesCount.textContent = `${meals.length} Recipes`;

    meals.forEach(meal => {
        const card = document.createElement("div");
        card.className = "recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group";

        card.innerHTML = `
            <div class="relative h-48 overflow-hidden">
                <img class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" src="${meal.strMealThumb}" alt="${meal.strMeal}" />
                <div class="absolute bottom-3 left-3">
                    <span class="px-2 py-1 bg-white/90 text-xs font-semibold rounded-full text-gray-700">${meal.strCategory || ""}</span>
                </div>
            </div>
            <div class="p-4">
                <h3 class="text-base font-bold text-gray-900 mb-1">${meal.strMeal}</h3>
                <p class="text-xs text-gray-500">${meal.strArea || ""}</p>
            </div>
        `;

        card.addEventListener("click", () => getMealDetails(meal.idMeal));
        recipesGrid.appendChild(card);
    });
}

async function getMealDetails(id) {
    try {
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`);
        const data = await response.json();
        if (data.meals && data.meals[0]) {
            currentMeal = data.meals[0];
            showMealDetails(currentMeal);
        }
    } catch (error) {
        alert("Error fetching meal details.");
    }
}

function showMealDetails(meal) {
    hideAllPages();
    mealDetails.style.display = "";

    let ingredientsList = "";
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];

        if (ingredient && ingredient.trim() !== "") {
            ingredientsList += `
                <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <input type="checkbox" class="w-5 h-5 text-emerald-600 rounded" />
                    <span><span class="font-medium">${measure}</span> ${ingredient}</span>
                </div>
            `;
        }
    }

    const stepsList = meal.strInstructions.split("\n")
        .map(step => step.trim())
        .filter(step => step !== "")
        .map((step, index) => `
            <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50">
                <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">${index + 1}</div>
                <p class="text-gray-700 pt-2">${step}</p>
            </div>
        `).join("");

    const titleEl = mealDetails.querySelector("h1");
    if (titleEl) titleEl.textContent = meal.strMeal;

    const imgEl = mealDetails.querySelector("img");
    if (imgEl) imgEl.src = meal.strMealThumb;

    const ingContainer = mealDetails.querySelector(".grid.grid-cols-1.md\\:grid-cols-2.gap-3");
    if (ingContainer) ingContainer.innerHTML = ingredientsList;

    const stepsContainer = mealDetails.querySelector(".space-y-4");
    if (stepsContainer) stepsContainer.innerHTML = stepsList;

    if (meal.strYoutube) {
        const videoId = meal.strYoutube.split("v=")[1];
        const videoIframe = mealDetails.querySelector("iframe");
        if (videoIframe) videoIframe.src = `https://www.youtube.com/embed/${videoId}`;
    }

    history.pushState(null, "", `#meal-${meal.idMeal}`);
}

async function loadCategories() {
    try {
        const response = await fetch("https://www.themealdb.com/api/json/v1/1/categories.php");
        const data = await response.json();
        showCategories(data.categories || []);
    } catch (error) {
        if (categoriesGrid) categoriesGrid.innerHTML = "<p>Error loading categories.</p>";
    }
}

function showCategories(categories) {
    categoriesGrid.innerHTML = "";

    categories.forEach(cat => {
        const card = document.createElement("div");
        card.className = "category-card bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-3 border border-emerald-200 hover:border-emerald-400 cursor-pointer transition-all";

        card.innerHTML = `
            <div class="flex items-center gap-2.5">
                <div class="text-white w-9 h-9 bg-gradient-to-br from-emerald-400 to-green-500 rounded-lg flex items-center justify-center">
                    <i class="fa-solid fa-utensils"></i>
                </div>
                <h3 class="text-sm font-bold text-gray-900">${cat.strCategory}</h3>
            </div>
        `;

        card.addEventListener("click", () => filterByCategory(cat.strCategory));
        categoriesGrid.appendChild(card);
    });
}

async function filterByCategory(categoryName) {
    recipesGrid.innerHTML = "<p>Loading...</p>";
    try {
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${categoryName}`);
        const data = await response.json();
        showMeals(data.meals || []);
    } catch (error) {
        recipesGrid.innerHTML = "<p>Error filtering items.</p>";
    }
}

async function searchForMeal(query) {
    recipesGrid.innerHTML = "<p>Searching...</p>";
    try {
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`);
        const data = await response.json();
        showMeals(data.meals || []);
    } catch (error) {
        recipesGrid.innerHTML = "<p>Error searching items.</p>";
    }
}

searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        const query = searchInput.value.trim();
        if (query === "") {
            loadMeals();
        } else {
            searchForMeal(query);
        }
    }, 400);
});

backBtn.addEventListener("click", showMealsPage);

logMealBtn.addEventListener("click", function () {
    if (currentMeal) saveMealToLog(currentMeal);
});

function getTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getLog() {
    const saved = localStorage.getItem(`foodlog_${getTodayDate()}`);
    return saved ? JSON.parse(saved) : [];
}

function saveLog(items) {
    localStorage.setItem(`foodlog_${getTodayDate()}`, JSON.stringify(items));
}

function saveMealToLog(meal) {
    const items = getLog();
    let ingCount = 0;

    for (let i = 1; i <= 20; i++) {
        if (meal[`strIngredient${i}`] && meal[`strIngredient${i}`].trim() !== "") {
            ingCount++;
        }
    }

    items.push({
        name: meal.strMeal,
        image: meal.strMealThumb,
        calories: ingCount * 40,
        protein: ingCount * 3,
        carbs: ingCount * 8,
        fat: ingCount * 2,
        time: new Date().toLocaleTimeString()
    });

    saveLog(items);
    alert(`Saved ${meal.strMeal} to log!`);
}

function showFoodLog() {
    const items = getLog();
    const dateEl = document.getElementById("foodlog-date");
    if (dateEl) dateEl.textContent = getTodayDate();

    let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0;

    items.forEach(item => {
        totalCalories += item.calories;
        totalProtein += item.protein;
        totalCarbs += item.carbs;
        totalFat += item.fat;
    });

    const bars = document.querySelectorAll("#foodlog-today-section .bg-gray-200 div");
    const labels = document.querySelectorAll("#foodlog-today-section .text-sm.text-gray-500");

    const targets = [2000, 50, 250, 65];
    const totals = [totalCalories, totalProtein, totalCarbs, totalFat];
    const units = ["kcal", "g", "g", "g"];

    for (let i = 0; i < 4; i++) {
        if (bars[i]) bars[i].style.width = `${Math.min(100, (totals[i] / targets[i]) * 100)}%`;
        if (labels[i]) labels[i].textContent = `${totals[i]} / ${targets[i]} ${units[i]}`;
    }

    const list = document.getElementById("logged-items-list");
    if (!list) return;

    if (items.length === 0) {
        list.innerHTML = "<p class='text-center text-gray-500 py-8'>No meals logged today</p>";
        return;
    }

    list.innerHTML = "";

    items.forEach((item, j) => {
        const div = document.createElement("div");
        div.className = "flex items-center gap-3 p-3 bg-gray-50 rounded-xl";
        div.innerHTML = `
            <img src="${item.image}" class="w-12 h-12 rounded-lg object-cover" />
            <div class="flex-1">
                <p class="font-semibold text-sm">${item.name}</p>
                <p class="text-xs text-gray-500">${item.calories} kcal | ${item.time}</p>
            </div>
            <button class="delete-btn text-red-400 hover:text-red-600" data-index="${j}">
                <i class="fa-solid fa-trash"></i>
            </button>
        `;
        list.appendChild(div);
    });

    list.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", function () {
            const index = parseInt(this.getAttribute("data-index"));
            const currentItems = getLog();
            currentItems.splice(index, 1);
            saveLog(currentItems);
            showFoodLog();
        });
    });
}

const clearBtn = document.getElementById("clear-foodlog");
if (clearBtn) {
    clearBtn.addEventListener("click", function () {
        if (window.confirm("Clear all items for today?")) {
            saveLog([]);
            showFoodLog();
        }
    });
}

async function searchProduct(name) {
    if (!productsGrid) return;
    productsGrid.innerHTML = "<p>Searching...</p>";
    try {
        const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(name)}&json=1&page_size=10`;
        const response = await fetch(url);
        const data = await response.json();
        showProducts(data.products || []);
    } catch (error) {
        productsGrid.innerHTML = "<p>Error loading products.</p>";
    }
}

async function searchByBarcode(barcode) {
    if (!productsGrid) return;
    productsGrid.innerHTML = "<p>Searching...</p>";
    try {
        const url = `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`;
        const response = await fetch(url);
        const data = await response.json();
        if (data.status === 1) {
            showProducts([data.product]);
        } else {
            productsGrid.innerHTML = "<p class='text-center py-8 text-gray-500'>Product not found</p>";
        }
    } catch (error) {
        productsGrid.innerHTML = "<p>Error looking up barcode.</p>";
    }
}

function showProducts(products) {
    if (!productsGrid) return;
    productsGrid.innerHTML = "";

    if (products.length === 0) {
        productsGrid.innerHTML = "<p class='text-center py-8 text-gray-500'>No results</p>";
        return;
    }

    products.forEach(p => {
        const score = (p.nutriscore_grade || "?").toUpperCase();
        const card = document.createElement("div");
        card.className = "bg-white rounded-xl shadow-sm p-4 border border-gray-200 hover:shadow-md transition-all";

        card.innerHTML = `
            <div class="flex gap-4">
                <img src="${p.image_url || "https://via.placeholder.com/80"}" class="w-20 h-20 object-contain rounded-lg bg-gray-50" />
                <div class="flex-1">
                    <h3 class="font-bold text-sm mb-1">${p.product_name || "Unknown Product"}</h3>
                    <p class="text-xs text-gray-500 mb-1">${p.brands || ""}</p>
                    <p class="text-xs mb-1">Calories: ${p.nutriments && p.nutriments["energy-kcal_100g"] || 0} kcal/100g</p>
                    <p class="text-xs mb-2">Nutri-Score: <strong>${score}</strong></p>
                    <button class="log-product-btn px-3 py-1 bg-blue-600 text-white text-xs rounded-lg"
                        data-name="${p.product_name || "Product"}"
                        data-cal="${p.nutriments && p.nutriments["energy-kcal_100g"] || 0}"
                        data-img="${p.image_url || ""}">
                        + Add to Log
                    </button>
                </div>
            </div>
        `;
        productsGrid.appendChild(card);
    });

    productsGrid.querySelectorAll(".log-product-btn").forEach(btn => {
        btn.addEventListener("click", function () {
            const items = getLog();
            items.push({
                name: this.getAttribute("data-name"),
                image: this.getAttribute("data-img"),
                calories: parseInt(this.getAttribute("data-cal")),
                protein: 0,
                carbs: 0,
                fat: 0,
                time: new Date().toLocaleTimeString()
            });
            saveLog(items);
            alert("Product added to log!");
        });
    });
}

if (searchProductBtn) {
    searchProductBtn.addEventListener("click", function () {
        const name = productInput.value.trim();
        if (name) searchProduct(name);
    });
}

if (barcodeBtn) {
    barcodeBtn.addEventListener("click", function () {
        const code = barcodeInput.value.trim();
        if (code) searchByBarcode(code);
    });
}

loadMeals();
loadCategories();