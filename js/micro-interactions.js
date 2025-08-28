/**
 * Feishu Inbox - Micro-interactions & Enhanced UX
 * Delightful details that make the experience memorable
 * @author The Obsessive Designer
 */

class MicroInteractions {
  constructor() {
    this.init();
  }

  init() {
    this.setupButtonEnhancements();
    this.setupHoverEffects();
    this.setupLoadingStates();
    this.setupProgressiveEnhancement();
    this.setupAccessibilityEnhancements();
  }

  setupButtonEnhancements() {
    // Enhanced ripple effect for all buttons
    document.addEventListener('click', (event) => {
      const button = event.target.closest('button, .btn, .action-item');
      if (!button || button.disabled) return;

      this.createRipple(button, event);
    });

    // Magnetic effect for main collect button
    const collectBtn = document.querySelector('.collect-btn');
    if (collectBtn) {
      this.addMagneticEffect(collectBtn);
    }
  }

  createRipple(element, event) {
    const ripple = document.createElement('span');
    const rect = element.getBoundingClientRect();
    
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;
    
    ripple.style.cssText = `
      position: absolute;
      width: ${size}px;
      height: ${size}px;
      left: ${x}px;
      top: ${y}px;
      background: rgba(255, 255, 255, 0.4);
      border-radius: 50%;
      transform: scale(0);
      animation: ripple-effect 0.6s ease-out;
      pointer-events: none;
    `;
    
    // Ensure element has relative positioning
    const computedStyle = getComputedStyle(element);
    if (computedStyle.position === 'static') {
      element.style.position = 'relative';
    }
    
    element.style.overflow = 'hidden';
    element.appendChild(ripple);
    
    // Remove ripple after animation
    setTimeout(() => {
      if (ripple.parentNode) {
        ripple.parentNode.removeChild(ripple);
      }
    }, 600);
  }

