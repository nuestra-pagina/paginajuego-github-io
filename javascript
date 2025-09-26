// ==========================================
// CONFIGURACIÓN Y CONSTANTES
// ==========================================
const CONFIG = {
    stars: {
        count: 100,
        minSize: 1,
        maxSize: 3,
        animationDuration: 2000
    },
    scroll: {
        visibilityOffset: 150,
        throttleDelay: 16 // ~60fps
    }
};

// ==========================================
// UTILIDADES
// ==========================================

/**
 * Genera un número aleatorio entre min y max
 * @param {number} min - Valor mínimo
 * @param {number} max - Valor máximo
 * @returns {number} Número aleatorio
 */
function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * Throttle function para optimizar eventos de scroll
 * @param {Function} func - Función a ejecutar
 * @param {number} delay - Delay en milisegundos
 * @returns {Function} Función throttled
 */
function throttle(func, delay) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, delay);
        }
    }
}

/**
 * Detecta si el usuario prefiere movimiento reducido
 * @returns {boolean} True si prefiere movimiento reducido
 */
function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ==========================================
// SISTEMA DE ESTRELLAS
// ==========================================

class StarField {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.stars = [];
        this.animationId = null;
        
        if (!this.container) {
            console.warn(`Contenedor ${containerId} no encontrado`);
            return;
        }
        
        this.init();
    }
    
    init() {
        this.createStars();
        if (!prefersReducedMotion()) {
            this.startAnimation();
        }
    }
    
    /**
     * Crea las estrellas en el contenedor
     */
    createStars() {
        const fragment = document.createDocumentFragment();
        
        for (let i = 0; i < CONFIG.stars.count; i++) {
            const star = this.createStar();
            fragment.appendChild(star);
            this.stars.push(star);
        }
        
        this.container.appendChild(fragment);
    }
    
    /**
     * Crea una estrella individual
     * @returns {HTMLElement} Elemento estrella
     */
    createStar() {
        const star = document.createElement('div');
        const size = randomBetween(CONFIG.stars.minSize, CONFIG.stars.maxSize);
        
        star.className = 'star';
        star.style.left = Math.random() * 100 + '%';
        star.style.top = Math.random() * 100 + '%';
        star.style.width = size + 'px';
        star.style.height = size + 'px';
        star.style.animationDelay = Math.random() * 2 + 's';
        star.setAttribute('aria-hidden', 'true');
        
        return star;
    }
    
    /**
     * Inicia la animación de las estrellas
     */
    startAnimation() {
        // Implementación futura para animaciones más complejas
        // Por ahora, las estrellas usan CSS animations
    }
    
    /**
     * Limpia las estrellas del DOM
     */
    destroy() {
        if (this.container) {
            this.container.innerHTML = '';
        }
        this.stars = [];
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }
}

// ==========================================
// SISTEMA DE NAVEGACIÓN SUAVE
// ==========================================

class SmoothScroll {
    constructor() {
        this.init();
    }
    
    init() {
        this.bindEvents();
    }
    
    /**
     * Vincula eventos de click a los enlaces de navegación
     */
    bindEvents() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', this.handleClick.bind(this));
        });
    }
    
    /**
     * Maneja el click en enlaces de navegación
     * @param {Event} e - Evento de click
     */
    handleClick(e) {
        e.preventDefault();
        
        const targetId = e.currentTarget.getAttribute('href');
        const target = document.querySelector(targetId);
        
        if (!target) {
            console.warn(`Elemento ${targetId} no encontrado`);
            return;
        }
        
        this.scrollToElement(target);
        
        // Actualizar URL sin recargar página
        if (history.pushState) {
            history.pushState(null, null, targetId);
        }
    }
    
    /**
     * Hace scroll suave a un elemento
     * @param {HTMLElement} element - Elemento destino
     */
    scrollToElement(element) {
        const offsetTop = element.offsetTop - 80; // Ajuste para header fijo
        
        if (prefersReducedMotion()) {
            window.scrollTo(0, offsetTop);
        } else {
            window.scrollTo({
                top: offsetTop,
                behavior: 'smooth'
            });
        }
    }
}

