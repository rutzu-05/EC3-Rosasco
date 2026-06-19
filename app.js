document.addEventListener('DOMContentLoaded', () => {
    // State
    let cart = JSON.parse(localStorage.getItem('retrozone_cart')) || [];
    let appliedCoupon = localStorage.getItem('retrozone_coupon') || '';

    // DOM Elements
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartToggleBtn = document.getElementById('cart-toggle-btn');
    const cartCloseBtn = document.getElementById('cart-close-btn');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartCountElement = document.getElementById('cart-count');
    const checkoutBtn = document.getElementById('btn-checkout');

    // Cart Bill Elements
    const cartSubtotalElement = document.getElementById('cart-subtotal');
    const cartDiscountRow = document.getElementById('row-discount');
    const cartDiscountElement = document.getElementById('cart-discount');
    const cartIgvElement = document.getElementById('cart-igv');
    const cartTotalElement = document.getElementById('cart-total');

    // Coupon Elements
    const couponInput = document.getElementById('cart-coupon-input');
    const couponApplyBtn = document.getElementById('cart-coupon-btn');
    const couponMsg = document.getElementById('cart-coupon-msg');

    // Attach Event Listeners to "Añadir al carrito" buttons
    const addButtons = document.querySelectorAll('.tarjeta-juego button');
    addButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const card = e.target.closest('.tarjeta-juego');
            if (!card) return;

            const id = card.id;
            const name = card.querySelector('h3').innerText;
            const priceText = card.querySelector('.precio').innerText;
            // Extract numerical value from "Precio: $15.00 USD"
            const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));

            addToCart(id, name, price);
            animateCartCount();
            openCart();
        });
    });

    // Toggle Cart Sidebar
    cartToggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleCart();
    });

    cartCloseBtn.addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);

    // Coupon Apply Event Listener
    couponApplyBtn.addEventListener('click', () => {
        applyCouponCode(couponInput.value);
    });

    // Support applying coupon when pressing Enter
    couponInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            applyCouponCode(couponInput.value);
        }
    });

    function applyCouponCode(code) {
        const cleanedCode = code.trim().toUpperCase();
        if (cleanedCode === '') {
            showCouponMessage('Ingresa un código.', 'error');
            return;
        }

        if (cleanedCode === 'RETRO10' || cleanedCode === 'NEOGEO20') {
            appliedCoupon = cleanedCode;
            localStorage.setItem('retrozone_coupon', appliedCoupon);
            const discountPercent = cleanedCode === 'RETRO10' ? '10%' : '20%';
            showCouponMessage(`¡Cupón ${cleanedCode} aplicado (-${discountPercent})!`, 'success');
            saveAndRender();
        } else {
            showCouponMessage('Cupón no válido.', 'error');
            appliedCoupon = '';
            localStorage.removeItem('retrozone_coupon');
            saveAndRender();
        }
    }

    function showCouponMessage(msg, type) {
        couponMsg.innerText = msg;
        couponMsg.className = 'cart-coupon-message ' + type;
    }

    // Checkout button
    checkoutBtn.addEventListener('click', () => {
        if (cart.length === 0) {
            alert('¡Tu carrito está vacío! Añade un juego para empezar.');
            return;
        }

        const subtotal = calculateSubtotal();
        const discount = calculateDiscount(subtotal);
        const baseImponible = subtotal - discount;
        const igv = calculateIgv(baseImponible);
        const total = baseImponible + igv;

        // Retro Arcade completion prompt
        alert(`🎮 ¡GRACIAS POR TU COMPRA EN RETROZONE! 🎮\n\n` +
              `Subtotal: $${subtotal.toFixed(2)} USD\n` +
              (discount > 0 ? `Descuento (${appliedCoupon}): -$${discount.toFixed(2)} USD\n` : '') +
              `IGV (18%): $${igv.toFixed(2)} USD\n` +
              `Total facturado: $${total.toFixed(2)} USD\n\n` +
              `Insert Coin para continuar...`);
        clearCart();
        closeCart();
    });

    // Helper functions
    function addToCart(id, name, price) {
        const existingItem = cart.find(item => item.id === id);

        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({
                id,
                name,
                price,
                quantity: 1
            });
        }

        saveAndRender();
    }

    function changeQuantity(id, change) {
        const item = cart.find(item => item.id === id);
        if (!item) return;

        item.quantity += change;

        if (item.quantity <= 0) {
            cart = cart.filter(i => i.id !== id);
        }

        saveAndRender();
    }

    function removeFromCart(id) {
        cart = cart.filter(item => item.id !== id);
        saveAndRender();
    }

    function clearCart() {
        cart = [];
        appliedCoupon = '';
        localStorage.removeItem('retrozone_cart');
        localStorage.removeItem('retrozone_coupon');
        if (couponInput) couponInput.value = '';
        if (couponMsg) {
            couponMsg.innerText = '';
            couponMsg.className = 'cart-coupon-message';
        }
        saveAndRender();
    }

    function calculateSubtotal() {
        return cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    }

    function getDiscountPercent() {
        if (appliedCoupon === 'RETRO10') return 0.10;
        if (appliedCoupon === 'NEOGEO20') return 0.20;
        return 0.0;
    }

    function calculateDiscount(subtotal) {
        return subtotal * getDiscountPercent();
    }

    function calculateIgv(base) {
        return base * 0.18;
    }

    function calculateItemCount() {
        return cart.reduce((acc, item) => acc + item.quantity, 0);
    }

    function saveAndRender() {
        localStorage.setItem('retrozone_cart', JSON.stringify(cart));
        renderCart();
    }

    function openCart() {
        cartSidebar.classList.add('active');
        cartOverlay.classList.add('active');
    }

    function closeCart() {
        cartSidebar.classList.remove('active');
        cartOverlay.classList.remove('active');
    }

    function toggleCart() {
        cartSidebar.classList.toggle('active');
        cartOverlay.classList.toggle('active');
    }

    // Micro-animation for cart count badge
    function animateCartCount() {
        cartCountElement.classList.add('pulse-anim');
        setTimeout(() => {
            cartCountElement.classList.remove('pulse-anim');
        }, 300);
    }

    // Render cart DOM elements
    function renderCart() {
        // Clear container
        cartItemsContainer.innerHTML = '';

        // Update count badge
        const itemCount = calculateItemCount();
        cartCountElement.innerText = itemCount;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="cart-empty-message">¡El carrito está vacío!</p>';
            cartTotalElement.innerText = '$0.00 USD';
            return;
        }

        // Populate items
        cart.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.classList.add('cart-item');
            
            // Neon tint color corresponding to the game card's style
            let itemColorClass = '';
            if (item.id === 'juego-1') itemColorClass = 'tint-pink';
            else if (item.id === 'juego-2') itemColorClass = 'tint-green';
            else if (item.id === 'juego-3') itemColorClass = 'tint-yellow';
            else if (item.id === 'juego-4') itemColorClass = 'tint-cyan';
            else if (item.id === 'juego-5') itemColorClass = 'tint-purple';
            else if (item.id === 'juego-6') itemColorClass = 'tint-orange';

            itemElement.innerHTML = `
                <div class="cart-item-info ${itemColorClass}">
                    <span class="cart-item-name">${item.name}</span>
                    <span class="cart-item-price">$${(item.price * item.quantity).toFixed(2)} USD</span>
                </div>
                <div class="cart-item-controls">
                    <div class="qty-controls">
                        <button class="btn-qty btn-minus" data-id="${item.id}">-</button>
                        <span class="qty-val">${item.quantity}</span>
                        <button class="btn-qty btn-plus" data-id="${item.id}">+</button>
                    </div>
                    <button class="btn-remove" data-id="${item.id}">Eliminar</button>
                </div>
            `;
            cartItemsContainer.appendChild(itemElement);
        });

        // Event listeners for dynamic buttons inside the cart
        const minusBtns = cartItemsContainer.querySelectorAll('.btn-minus');
        const plusBtns = cartItemsContainer.querySelectorAll('.btn-plus');
        const removeBtns = cartItemsContainer.querySelectorAll('.btn-remove');

        minusBtns.forEach(btn => {
            btn.addEventListener('click', () => changeQuantity(btn.dataset.id, -1));
        });

        plusBtns.forEach(btn => {
            btn.addEventListener('click', () => changeQuantity(btn.dataset.id, 1));
        });

        removeBtns.forEach(btn => {
            btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
        });

        // Update detailed calculations
        const subtotal = calculateSubtotal();
        const discount = calculateDiscount(subtotal);
        const baseImponible = subtotal - discount;
        const igv = calculateIgv(baseImponible);
        const total = baseImponible + igv;

        cartSubtotalElement.innerText = `$${subtotal.toFixed(2)} USD`;
        
        if (discount > 0) {
            cartDiscountElement.innerText = `-$${discount.toFixed(2)} USD`;
            cartDiscountRow.style.display = 'flex';
        } else {
            cartDiscountRow.style.display = 'none';
        }
        
        cartIgvElement.innerText = `$${igv.toFixed(2)} USD`;
        cartTotalElement.innerText = `$${total.toFixed(2)} USD`;

        // Synchronize coupon elements
        if (appliedCoupon) {
            couponInput.value = appliedCoupon;
            const percentLabel = appliedCoupon === 'RETRO10' ? '10%' : '20%';
            couponMsg.innerText = `Cupón activo: ${appliedCoupon} (-${percentLabel})`;
            couponMsg.className = 'cart-coupon-message success';
        } else {
            if (!couponInput.value) {
                couponMsg.innerText = '';
                couponMsg.className = 'cart-coupon-message';
            }
        }
    }

    // Initial render on load
    renderCart();
});
