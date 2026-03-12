/**
 * SeMarket — utils/dom.js
 * DOM helper shortcuts
 */

/**
 * Create an element with attributes and children
 * @param {string} tag
 * @param {object} attrs
 * @param {...(string|HTMLElement)} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
    const element = document.createElement(tag);

    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'className') {
            element.className = value;
        } else if (key === 'style' && typeof value === 'object') {
            Object.assign(element.style, value);
        } else if (key.startsWith('on') && typeof value === 'function') {
            element.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key === 'dataset') {
            Object.assign(element.dataset, value);
        } else if (key === 'innerHTML') {
            element.innerHTML = value;
        } else {
            element.setAttribute(key, value);
        }
    }

    for (const child of children) {
        if (typeof child === 'string' || typeof child === 'number') {
            element.appendChild(document.createTextNode(child));
        } else if (child instanceof HTMLElement) {
            element.appendChild(child);
        } else if (Array.isArray(child)) {
            child.forEach(c => {
                if (c instanceof HTMLElement) element.appendChild(c);
            });
        }
    }

    return element;
}

/**
 * Query selector shortcut
 */
export function $(selector, parent = document) {
    return parent.querySelector(selector);
}

/**
 * Query selector all shortcut
 */
export function $$(selector, parent = document) {
    return [...parent.querySelectorAll(selector)];
}

/**
 * Set inner HTML and return the container
 */
export function html(container, htmlString) {
    container.innerHTML = htmlString;
    return container;
}

/**
 * Clear all children from an element
 */
export function clear(element) {
    element.innerHTML = '';
    return element;
}

/**
 * Delegate event listener
 */
export function delegate(parent, eventType, selector, handler) {
    parent.addEventListener(eventType, (e) => {
        const target = e.target.closest(selector);
        if (target && parent.contains(target)) {
            handler(e, target);
        }
    });
}