// ==========================================
// SISTEMA DE ANIMACIONES AL SCROLL
// ==========================================

class ScrollAnimations {
    constructor() {
        this.elements = [];
        this.throttledHandler = throttle(this.handleScroll.bind(this), CONFIG.scroll.throttleDelay);
        this.init();
    }
    
    init() {
        this.findElements();
        this.bindEvents();
        this.handleScroll(); // Ejecutar una vez al cargar
    }
    
    /**
     * Encuentra elementos con animación de scroll
     */
    findElements() {
        this.elements = Array.from(document.querySelectorAll('.fade-in'));
    }
    
    /**
     * Vincula eventos de scroll
     */
    bindEvents() {
        window.addEventListener('scroll', this.throttledHandler, { passive: true });
    }
    
    /**
     * Maneja el evento de scroll
     */
    handleScroll() {
        if (prefersReducedMotion()) {
            // Si el usuario prefiere movimiento reducido, mostrar todos los elementos
            this.elements.forEach(el => el.classList.add('visible'));
            return;
        }
        
        const windowHeight = window.innerHeight;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        this.elements.forEach(element => {
            if (element.classList.contains('visible')) return;
            
            const elementTop = element.getBoundingClientRect().top + scrollTop;
            const elementVisible = scrollTop + windowHeight - CONFIG.scroll.visibilityOffset;
            
            if (elementTop < elementVisible) {
                element.classList.add('visible');
                
                // Opcional: remover el elemento del array para optimizar
                // this.elements = this.elements.filter(el => el !== element);
            }
        });
    }
    
    /**
     * Limpia los event listeners
     */
    destroy() {
        window.removeEventListener('scroll', this.throttledHandler);
    }
}

// ==========================================
// SISTEMA DE GESTIÓN DE RENDIMIENTO
// ==========================================

class PerformanceManager {
    constructor() {
        this.init();
    }
    
    init() {
        this.setupMemoryCleanup();
        this.setupVisibilityChange();
    }
    
    /**
     * Configura limpieza de memoria
     */
    setupMemoryCleanup() {
        window.addEventListener('beforeunload', () => {
            // Limpiar estrellas y otros elementos pesados
            if (window.starField) {
                window.starField.destroy();
            }
        });
    }
    
    /**
     * Pausa animaciones cuando la página no es visible
     */
    setupVisibilityChange() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Pausar animaciones pesadas
                document.body.style.animationPlayState = 'paused';
            } else {
                // Reanudar animaciones
                document.body.style.animationPlayState = 'running';
            }
        });
    }
}

// ==========================================
// INICIALIZACIÓN DE LA APLICACIÓN
// ==========================================

class RPGMarkerApp {
    constructor() {
        this.starField = null;
        this.smoothScroll = null;
        this.scrollAnimations = null;
        this.performanceManager = null;
        
        this.init();
    }
    
    /**
     * Inicializa la aplicación
     */
    init() {
        // Esperar a que el DOM esté listo
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', this.start.bind(this));
        } else {
            this.start();
        }
    }
    
    /**
     * Inicia todos los sistemas
     */
    start() {
        try {
            console.log('🌟 Iniciando RPG Marker...');
            
            // Inicializar sistemas
            this.performanceManager = new PerformanceManager();
            this.starField = new StarField('stars');
            this.smoothScroll = new SmoothScroll();
            this.scrollAnimations = new ScrollAnimations();
            
            // Hacer starField global para limpieza
            window.starField = this.starField;
            
            console.log('✅ RPG Marker iniciado correctamente');
            
        } catch (error) {
            console.error('❌ Error al inicializar RPG Marker:', error);
        }
    }
    
    /**
     * Limpia recursos al salir
     */
    destroy() {
        if (this.starField) this.starField.destroy();
        if (this.scrollAnimations) this.scrollAnimations.destroy();
    }
}

// ==========================================
// INICIALIZAR APLICACIÓN
// ==========================================

// Crear instancia de la aplicación
const app = new RPGMarkerApp();

// Exportar para uso en consola (debugging)
window.RPGMarkerApp = app;