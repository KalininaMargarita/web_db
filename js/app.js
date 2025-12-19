/**
 * Personal Hub Dashboard
 * Все классы в одном файле для работы без сервера
 */

// ============================================
// Базовый класс UIComponent
// ============================================
class UIComponent {
    constructor(config = {}) {
        this.id = config.id || `widget-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.title = config.title || 'Виджет';
        this.icon = config.icon || '';
        this.isMinimized = false;
        this.element = null;
        this.eventListeners = [];
    }

    render() {
        this.element = document.createElement('div');
        this.element.className = 'widget';
        this.element.id = this.id;
        this.element.dataset.widgetType = this.constructor.name;
        
        this.element.innerHTML = `
            <div class="widget__header">
                <div class="widget__title-group">
                    ${this.icon ? `<span class="widget__icon">${this.icon}</span>` : ''}
                    <h3 class="widget__title">${this.title}</h3>
                </div>
                <div class="widget__controls">
                    <button class="widget__btn widget__btn--minimize" title="Свернуть/Развернуть">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M5 12h14"/>
                        </svg>
                    </button>
                    <button class="widget__btn widget__btn--close" title="Закрыть">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 6L6 18M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="widget__content">
                ${this.renderContent()}
            </div>
        `;
        
        this.setupBaseEvents();
        this.setupEvents();
        
        return this.element;
    }

    renderContent() {
        return '<p>Контент виджета</p>';
    }

    setupBaseEvents() {
        const minimizeBtn = this.element.querySelector('.widget__btn--minimize');
        const closeBtn = this.element.querySelector('.widget__btn--close');
        
        const handleMinimize = () => this.minimize();
        const handleClose = () => this.close();
        
        minimizeBtn.addEventListener('click', handleMinimize);
        closeBtn.addEventListener('click', handleClose);
        
        this.eventListeners.push(
            { element: minimizeBtn, type: 'click', handler: handleMinimize },
            { element: closeBtn, type: 'click', handler: handleClose }
        );
    }

    setupEvents() {}

    addEventListenerTracked(element, type, handler) {
        element.addEventListener(type, handler);
        this.eventListeners.push({ element, type, handler });
    }

    minimize() {
        this.isMinimized = !this.isMinimized;
        this.element.classList.toggle('widget--minimized', this.isMinimized);
        
        const minimizeBtn = this.element.querySelector('.widget__btn--minimize');
        const svg = minimizeBtn.querySelector('svg');
        
        if (this.isMinimized) {
            svg.innerHTML = '<path d="M12 5v14M5 12h14"/>';
        } else {
            svg.innerHTML = '<path d="M5 12h14"/>';
        }
    }

    close() {
        const event = new CustomEvent('widget:close', {
            bubbles: true,
            detail: { widgetId: this.id }
        });
        this.element.dispatchEvent(event);
    }

    destroy() {
        this.eventListeners.forEach(({ element, type, handler }) => {
            element.removeEventListener(type, handler);
        });
        this.eventListeners = [];
        this.cleanup();
        
        if (this.element && this.element.parentNode) {
            this.element.remove();
        }
        this.element = null;
    }

    cleanup() {}

    refreshContent() {
        this.eventListeners = this.eventListeners.filter(({ element, type, handler }) => {
            const isBaseEvent = element.classList?.contains('widget__btn--minimize') || 
                               element.classList?.contains('widget__btn--close');
            if (!isBaseEvent) {
                element.removeEventListener(type, handler);
                return false;
            }
            return true;
        });
        
        const content = this.element?.querySelector('.widget__content');
        if (content) {
            content.innerHTML = this.renderContent();
            this.setupEvents();
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ============================================
// ToDoWidget - Список дел
// ============================================
class ToDoWidget extends UIComponent {
    constructor(config = {}) {
        super({
            title: config.title || 'Список дел',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 11l3 3L22 4"/>
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
            </svg>`,
            ...config
        });
        this.tasks = [];
    }

    renderContent() {
        const tasksHtml = this.tasks.length > 0 
            ? this.tasks.map(task => this.renderTask(task)).join('')
            : '<p class="todo__empty">Нет задач. Добавьте первую!</p>';
        
        return `
            <div class="todo">
                <form class="todo__form">
                    <input 
                        type="text" 
                        class="todo__input" 
                        placeholder="Введите новую задачу..." 
                        maxlength="100"
                        required
                    >
                    <button type="submit" class="todo__add-btn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                    </button>
                </form>
                <ul class="todo__list">
                    ${tasksHtml}
                </ul>
                ${this.tasks.length > 0 ? `
                    <div class="todo__footer">
                        <span class="todo__count">${this.getCompletedCount()}/${this.tasks.length} выполнено</span>
                        <button class="todo__clear-btn" ${this.getCompletedCount() === 0 ? 'disabled' : ''}>
                            Очистить выполненные
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }

    renderTask(task) {
        return `
            <li class="todo__item ${task.completed ? 'todo__item--completed' : ''}" data-task-id="${task.id}">
                <label class="todo__checkbox-label">
                    <input type="checkbox" class="todo__checkbox" ${task.completed ? 'checked' : ''}>
                    <span class="todo__checkmark">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                            <path d="M5 12l5 5L20 7"/>
                        </svg>
                    </span>
                </label>
                <span class="todo__text">${this.escapeHtml(task.text)}</span>
                <button class="todo__delete-btn" title="Удалить">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    </svg>
                </button>
            </li>
        `;
    }

    setupEvents() {
        const form = this.element.querySelector('.todo__form');
        const list = this.element.querySelector('.todo__list');
        const clearBtn = this.element.querySelector('.todo__clear-btn');
        
        if (form) {
            const handleSubmit = (e) => {
                e.preventDefault();
                const input = form.querySelector('.todo__input');
                const text = input.value.trim();
                if (text) {
                    this.addTask(text);
                    input.value = '';
                }
            };
            this.addEventListenerTracked(form, 'submit', handleSubmit);
        }
        
        if (list) {
            const handleListClick = (e) => {
                const item = e.target.closest('.todo__item');
                if (!item) return;
                const taskId = item.dataset.taskId;
                
                if (e.target.classList.contains('todo__checkbox')) {
                    this.toggleTask(taskId);
                }
                if (e.target.closest('.todo__delete-btn')) {
                    this.deleteTask(taskId);
                }
            };
            this.addEventListenerTracked(list, 'click', handleListClick);
        }
        
        if (clearBtn) {
            const handleClear = () => this.clearCompleted();
            this.addEventListenerTracked(clearBtn, 'click', handleClear);
        }
    }

    addTask(text) {
        const task = {
            id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            text,
            completed: false
        };
        this.tasks.unshift(task);
        this.refreshContent();
    }

    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.refreshContent();
        }
    }

    deleteTask(taskId) {
        const index = this.tasks.findIndex(t => t.id === taskId);
        if (index !== -1) {
            this.tasks.splice(index, 1);
            this.refreshContent();
        }
    }

    clearCompleted() {
        this.tasks = this.tasks.filter(t => !t.completed);
        this.refreshContent();
    }

    getCompletedCount() {
        return this.tasks.filter(t => t.completed).length;
    }
}