  addMagneticEffect(element) {
    let isHovering = false;
    
    element.addEventListener('mouseenter', () => {
      isHovering = true;
    });
    
    element.addEventListener('mouseleave', () => {
      isHovering = false;
      element.style.transform = '';
    });
    
    element.addEventListener('mousemove', (event) => {
      if (!isHovering || element.disabled) return;
      
      const rect = element.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      const deltaX = (event.clientX - centerX) * 0.15;
      const deltaY = (event.clientY - centerY) * 0.15;
      
      element.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(1.05)`;
    });
  }

  setupHoverEffects() {
    // Enhanced hover effects for interactive elements
    const interactiveElements = document.querySelectorAll(
      '.action-item, .footer-btn, .nav-tab, .field-item'
    );
    
    interactiveElements.forEach(element => {
      this.addEnhancedHover(element);
    });
  }

  addEnhancedHover(element) {
    element.addEventListener('mouseenter', () => {
      element.style.transition = 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)';
    });
    
    element.addEventListener('mouseleave', () => {
      element.style.transition = 'all 0.15s ease-out';
    });
  }

  setupLoadingStates() {
    // Enhanced loading animations
    const loadingElements = document.querySelectorAll('.loading, .spinner');
    
    loadingElements.forEach(element => {
      this.enhanceLoadingAnimation(element);
    });
  }

  enhanceLoadingAnimation(element) {
    // Add breathing animation to loading states
    const breatheKeyframes = [
      { opacity: 0.6, transform: 'scale(1)' },
      { opacity: 1, transform: 'scale(1.02)' },
      { opacity: 0.6, transform: 'scale(1)' }
    ];
    
    const breatheOptions = {
      duration: 2000,
      iterations: Infinity,
      easing: 'ease-in-out'
    };
    
    if (element.classList.contains('loading')) {
      element.animate(breatheKeyframes, breatheOptions);
    }
  }

  setupProgressiveEnhancement() {
    // Progressive enhancement for better perceived performance
    this.addImageLazyLoading();
    this.addContentSkeletons();
    this.addSmartPreloading();
  }

  addImageLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            img.classList.remove('lazy');
            imageObserver.unobserve(img);
          }
        });
      });
      
      images.forEach(img => imageObserver.observe(img));
    } else {
      // Fallback for older browsers
      images.forEach(img => {
        img.src = img.dataset.src;
      });
    }
  }

  addContentSkeletons() {
    // Add skeleton loading for dynamic content
    const skeletonContainers = document.querySelectorAll('[data-skeleton]');
    
    skeletonContainers.forEach(container => {
      if (container.children.length === 0) {
        container.innerHTML = this.createSkeletonHTML(container.dataset.skeleton);
      }
    });
  }

  createSkeletonHTML(type) {
    const skeletons = {
      'text': `
        <div class="skeleton-line" style="width: 80%;"></div>
        <div class="skeleton-line" style="width: 60%;"></div>
        <div class="skeleton-line" style="width: 90%;"></div>
      `,
      'card': `
        <div class="skeleton-card">
          <div class="skeleton-avatar"></div>
          <div class="skeleton-content">
            <div class="skeleton-line" style="width: 70%;"></div>
            <div class="skeleton-line" style="width: 50%;"></div>
          </div>
        </div>
      `,
      'list': `
        <div class="skeleton-list-item"></div>
        <div class="skeleton-list-item"></div>
        <div class="skeleton-list-item"></div>
      `
    };
    
    return skeletons[type] || skeletons['text'];
  }

  addSmartPreloading() {
    // Preload critical resources based on user behavior
    const criticalButtons = document.querySelectorAll('.collect-btn, .save-btn');
    
    criticalButtons.forEach(button => {
      button.addEventListener('mouseenter', this.preloadCriticalResources.bind(this));
    });
  }

  preloadCriticalResources() {
    // Preload Feishu API endpoints or other critical resources
    // This is a placeholder for future enhancements
    console.log('Preloading critical resources...');
  }

  setupAccessibilityEnhancements() {
    this.addFocusManagement();
    this.addKeyboardNavigation();
    this.addScreenReaderSupport();
    this.addReducedMotionSupport();
  }

  addFocusManagement() {
    // Enhanced focus management
    let focusOutlineTimeout;
    
    document.addEventListener('mousedown', () => {
      document.body.classList.add('mouse-focus');
      clearTimeout(focusOutlineTimeout);
      focusOutlineTimeout = setTimeout(() => {
        document.body.classList.remove('mouse-focus');
      }, 100);
    });
    
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        document.body.classList.remove('mouse-focus');
      }
    });
  }

  addKeyboardNavigation() {
    // Enhanced keyboard navigation
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.handleEscapeKey();
      }
      
      if (event.key === 'Enter' || event.key === ' ') {
        const focusedElement = document.activeElement;
        if (focusedElement && focusedElement.classList.contains('action-item')) {
          event.preventDefault();
          focusedElement.click();
        }
      }
    });
  }

  handleEscapeKey() {
    // Close modals, dropdowns, etc.
    const openModals = document.querySelectorAll('.modal.open, .dropdown.open');
    openModals.forEach(modal => {
      modal.classList.remove('open');
    });
  }

  addScreenReaderSupport() {
    // Enhance screen reader support
    const dynamicContent = document.querySelectorAll('[data-dynamic-content]');
    
    dynamicContent.forEach(element => {
      const observer = new MutationObserver((mutations) => {
        mutations.forEach(mutation => {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            // Announce new content to screen readers
            this.announceToScreenReader(element.textContent);
          }
        });
      });
      
      observer.observe(element, { childList: true, subtree: true });
    });
  }

  announceToScreenReader(text) {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = text;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }

  addReducedMotionSupport() {
    // Respect user's motion preferences
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.style.setProperty('--animation-duration', '0.01ms');
      document.documentElement.style.setProperty('--transition-duration', '0.01ms');
    }
  }

  // Utility methods for other scripts to use
  static fadeIn(element, duration = 300) {
    element.style.opacity = '0';
    element.style.transition = `opacity ${duration}ms ease`;
    
    requestAnimationFrame(() => {
      element.style.opacity = '1';
    });
  }

  static fadeOut(element, duration = 300) {
    element.style.transition = `opacity ${duration}ms ease`;
    element.style.opacity = '0';
    
    return new Promise(resolve => {
      setTimeout(resolve, duration);
    });
  }

  static slideDown(element, duration = 300) {
    element.style.height = '0';
    element.style.overflow = 'hidden';
    element.style.transition = `height ${duration}ms ease`;
    
    const targetHeight = element.scrollHeight;
    
    requestAnimationFrame(() => {
      element.style.height = targetHeight + 'px';
    });
    
    setTimeout(() => {
      element.style.height = '';
      element.style.overflow = '';
    }, duration);
  }

  static slideUp(element, duration = 300) {
    const startHeight = element.offsetHeight;
    element.style.height = startHeight + 'px';
    element.style.overflow = 'hidden';
    element.style.transition = `height ${duration}ms ease`;
    
    requestAnimationFrame(() => {
      element.style.height = '0';
    });
    
    return new Promise(resolve => {
      setTimeout(() => {
        element.style.display = 'none';
        resolve();
      }, duration);
    });
  }
}

// CSS for micro-interactions
const microInteractionCSS = `
@keyframes ripple-effect {
  to {
    transform: scale(4);
    opacity: 0;
  }
}

.skeleton-line {
  height: 12px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s infinite;
  border-radius: 4px;
  margin-bottom: 8px;
}

.skeleton-card {
  display: flex;
  gap: 12px;
  padding: 16px;
}

.skeleton-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s infinite;
}

.skeleton-content {
  flex: 1;
}

.skeleton-list-item {
  height: 16px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s infinite;
  border-radius: 4px;
  margin-bottom: 12px;
}

@keyframes skeleton-loading {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.mouse-focus *:focus {
  outline: none;
}

.lazy {
  opacity: 0;
  transition: opacity 0.3s;
}

.lazy.loaded {
  opacity: 1;
}

/* Enhanced focus styles */
*:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
  border-radius: 4px;
}

/* Smooth transforms for better performance */
* {
  transform-style: preserve-3d;
  backface-visibility: hidden;
}
`;

// Add the CSS to the document
const style = document.createElement('style');
style.textContent = microInteractionCSS;
document.head.appendChild(style);

// Initialize micro-interactions when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new MicroInteractions();
  });
} else {
  new MicroInteractions();
}

// Export for use in other modules
window.MicroInteractions = MicroInteractions;