// ============================================
// QuoteWidget - Цитаты (API)
// ============================================
class QuoteWidget extends UIComponent {
    static API_URL = 'https://api.quotable.io/random';
    
    static fallbackQuotes = [
        { content: "Единственный способ делать великую работу — любить то, что вы делаете.", author: "Стив Джобс" },
        { content: "Будьте собой; все остальные роли уже заняты.", author: "Оскар Уайльд" },
        { content: "Жизнь — это то, что происходит, пока вы строите другие планы.", author: "Джон Леннон" },
        { content: "Успех — это способность идти от неудачи к неудаче, не теряя энтузиазма.", author: "Уинстон Черчилль" },
        { content: "Будущее принадлежит тем, кто верит в красоту своей мечты.", author: "Элеонора Рузвельт" },
        { content: "Простота — это высшая степень изощрённости.", author: "Леонардо да Винчи" },
        { content: "Делай, что можешь, с тем, что имеешь, там, где ты есть.", author: "Теодор Рузвельт" },
        { content: "Воображение важнее знания.", author: "Альберт Эйнштейн" },
        { content: "Лучший способ предсказать будущее — создать его.", author: "Питер Друкер" },
        { content: "Не бойтесь идти медленно, бойтесь стоять на месте.", author: "Китайская пословица" }
    ];

    constructor(config = {}) {
        super({
            title: config.title || 'Цитата дня',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21c0 1 0 1 1 1z"/>
                <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
            </svg>`,
            ...config
        });
        this.currentQuote = null;
        this.isLoading = false;
        this.error = null;
    }

    render() {
        const element = super.render();
        this.fetchQuote();
        return element;
    }

    renderContent() {
        if (this.isLoading) {
            return `
                <div class="quote">
                    <div class="quote__loading">
                        <div class="quote__spinner"></div>
                        <p>Загрузка цитаты...</p>
                    </div>
                </div>
            `;
        }
        
        if (!this.currentQuote) {
            return `
                <div class="quote">
                    <p class="quote__empty">Нажмите кнопку для получения цитаты</p>
                    <button class="quote__refresh-btn">Получить цитату</button>
                </div>
            `;
        }
        
        return `
            <div class="quote">
                <blockquote class="quote__text">
                    <span class="quote__mark quote__mark--open">"</span>
                    ${this.escapeHtml(this.currentQuote.content)}
                    <span class="quote__mark quote__mark--close">"</span>
                </blockquote>
                <cite class="quote__author">— ${this.escapeHtml(this.currentQuote.author)}</cite>
                <button class="quote__refresh-btn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M23 4v6h-6"/>
                        <path d="M1 20v-6h6"/>
                        <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
                    </svg>
                    <span>Новая цитата</span>
                </button>
            </div>
        `;
    }

    setupEvents() {
        const refreshBtn = this.element.querySelector('.quote__refresh-btn');
        if (refreshBtn) {
            const handleRefresh = () => this.fetchQuote();
            this.addEventListenerTracked(refreshBtn, 'click', handleRefresh);
        }
    }

    async fetchQuote() {
        this.isLoading = true;
        this.error = null;
        this.refreshContent();
        
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const response = await fetch(QuoteWidget.API_URL, { signal: controller.signal });
            clearTimeout(timeoutId);
            
            if (!response.ok) throw new Error('Ошибка загрузки');
            
            const data = await response.json();
            this.currentQuote = { content: data.content, author: data.author };
        } catch (err) {
            console.warn('Используем резервную цитату:', err);
            this.currentQuote = this.getRandomFallbackQuote();
        } finally {
            this.isLoading = false;
            this.refreshContent();
        }
    }

    getRandomFallbackQuote() {
        const quotes = QuoteWidget.fallbackQuotes;
        return quotes[Math.floor(Math.random() * quotes.length)];
    }
}

// ============================================
// WeatherWidget - Погода (API)
// ============================================
class WeatherWidget extends UIComponent {
    static API_BASE = 'https://api.open-meteo.com/v1/forecast';
    static GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
    
    static weatherCodes = {
        0: { icon: '☀️', description: 'Ясно' },
        1: { icon: '🌤️', description: 'Преимущественно ясно' },
        2: { icon: '⛅', description: 'Переменная облачность' },
        3: { icon: '☁️', description: 'Облачно' },
        45: { icon: '🌫️', description: 'Туман' },
        48: { icon: '🌫️', description: 'Изморозь' },
        51: { icon: '🌧️', description: 'Лёгкая морось' },
        53: { icon: '🌧️', description: 'Морось' },
        55: { icon: '🌧️', description: 'Сильная морось' },
        61: { icon: '🌧️', description: 'Небольшой дождь' },
        63: { icon: '🌧️', description: 'Дождь' },
        65: { icon: '🌧️', description: 'Сильный дождь' },
        71: { icon: '🌨️', description: 'Небольшой снег' },
        73: { icon: '🌨️', description: 'Снег' },
        75: { icon: '❄️', description: 'Сильный снег' },
        80: { icon: '🌦️', description: 'Небольшой ливень' },
        81: { icon: '🌦️', description: 'Ливень' },
        82: { icon: '⛈️', description: 'Сильный ливень' },
        95: { icon: '⛈️', description: 'Гроза' }
    };

    constructor(config = {}) {
        super({
            title: config.title || 'Погода',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
                <circle cx="12" cy="12" r="4"/>
            </svg>`,
            ...config
        });
        this.weather = null;
        this.city = config.city || 'Moscow';
        this.isLoading = false;
        this.error = null;
    }

    render() {
        const element = super.render();
        this.fetchWeather();
        return element;
    }

    renderContent() {
        if (this.isLoading) {
            return `
                <div class="weather">
                    <div class="weather__loading">
                        <div class="weather__spinner"></div>
                        <p>Загрузка погоды...</p>
                    </div>
                </div>
            `;
        }
        
        if (this.error) {
            return `
                <div class="weather">
                    <div class="weather__error">
                        <p>${this.error}</p>
                        <button class="weather__refresh-btn">Попробовать снова</button>
                    </div>
                </div>
            `;
        }
        
        if (!this.weather) {
            return `
                <div class="weather">
                    <div class="weather__search">
                        <input type="text" class="weather__input" placeholder="Введите город..." value="${this.city}">
                        <button class="weather__search-btn">Найти</button>
                    </div>
                </div>
            `;
        }
        
        const weatherInfo = WeatherWidget.weatherCodes[this.weather.weatherCode] || { icon: '🌡️', description: 'Неизвестно' };
        
        return `
            <div class="weather">
                <div class="weather__header">
                    <span class="weather__city">${this.escapeHtml(this.city)}</span>
                    <button class="weather__change-city" title="Изменить город">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                </div>
                <div class="weather__main">
                    <span class="weather__icon">${weatherInfo.icon}</span>
                    <div class="weather__temp-block">
                        <span class="weather__temp">${Math.round(this.weather.temperature)}°C</span>
                        <span class="weather__desc">${weatherInfo.description}</span>
                    </div>
                </div>
                <div class="weather__details">
                    <div class="weather__detail">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"/>
                        </svg>
                        <span>${this.weather.humidity}%</span>
                        <small>Влажность</small>
                    </div>
                    <div class="weather__detail">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M9.59 4.59A2 2 0 1111 8H2m10.59 11.41A2 2 0 1014 16H2m15.73-8.27A2.5 2.5 0 1119.5 12H2"/>
                        </svg>
                        <span>${this.weather.windSpeed} м/с</span>
                        <small>Ветер</small>
                    </div>
                    <div class="weather__detail">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 2v10l4 4"/>
                            <circle cx="12" cy="12" r="10"/>
                        </svg>
                        <span>${this.weather.apparentTemp}°C</span>
                        <small>Ощущается</small>
                    </div>
                </div>
                <button class="weather__refresh-btn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M23 4v6h-6"/>
                        <path d="M1 20v-6h6"/>
                        <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
                    </svg>
                    <span>Обновить</span>
                </button>
            </div>
        `;
    }

    setupEvents() {
        const refreshBtn = this.element.querySelector('.weather__refresh-btn');
        const searchBtn = this.element.querySelector('.weather__search-btn');
        const changeCityBtn = this.element.querySelector('.weather__change-city');
        const searchInput = this.element.querySelector('.weather__input');
        
        if (refreshBtn) {
            this.addEventListenerTracked(refreshBtn, 'click', () => this.fetchWeather());
        }
        
        if (searchBtn && searchInput) {
            const handleSearch = () => {
                const city = searchInput.value.trim();
                if (city) {
                    this.city = city;
                    this.fetchWeather();
                }
            };
            this.addEventListenerTracked(searchBtn, 'click', handleSearch);
            this.addEventListenerTracked(searchInput, 'keydown', (e) => {
                if (e.key === 'Enter') handleSearch();
            });
        }
        
        if (changeCityBtn) {
            this.addEventListenerTracked(changeCityBtn, 'click', () => {
                this.weather = null;
                this.refreshContent();
            });
        }
    }

    async fetchWeather() {
        this.isLoading = true;
        this.error = null;
        this.refreshContent();
        
        try {
            const geoResponse = await fetch(
                `${WeatherWidget.GEOCODING_API}?name=${encodeURIComponent(this.city)}&count=1&language=ru`
            );
            
            if (!geoResponse.ok) throw new Error('Ошибка геокодинга');
            
            const geoData = await geoResponse.json();
            
            if (!geoData.results || geoData.results.length === 0) {
                throw new Error('Город не найден');
            }
            
            const location = geoData.results[0];
            this.city = location.name;
            
            const weatherResponse = await fetch(
                `${WeatherWidget.API_BASE}?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`
            );
            
            if (!weatherResponse.ok) throw new Error('Ошибка загрузки погоды');
            
            const weatherData = await weatherResponse.json();
            
            this.weather = {
                temperature: weatherData.current.temperature_2m,
                humidity: weatherData.current.relative_humidity_2m,
                apparentTemp: Math.round(weatherData.current.apparent_temperature),
                weatherCode: weatherData.current.weather_code,
                windSpeed: Math.round(weatherData.current.wind_speed_10m * 10 / 36)
            };
            
        } catch (err) {
            console.error('Ошибка загрузки погоды:', err);
            this.error = err.message || 'Не удалось загрузить погоду';
        } finally {
            this.isLoading = false;
            this.refreshContent();
        }
    }
}

// ============================================
// CryptoWidget - Криптовалюты (API)
// ============================================
class CryptoWidget extends UIComponent {
    static API_URL = 'https://api.coingecko.com/api/v3/simple/price';
    static COINS = ['bitcoin', 'ethereum', 'tether', 'binancecoin', 'solana'];
    
    static coinInfo = {
        bitcoin: { symbol: 'BTC', name: 'Bitcoin', color: '#F7931A' },
        ethereum: { symbol: 'ETH', name: 'Ethereum', color: '#627EEA' },
        tether: { symbol: 'USDT', name: 'Tether', color: '#26A17B' },
        binancecoin: { symbol: 'BNB', name: 'BNB', color: '#F3BA2F' },
        solana: { symbol: 'SOL', name: 'Solana', color: '#9945FF' }
    };

    constructor(config = {}) {
        super({
            title: config.title || 'Криптовалюты',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M9.5 9.5c0-1.1.9-2 2-2h1c1.1 0 2 .9 2 2 0 .8-.5 1.5-1.2 1.8l-1.3.6c-.7.3-1.2 1-1.2 1.8V14"/>
                <circle cx="12" cy="17" r="0.5" fill="currentColor"/>
            </svg>`,
            ...config
        });
        this.prices = null;
        this.isLoading = false;
        this.error = null;
        this.lastUpdate = null;
        this.autoRefreshInterval = null;
    }

    render() {
        const element = super.render();
        this.fetchPrices();
        this.startAutoRefresh();
        return element;
    }

    renderContent() {
        if (this.isLoading && !this.prices) {
            return `
                <div class="crypto">
                    <div class="crypto__loading">
                        <div class="crypto__spinner"></div>
                        <p>Загрузка курсов...</p>
                    </div>
                </div>
            `;
        }
        
        if (this.error && !this.prices) {
            return `
                <div class="crypto">
                    <div class="crypto__error">
                        <p>${this.error}</p>
                        <button class="crypto__refresh-btn">Попробовать снова</button>
                    </div>
                </div>
            `;
        }
        
        if (!this.prices) {
            return `
                <div class="crypto">
                    <p class="crypto__empty">Нет данных</p>
                    <button class="crypto__refresh-btn">Загрузить</button>
                </div>
            `;
        }
        
        const coinsHtml = CryptoWidget.COINS.map(coinId => {
            const coin = CryptoWidget.coinInfo[coinId];
            const price = this.prices[coinId];
            if (!price) return '';
            
            const changeClass = price.usd_24h_change >= 0 ? 'crypto__change--up' : 'crypto__change--down';
            const changeIcon = price.usd_24h_change >= 0 ? '▲' : '▼';
            
            return `
                <div class="crypto__coin">
                    <div class="crypto__coin-icon" style="background: ${coin.color}20; color: ${coin.color}">
                        ${coin.symbol}
                    </div>
                    <div class="crypto__coin-info">
                        <span class="crypto__coin-name">${coin.name}</span>
                        <span class="crypto__coin-symbol">${coin.symbol}</span>
                    </div>
                    <div class="crypto__coin-price">
                        <span class="crypto__price">$${this.formatPrice(price.usd)}</span>
                        <span class="crypto__change ${changeClass}">
                            ${changeIcon} ${Math.abs(price.usd_24h_change).toFixed(2)}%
                        </span>
                    </div>
                </div>
            `;
        }).join('');
        
        return `
            <div class="crypto">
                <div class="crypto__list">${coinsHtml}</div>
                <div class="crypto__footer">
                    <span class="crypto__updated ${this.isLoading ? 'crypto__updated--loading' : ''}">
                        ${this.isLoading ? 'Обновление...' : `Обновлено: ${this.formatTime(this.lastUpdate)}`}
                    </span>
                    <button class="crypto__refresh-btn" ${this.isLoading ? 'disabled' : ''}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="${this.isLoading ? 'spinning' : ''}">
                            <path d="M23 4v6h-6"/>
                            <path d="M1 20v-6h6"/>
                            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }

    setupEvents() {
        const refreshBtn = this.element.querySelector('.crypto__refresh-btn');
        if (refreshBtn) {
            this.addEventListenerTracked(refreshBtn, 'click', () => {
                if (!this.isLoading) this.fetchPrices();
            });
        }
    }

    async fetchPrices() {
        this.isLoading = true;
        this.error = null;
        if (!this.prices) this.refreshContent();
        
        try {
            const coins = CryptoWidget.COINS.join(',');
            const response = await fetch(
                `${CryptoWidget.API_URL}?ids=${coins}&vs_currencies=usd&include_24hr_change=true`
            );
            
            if (!response.ok) throw new Error('Ошибка загрузки');
            
            this.prices = await response.json();
            this.lastUpdate = new Date();
        } catch (err) {
            console.error('Ошибка загрузки криптовалют:', err);
            this.error = 'Не удалось загрузить курсы';
        } finally {
            this.isLoading = false;
            this.refreshContent();
        }
    }

    startAutoRefresh() {
        this.autoRefreshInterval = setInterval(() => this.fetchPrices(), 60000);
    }

    formatPrice(price) {
        if (price >= 1000) return price.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        if (price >= 1) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return price.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    }

    formatTime(date) {
        if (!date) return '—';
        return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }

    cleanup() {
        if (this.autoRefreshInterval) {
            clearInterval(this.autoRefreshInterval);
            this.autoRefreshInterval = null;
        }
    }
}

// ============================================
// ClockWidget - Часы
// ============================================
class ClockWidget extends UIComponent {
    constructor(config = {}) {
        super({
            title: config.title || 'Часы',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 6v6l4 2"/>
            </svg>`,
            ...config
        });
        this.intervalId = null;
        this.showAnalog = true;
    }

    render() {
        const element = super.render();
        this.startClock();
        return element;
    }

    renderContent() {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        
        const timeString = this.formatTime(now);
        const dateString = this.formatDate(now);
        const dayOfWeek = this.getDayOfWeek(now);
        
        const secondsDeg = seconds * 6;
        const minutesDeg = minutes * 6 + seconds * 0.1;
        const hoursDeg = (hours % 12) * 30 + minutes * 0.5;
        
        return `
            <div class="clock">
                <div class="clock__toggle">
                    <button class="clock__toggle-btn ${this.showAnalog ? 'active' : ''}" data-type="analog">Аналоговые</button>
                    <button class="clock__toggle-btn ${!this.showAnalog ? 'active' : ''}" data-type="digital">Цифровые</button>
                </div>
                
                ${this.showAnalog ? `
                    <div class="clock__analog">
                        <div class="clock__face">
                            ${this.renderClockMarks()}
                            <div class="clock__hand clock__hand--hour" style="transform: rotate(${hoursDeg}deg)"></div>
                            <div class="clock__hand clock__hand--minute" style="transform: rotate(${minutesDeg}deg)"></div>
                            <div class="clock__hand clock__hand--second" style="transform: rotate(${secondsDeg}deg)"></div>
                            <div class="clock__center"></div>
                        </div>
                    </div>
                ` : `
                    <div class="clock__digital">
                        <span class="clock__time">${timeString}</span>
                    </div>
                `}
                
                <div class="clock__date-info">
                    <span class="clock__day">${dayOfWeek}</span>
                    <span class="clock__date">${dateString}</span>
                </div>
            </div>
        `;
    }

    renderClockMarks() {
        let marks = '';
        for (let i = 0; i < 12; i++) {
            const angle = i * 30;
            const isMain = i % 3 === 0;
            marks += `<div class="clock__mark ${isMain ? 'clock__mark--main' : ''}" style="transform: rotate(${angle}deg)"></div>`;
        }
        return marks;
    }

    setupEvents() {
        const toggleBtns = this.element.querySelectorAll('.clock__toggle-btn');
        toggleBtns.forEach(btn => {
            this.addEventListenerTracked(btn, 'click', () => {
                this.showAnalog = btn.dataset.type === 'analog';
                this.refreshContent();
            });
        });
    }

    startClock() {
        this.intervalId = setInterval(() => this.updateClock(), 1000);
    }

    updateClock() {
        const now = new Date();
        
        if (this.showAnalog) {
            const seconds = now.getSeconds();
            const minutes = now.getMinutes();
            const hours = now.getHours();
            
            const hourHand = this.element?.querySelector('.clock__hand--hour');
            const minuteHand = this.element?.querySelector('.clock__hand--minute');
            const secondHand = this.element?.querySelector('.clock__hand--second');
            
            if (hourHand) hourHand.style.transform = `rotate(${(hours % 12) * 30 + minutes * 0.5}deg)`;
            if (minuteHand) minuteHand.style.transform = `rotate(${minutes * 6 + seconds * 0.1}deg)`;
            if (secondHand) secondHand.style.transform = `rotate(${seconds * 6}deg)`;
        } else {
            const timeEl = this.element?.querySelector('.clock__time');
            if (timeEl) timeEl.textContent = this.formatTime(now);
        }
    }

    formatTime(date) {
        return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    formatDate(date) {
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    getDayOfWeek(date) {
        return date.toLocaleDateString('ru-RU', { weekday: 'long' });
    }

    cleanup() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }
}

// ============================================
// TamagotchiWidget - Виртуальный питомец
// ============================================
class TamagotchiWidget extends UIComponent {
    static sprites = {
        happy: `  ∩∩\n（ • ω •）\n  |    |つ\n  しーＪ`,
        sad: `  ∩∩\n（ ; ω ;）\n  |    |\n  しーＪ`,
        hungry: `  ∩∩\n（ ｡•́︿•̀｡）\n  |    |\n  しーＪ`,
        sleeping: `  ∩∩\n（－ω－）zzZ\n  |    |\n  しーＪ`,
        eating: `  ∩∩\n（ ˘ω˘ ）🍖\n  |    |つ\n  しーＪ`,
        playing: `  ∩∩\n（ ＾ω＾）🎾\n  \\    /\n   しーＪ`,
        dead: `  ∩∩\n（ ×_× ）\n  |    |\n  しーＪ`
    };
    static petNames = ['Пушок', 'Барсик', 'Мурзик', 'Котик', 'Снежок', 'Рыжик', 'Васька', 'Кузя'];

    constructor(config = {}) {
        super({
            title: config.title || 'Тамагочи',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                <circle cx="8" cy="10" r="1.5" fill="currentColor"/>
                <circle cx="16" cy="10" r="1.5" fill="currentColor"/>
                <path d="M9 16c.85.63 1.885 1 3 1s2.15-.37 3-1"/>
            </svg>`,
            ...config
        });
        this.petName = this.getRandomName();
        this.hunger = 70;
        this.happiness = 70;
        this.energy = 70;
        this.isAlive = true;
        this.isSleeping = false;
        this.currentAction = null;
        this.age = 0;
        this.decayInterval = null;
        this.ageInterval = null;
    }

    render() {
        const element = super.render();
        this.startLifeCycle();
        return element;
    }

    renderContent() {
        if (!this.isAlive) {
            return `<div class="tamagotchi tamagotchi--dead">
                <div class="tamagotchi__sprite">${TamagotchiWidget.sprites.dead}</div>
                <p class="tamagotchi__message">${this.petName} умер 😢</p>
                <p class="tamagotchi__submessage">Прожил ${this.age} мин.</p>
                <button class="tamagotchi__btn tamagotchi__btn--revive">🔄 Новый питомец</button>
            </div>`;
        }
        const sprite = this.getCurrentSprite();
        const mood = this.getMood();
        return `<div class="tamagotchi">
            <div class="tamagotchi__header">
                <span class="tamagotchi__name">${this.petName}</span>
                <span class="tamagotchi__age">${this.age} мин.</span>
            </div>
            <div class="tamagotchi__sprite ${this.isSleeping ? 'tamagotchi__sprite--sleeping' : ''}">${sprite}</div>
            <div class="tamagotchi__mood">${mood.emoji} ${mood.text}</div>
            <div class="tamagotchi__stats">
                <div class="tamagotchi__stat">
                    <span class="tamagotchi__stat-label">🍖 Сытость</span>
                    <div class="tamagotchi__bar"><div class="tamagotchi__bar-fill tamagotchi__bar-fill--hunger" style="width: ${this.hunger}%"></div></div>
                    <span class="tamagotchi__stat-value">${Math.round(this.hunger)}%</span>
                </div>
                <div class="tamagotchi__stat">
                    <span class="tamagotchi__stat-label">😊 Счастье</span>
                    <div class="tamagotchi__bar"><div class="tamagotchi__bar-fill tamagotchi__bar-fill--happiness" style="width: ${this.happiness}%"></div></div>
                    <span class="tamagotchi__stat-value">${Math.round(this.happiness)}%</span>
                </div>
                <div class="tamagotchi__stat">
                    <span class="tamagotchi__stat-label">⚡ Энергия</span>
                    <div class="tamagotchi__bar"><div class="tamagotchi__bar-fill tamagotchi__bar-fill--energy" style="width: ${this.energy}%"></div></div>
                    <span class="tamagotchi__stat-value">${Math.round(this.energy)}%</span>
                </div>
            </div>
            <div class="tamagotchi__actions">
                <button class="tamagotchi__btn" data-action="feed" ${this.isSleeping ? 'disabled' : ''}>🍖 Кормить</button>
                <button class="tamagotchi__btn" data-action="play" ${this.isSleeping || this.energy < 10 ? 'disabled' : ''}>🎾 Играть</button>
                <button class="tamagotchi__btn" data-action="sleep">${this.isSleeping ? '☀️ Разбудить' : '😴 Спать'}</button>
            </div>
        </div>`;
    }

    getCurrentSprite() {
        if (this.currentAction === 'eating') return TamagotchiWidget.sprites.eating;
        if (this.currentAction === 'playing') return TamagotchiWidget.sprites.playing;
        if (this.isSleeping) return TamagotchiWidget.sprites.sleeping;
        if (this.hunger < 20) return TamagotchiWidget.sprites.hungry;
        if (this.happiness < 20) return TamagotchiWidget.sprites.sad;
        return TamagotchiWidget.sprites.happy;
    }

    getMood() {
        const avg = (this.hunger + this.happiness + this.energy) / 3;
        if (this.isSleeping) return { emoji: '😴', text: 'Спит...' };
        if (avg >= 70) return { emoji: '😄', text: 'Отлично!' };
        if (avg >= 50) return { emoji: '🙂', text: 'Хорошо' };
        if (avg >= 30) return { emoji: '😐', text: 'Так себе' };
        return { emoji: '😢', text: 'Плохо!' };
    }

    setupEvents() {
        const buttons = this.element.querySelectorAll('.tamagotchi__btn[data-action]');
        buttons.forEach(btn => {
            this.addEventListenerTracked(btn, 'click', () => {
                const action = btn.dataset.action;
                if (action === 'feed') this.feed();
                else if (action === 'play') this.play();
                else if (action === 'sleep') this.toggleSleep();
            });
        });
        const reviveBtn = this.element.querySelector('.tamagotchi__btn--revive');
        if (reviveBtn) this.addEventListenerTracked(reviveBtn, 'click', () => this.revive());
    }

    feed() {
        if (this.isSleeping || !this.isAlive) return;
        this.currentAction = 'eating';
        this.hunger = Math.min(100, this.hunger + 25);
        this.happiness = Math.min(100, this.happiness + 5);
        this.refreshContent();
        setTimeout(() => { this.currentAction = null; this.refreshContent(); }, 1500);
    }

    play() {
        if (this.isSleeping || !this.isAlive || this.energy < 10) return;
        this.currentAction = 'playing';
        this.happiness = Math.min(100, this.happiness + 20);
        this.energy = Math.max(0, this.energy - 15);
        this.hunger = Math.max(0, this.hunger - 10);
        this.refreshContent();
        setTimeout(() => { this.currentAction = null; this.refreshContent(); }, 2000);
    }

    toggleSleep() {
        if (!this.isAlive) return;
        this.isSleeping = !this.isSleeping;
        this.currentAction = null;
        this.refreshContent();
    }

    startLifeCycle() {
        this.decayInterval = setInterval(() => {
            if (!this.isAlive) return;
            if (this.isSleeping) {
                this.energy = Math.min(100, this.energy + 3);
                this.hunger = Math.max(0, this.hunger - 1);
                if (this.energy >= 100) this.isSleeping = false;
            } else {
                this.hunger = Math.max(0, this.hunger - 2);
                this.happiness = Math.max(0, this.happiness - 1);
                this.energy = Math.max(0, this.energy - 1);
            }
            if (this.hunger <= 0 || this.happiness <= 0) this.die();
            this.refreshContent();
        }, 5000);
        this.ageInterval = setInterval(() => {
            if (this.isAlive) { this.age++; this.refreshContent(); }
        }, 60000);
    }

    die() { this.isAlive = false; this.isSleeping = false; this.currentAction = null; this.refreshContent(); }

    revive() {
        this.petName = this.getRandomName();
        this.hunger = 70; this.happiness = 70; this.energy = 70;
        this.isAlive = true; this.isSleeping = false; this.currentAction = null; this.age = 0;
        this.refreshContent();
    }

    getRandomName() { return TamagotchiWidget.petNames[Math.floor(Math.random() * TamagotchiWidget.petNames.length)]; }

    cleanup() {
        if (this.decayInterval) { clearInterval(this.decayInterval); this.decayInterval = null; }
        if (this.ageInterval) { clearInterval(this.ageInterval); this.ageInterval = null; }
    }
}

// ============================================
// SnakeWidget - Игра Змейка
// ============================================
class SnakeWidget extends UIComponent {
    constructor(config = {}) {
        super({
            title: config.title || 'Змейка',
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 3c-1.5 0-2.5 1-2.5 2s1 2 2.5 2 2.5 1 2.5 2-1 2-2.5 2-2.5 1-2.5 2 1 2 2.5 2 2.5 1 2.5 2-1 2-2.5 2"/>
                <circle cx="12" cy="19" r="1" fill="currentColor"/>
            </svg>`,
            ...config
        });
        this.gridSize = 15;
        this.cellSize = 18;
        this.snake = [];
        this.food = null;
        this.direction = 'right';
        this.nextDirection = 'right';
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
        this.gameInterval = null;
        this.isPlaying = false;
        this.isGameOver = false;
        this.speed = 150;
        this.boundKeyHandler = null;
    }

    renderContent() {
        const canvasSize = this.gridSize * this.cellSize;
        return `<div class="snake-game">
            <div class="snake-game__header">
                <div class="snake-game__score"><span>Счёт: <strong>${this.score}</strong></span></div>
                <div class="snake-game__high-score"><span>Рекорд: <strong>${this.highScore}</strong></span></div>
            </div>
            <div class="snake-game__canvas-wrapper">
                <canvas class="snake-game__canvas" width="${canvasSize}" height="${canvasSize}"></canvas>
                ${this.isGameOver ? `<div class="snake-game__overlay"><div class="snake-game__game-over">
                    <h3>Игра окончена!</h3><p>Счёт: ${this.score}</p>
                    ${this.score === this.highScore && this.score > 0 ? '<p class="snake-game__new-record">🏆 Новый рекорд!</p>' : ''}
                    <button class="snake-game__btn snake-game__btn--restart">Играть снова</button>
                </div></div>` : ''}
                ${!this.isPlaying && !this.isGameOver ? `<div class="snake-game__overlay"><div class="snake-game__start">
                    <p>Управление: WASD или стрелки</p>
                    <button class="snake-game__btn snake-game__btn--start">▶ Начать игру</button>
                </div></div>` : ''}
            </div>
            <div class="snake-game__controls">
                <div class="snake-game__controls-row"><button class="snake-game__control-btn" data-dir="up">▲</button></div>
                <div class="snake-game__controls-row">
                    <button class="snake-game__control-btn" data-dir="left">◀</button>
                    <button class="snake-game__control-btn" data-dir="down">▼</button>
                    <button class="snake-game__control-btn" data-dir="right">▶</button>
                </div>
            </div>
        </div>`;
    }

    setupEvents() {
        const startBtn = this.element.querySelector('.snake-game__btn--start');
        const restartBtn = this.element.querySelector('.snake-game__btn--restart');
        const controlBtns = this.element.querySelectorAll('.snake-game__control-btn');
        if (startBtn) this.addEventListenerTracked(startBtn, 'click', () => this.startGame());
        if (restartBtn) this.addEventListenerTracked(restartBtn, 'click', () => this.startGame());
        controlBtns.forEach(btn => {
            this.addEventListenerTracked(btn, 'click', () => { if (this.isPlaying) this.setDirection(btn.dataset.dir); });
        });
        this.boundKeyHandler = (e) => this.handleKeyPress(e);
        document.addEventListener('keydown', this.boundKeyHandler);
        this.draw();
    }

    handleKeyPress(e) {
        if (!this.isPlaying) return;
        const keyMap = { 'ArrowUp': 'up', 'KeyW': 'up', 'ArrowDown': 'down', 'KeyS': 'down', 'ArrowLeft': 'left', 'KeyA': 'left', 'ArrowRight': 'right', 'KeyD': 'right' };
        const dir = keyMap[e.code];
        if (dir) { e.preventDefault(); this.setDirection(dir); }
    }

    setDirection(newDir) {
        const opposites = { up: 'down', down: 'up', left: 'right', right: 'left' };
        if (opposites[newDir] !== this.direction) this.nextDirection = newDir;
    }

    startGame() {
        this.snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
        this.direction = 'right'; this.nextDirection = 'right';
        this.score = 0; this.isPlaying = true; this.isGameOver = false; this.speed = 150;
        this.spawnFood(); this.refreshContent();
        if (this.gameInterval) clearInterval(this.gameInterval);
        this.gameInterval = setInterval(() => this.gameLoop(), this.speed);
    }

    spawnFood() {
        let newFood;
        do { newFood = { x: Math.floor(Math.random() * this.gridSize), y: Math.floor(Math.random() * this.gridSize) }; }
        while (this.snake.some(s => s.x === newFood.x && s.y === newFood.y));
        this.food = newFood;
    }

    gameLoop() {
        this.direction = this.nextDirection;
        const head = { ...this.snake[0] };
        if (this.direction === 'up') head.y--;
        else if (this.direction === 'down') head.y++;
        else if (this.direction === 'left') head.x--;
        else if (this.direction === 'right') head.x++;
        if (head.x < 0 || head.x >= this.gridSize || head.y < 0 || head.y >= this.gridSize) { this.gameOver(); return; }
        if (this.snake.some(s => s.x === head.x && s.y === head.y)) { this.gameOver(); return; }
        this.snake.unshift(head);
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10; this.spawnFood();
            if (this.score % 50 === 0 && this.speed > 80) { this.speed -= 10; clearInterval(this.gameInterval); this.gameInterval = setInterval(() => this.gameLoop(), this.speed); }
            this.updateScore();
        } else { this.snake.pop(); }
        this.draw();
    }

    draw() {
        const canvas = this.element?.querySelector('.snake-game__canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const cell = this.cellSize;
        ctx.fillStyle = '#1a1d23'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#2d323c'; ctx.lineWidth = 0.5;
        for (let i = 0; i <= this.gridSize; i++) {
            ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, canvas.height); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(canvas.width, i * cell); ctx.stroke();
        }
        if (this.food) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(this.food.x * cell + cell/2, this.food.y * cell + cell/2, cell/2 - 2, 0, Math.PI * 2); ctx.fill();
        }
        this.snake.forEach((segment, index) => {
            const isHead = index === 0;
            ctx.fillStyle = isHead ? '#22c55e' : `rgb(34, ${Math.max(100, 200 - index * 5)}, 94)`;
            const x = segment.x * cell + 1, y = segment.y * cell + 1, size = cell - 2;
            ctx.beginPath(); ctx.roundRect(x, y, size, size, 4); ctx.fill();
            if (isHead) {
                ctx.fillStyle = '#000';
                let e1x, e1y, e2x, e2y;
                if (this.direction === 'up') { e1x = x + 4; e1y = y + 4; e2x = x + size - 7; e2y = y + 4; }
                else if (this.direction === 'down') { e1x = x + 4; e1y = y + size - 7; e2x = x + size - 7; e2y = y + size - 7; }
                else if (this.direction === 'left') { e1x = x + 4; e1y = y + 4; e2x = x + 4; e2y = y + size - 7; }
                else { e1x = x + size - 7; e1y = y + 4; e2x = x + size - 7; e2y = y + size - 7; }
                ctx.beginPath(); ctx.arc(e1x, e1y, 3, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(e2x, e2y, 3, 0, Math.PI * 2); ctx.fill();
            }
        });
    }

    updateScore() {
        const scoreEl = this.element?.querySelector('.snake-game__score strong');
        if (scoreEl) scoreEl.textContent = this.score;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            const hsEl = this.element?.querySelector('.snake-game__high-score strong');
            if (hsEl) hsEl.textContent = this.highScore;
        }
    }

    gameOver() {
        this.isPlaying = false; this.isGameOver = true;
        if (this.gameInterval) { clearInterval(this.gameInterval); this.gameInterval = null; }
        this.refreshContent();
    }

    cleanup() {
        if (this.gameInterval) { clearInterval(this.gameInterval); this.gameInterval = null; }
        if (this.boundKeyHandler) { document.removeEventListener('keydown', this.boundKeyHandler); this.boundKeyHandler = null; }
    }
}

// ============================================
// Dashboard - Управление виджетами
// ============================================
class Dashboard {
    static widgetTypes = {
        todo: ToDoWidget,
        quote: QuoteWidget,
        weather: WeatherWidget,
        crypto: CryptoWidget,
        clock: ClockWidget,
        tamagotchi: TamagotchiWidget,
        snake: SnakeWidget
    };

    constructor(containerId = 'widgetsGrid') {
        this.container = document.getElementById(containerId);
        this.emptyState = document.getElementById('emptyState');
        this.widgets = new Map();
        this.setupDelegatedEvents();
    }

    setupDelegatedEvents() {
        this.container.addEventListener('widget:close', (e) => {
            this.removeWidget(e.detail.widgetId);
        });
    }

    addWidget(widgetType) {
        const WidgetClass = Dashboard.widgetTypes[widgetType];
        if (!WidgetClass) {
            console.error(`Неизвестный тип виджета: ${widgetType}`);
            return null;
        }
        
        const widget = new WidgetClass();
        const element = widget.render();
        
        element.classList.add('widget--entering');
        this.container.appendChild(element);
        this.widgets.set(widget.id, widget);
        
        requestAnimationFrame(() => element.classList.remove('widget--entering'));
        this.updateEmptyState();
        
        return widget;
    }

    removeWidget(widgetId) {
        const widget = this.widgets.get(widgetId);
        if (!widget) return false;
        
        widget.element.classList.add('widget--leaving');
        widget.element.addEventListener('animationend', () => {
            widget.destroy();
            this.widgets.delete(widgetId);
            this.updateEmptyState();
        }, { once: true });
        
        return true;
    }

    updateEmptyState() {
        if (this.widgets.size === 0) {
            this.emptyState.classList.remove('hidden');
        } else {
            this.emptyState.classList.add('hidden');
        }
    }
}

// ============================================
// Инициализация приложения
// ============================================
class App {
    constructor() {
        this.dashboard = null;
        this.init();
    }

    init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setup());
        } else {
            this.setup();
        }
    }

    setup() {
        this.dashboard = new Dashboard('widgetsGrid');
        this.setupAddWidgetButtons();
        this.addInitialWidgets();
        console.log('✨ Personal Hub Dashboard инициализирован');
    }

    setupAddWidgetButtons() {
        const buttons = document.querySelectorAll('.btn--add[data-widget]');
        buttons.forEach(button => {
            button.addEventListener('click', () => {
                const widgetType = button.dataset.widget;
                if (widgetType) {
                    const widget = this.dashboard.addWidget(widgetType);
                    if (widget) {
                        button.classList.add('btn--clicked');
                        setTimeout(() => button.classList.remove('btn--clicked'), 200);
                        setTimeout(() => {
                            widget.element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }, 100);
                    }
                }
            });
        });
    }

    addInitialWidgets() {
        this.dashboard.addWidget('clock');
        this.dashboard.addWidget('weather');
    }
}

// Запуск
const app = new App();
window.app = app;

