document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // Retro Audio Synth Engine (Web Audio API)
    // ==========================================================================
    let audioCtx = null;

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playSound(type) {
        try {
            initAudio();
            if (!audioCtx) return;
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const now = audioCtx.currentTime;
            
            if (type === 'beep') {
                // Short arcade select sound
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc.type = 'square';
                osc.frequency.setValueAtTime(880, now); // A5
                gain.gain.setValueAtTime(0.04, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                
                osc.start(now);
                osc.stop(now + 0.1);
            } 
            else if (type === 'laser') {
                // Retro laser sound for additions
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(1100, now);
                osc.frequency.exponentialRampToValueAtTime(150, now + 0.2);
                gain.gain.setValueAtTime(0.03, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                
                osc.start(now);
                osc.stop(now + 0.2);
            } 
            else if (type === 'error') {
                // Low buzz error sound
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(120, now);
                osc.frequency.setValueAtTime(90, now + 0.08);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
                
                osc.start(now);
                osc.stop(now + 0.25);
            } 
            else if (type === 'coin') {
                // Classic double-chime arcade coin insert sound
                const osc1 = audioCtx.createOscillator();
                const gain1 = audioCtx.createGain();
                osc1.connect(gain1);
                gain1.connect(audioCtx.destination);
                osc1.type = 'square';
                osc1.frequency.setValueAtTime(987.77, now); // B5
                gain1.gain.setValueAtTime(0.04, now);
                
                const osc2 = audioCtx.createOscillator();
                const gain2 = audioCtx.createGain();
                osc2.connect(gain2);
                gain2.connect(audioCtx.destination);
                osc2.type = 'square';
                osc2.frequency.setValueAtTime(1318.51, now + 0.08); // E6
                gain2.gain.setValueAtTime(0.04, now + 0.08);
                
                osc1.start(now);
                osc2.start(now + 0.08);
                
                gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                
                osc1.stop(now + 0.08);
                osc2.stop(now + 0.35);
            }
        } catch (err) {
            console.warn("Audio Context blocked or unsupported:", err);
        }
    }

    // ==========================================================================
    // State Variables (with LocalStorage persistence)
    // ==========================================================================
    // Max stock per item is 3
    const DEFAULT_STOCK = 3;
    let stocks = JSON.parse(localStorage.getItem('retrozone_stocks')) || {
        'juego-1': DEFAULT_STOCK,
        'juego-2': DEFAULT_STOCK,
        'juego-3': DEFAULT_STOCK,
        'juego-4': DEFAULT_STOCK,
        'juego-5': DEFAULT_STOCK,
        'juego-6': DEFAULT_STOCK
    };

    let cart = JSON.parse(localStorage.getItem('retrozone_cart')) || [];
    let appliedCoupon = localStorage.getItem('retrozone_coupon') || '';

    // ==========================================================================
    // DOM Element Reference Selection
    // ==========================================================================
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartToggleBtn = document.getElementById('cart-toggle-btn');
    const cartCloseBtn = document.getElementById('cart-close-btn');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartCountElement = document.getElementById('cart-count');
    const checkoutBtn = document.getElementById('btn-checkout');

    // Cart Breakdown Elements
    const cartSubtotalElement = document.getElementById('cart-subtotal');
    const cartDiscountRow = document.getElementById('row-discount');
    const cartDiscountElement = document.getElementById('cart-discount');
    const cartIgvElement = document.getElementById('cart-igv');
    const cartTotalElement = document.getElementById('cart-total');

    // Coupon Elements
    const couponInput = document.getElementById('cart-coupon-input');
    const couponApplyBtn = document.getElementById('cart-coupon-btn');
    const couponMsg = document.getElementById('cart-coupon-msg');

    // Custom Receipt Modal Elements
    const receiptModal = document.getElementById('receipt-modal');
    const receiptCloseBtn = document.getElementById('receipt-close-btn');
    const receiptDate = document.getElementById('receipt-date');
    const receiptNumber = document.getElementById('receipt-number');
    const receiptItemsList = document.getElementById('receipt-items-list');
    const receiptSubtotal = document.getElementById('receipt-subtotal');
    const receiptDiscountRow = document.getElementById('receipt-row-discount');
    const receiptDiscount = document.getElementById('receipt-discount');
    const receiptIgv = document.getElementById('receipt-igv');
    const receiptTotal = document.getElementById('receipt-total');

    // Warning Toast Element
    const toast = document.getElementById('arcade-toast');
    const toastText = document.getElementById('arcade-toast-text');

    // ==========================================================================
    // Event Handler Connections
    // ==========================================================================
    
    // Attach click listeners to "Añadir al carrito" buttons in gallery
    const addButtons = document.querySelectorAll('.tarjeta-juego button');
    addButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const card = e.target.closest('.tarjeta-juego');
            if (!card) return;

            const id = card.id;
            const name = card.querySelector('h3').innerText;
            const priceText = card.querySelector('.precio').innerText;
            const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));

            const success = addToCart(id, name, price);
            if (success) {
                playSound('laser');
                animateCartCount();
                openCart();
            }
        });
    });

    // Toggle Sidebar controls
    cartToggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        playSound('beep');
        toggleCart();
    });

    cartCloseBtn.addEventListener('click', () => {
        playSound('beep');
        closeCart();
    });

    cartOverlay.addEventListener('click', () => {
        playSound('beep');
        closeCart();
    });

    // Coupon verification listeners
    couponApplyBtn.addEventListener('click', () => {
        playSound('beep');
        applyCouponCode(couponInput.value);
    });

    couponInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            playSound('beep');
            applyCouponCode(couponInput.value);
        }
    });

    // Checkout button listener
    checkoutBtn.addEventListener('click', () => {
        if (cart.length === 0) {
            playSound('error');
            showArcadeToast('EL CARRITO ESTÁ VACÍO');
            return;
        }
        processCheckout();
    });

    // Close Receipt Modal
    receiptCloseBtn.addEventListener('click', () => {
        playSound('coin');
        closeReceiptModal();
    });

    // ==========================================================================
    // Core Shopping Cart Logic & Stock Management
    // ==========================================================================
    
    function getAvailableStock(id) {
        const cartItem = cart.find(item => item.id === id);
        const cartQty = cartItem ? cartItem.quantity : 0;
        // Available stock is total pool stock minus what is currently in cart
        return Math.max(0, stocks[id] - cartQty);
    }

    function addToCart(id, name, price) {
        const itemStockLimit = stocks[id];
        const existingItem = cart.find(item => item.id === id);
        const currentCartQty = existingItem ? existingItem.quantity : 0;

        if (currentCartQty >= itemStockLimit) {
            playSound('error');
            showArcadeToast(`¡STOCK MÁXIMO ALCANZADO PARA ${name.toUpperCase()}!`);
            return false;
        }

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
        return true;
    }

    function changeQuantity(id, change) {
        const item = cart.find(item => item.id === id);
        if (!item) return;

        if (change > 0) {
            // Check stock limit
            const totalStock = stocks[id];
            if (item.quantity >= totalStock) {
                playSound('error');
                showArcadeToast(`LIMITE DE STOCK ALCANZADO (${totalStock} UNID.)`);
                return;
            }
            playSound('beep');
        } else {
            playSound('beep');
        }

        item.quantity += change;

        if (item.quantity <= 0) {
            cart = cart.filter(i => i.id !== id);
        }

        saveAndRender();
    }

    function removeFromCart(id) {
        playSound('laser');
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

    // ==========================================================================
    // Coupon Validation Logic
    // ==========================================================================
    
    function applyCouponCode(code) {
        const cleanedCode = code.trim().toUpperCase();
        if (cleanedCode === '') {
            showCouponMessage('Ingresa un código.', 'error');
            playSound('error');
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
            playSound('error');
            saveAndRender();
        }
    }

    function showCouponMessage(msg, type) {
        couponMsg.innerText = msg;
        couponMsg.className = 'cart-coupon-message ' + type;
    }

    // ==========================================================================
    // Calculation Helper Functions
    // ==========================================================================
    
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

    // ==========================================================================
    // Checkout Processing & Receipt Modal Layout
    // ==========================================================================
    
    function processCheckout() {
        playSound('coin');

        const subtotal = calculateSubtotal();
        const discount = calculateDiscount(subtotal);
        const baseImponible = subtotal - discount;
        const igv = calculateIgv(baseImponible);
        const total = baseImponible + igv;

        // Deduct purchased quantities permanently from the stocks pool
        cart.forEach(item => {
            stocks[item.id] = Math.max(0, stocks[item.id] - item.quantity);
        });
        // Persist depleted stock pool
        localStorage.setItem('retrozone_stocks', JSON.stringify(stocks));

        // Format Date
        const dateObj = new Date();
        const dateString = `${String(dateObj.getDate()).padStart(2, '0')}/${String(dateObj.getMonth() + 1).padStart(2, '0')}/${dateObj.getFullYear()} ${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;
        
        // Random Receipt ID
        const receiptNum = String(Math.floor(Math.random() * 900000) + 100000);

        // Populate Receipt Modal HTML fields
        receiptDate.innerText = dateString;
        receiptNumber.innerText = receiptNum;
        
        receiptItemsList.innerHTML = '';
        cart.forEach(item => {
            const itemRow = document.createElement('div');
            itemRow.classList.add('receipt-item-row');
            itemRow.innerHTML = `
                <span>${item.name} (x${item.quantity})</span>
                <span>$${(item.price * item.quantity).toFixed(2)} USD</span>
            `;
            receiptItemsList.appendChild(itemRow);
        });

        receiptSubtotal.innerText = `$${subtotal.toFixed(2)} USD`;
        if (discount > 0) {
            receiptDiscount.innerText = `-$${discount.toFixed(2)} USD`;
            receiptDiscountRow.style.display = 'flex';
        } else {
            receiptDiscountRow.style.display = 'none';
        }
        receiptIgv.innerText = `$${igv.toFixed(2)} USD`;
        receiptTotal.innerText = `$${total.toFixed(2)} USD`;

        // Hide cart sidebar and show receipt modal
        closeCart();
        receiptModal.classList.add('active');
    }

    function closeReceiptModal() {
        receiptModal.classList.remove('active');
        // Clear cart values and update layouts
        clearCart();
    }

    // ==========================================================================
    // UI Notification & Toast Alert
    // ==========================================================================
    let toastTimeout = null;
    function showArcadeToast(message) {
        toastText.innerText = message;
        toast.classList.add('active');
        
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.remove('active');
        }, 3000);
    }

    // ==========================================================================
    // View Rendering & State Synchronization
    // ==========================================================================
    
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

    function animateCartCount() {
        cartCountElement.classList.add('pulse-anim');
        setTimeout(() => {
            cartCountElement.classList.remove('pulse-anim');
        }, 300);
    }

    // Synchronize gallery stock displays and add buttons states
    function updateGalleryStocks() {
        const games = ['juego-1', 'juego-2', 'juego-3', 'juego-4', 'juego-5', 'juego-6'];
        
        games.forEach(id => {
            const stockNumSpan = document.getElementById(`stock-${id}`);
            const card = document.getElementById(id);
            if (!card) return;
            const addButton = card.querySelector('button');
            
            const remainingStock = getAvailableStock(id);
            
            if (stockNumSpan) {
                stockNumSpan.innerText = remainingStock;
                
                // Toggle color highlight for low stock
                if (remainingStock === 0) {
                    stockNumSpan.parentElement.className = 'stock-info exhausted';
                    stockNumSpan.parentElement.innerHTML = 'Stock: <span class="stock-num" id="stock-' + id + '">AGOTADO</span>';
                } else if (remainingStock === 1) {
                    stockNumSpan.parentElement.className = 'stock-info critical';
                } else {
                    stockNumSpan.parentElement.className = 'stock-info';
                }
            }

            if (addButton) {
                if (remainingStock <= 0) {
                    addButton.innerText = 'AGOTADO';
                    addButton.disabled = true;
                    addButton.classList.add('btn-exhausted');
                } else {
                    addButton.innerText = 'Añadir al carrito';
                    addButton.disabled = false;
                    addButton.classList.remove('btn-exhausted');
                }
            }
        });
    }

    function renderCart() {
        // Clear items display
        cartItemsContainer.innerHTML = '';

        // Synchronize layout stocks
        updateGalleryStocks();

        // Update count badge
        const itemCount = calculateItemCount();
        cartCountElement.innerText = itemCount;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="cart-empty-message">¡El carrito está vacío!</p>';
            cartSubtotalElement.innerText = '$0.00 USD';
            cartDiscountRow.style.display = 'none';
            cartIgvElement.innerText = '$0.00 USD';
            cartTotalElement.innerText = '$0.00 USD';
            return;
        }

        // Render products
        cart.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.classList.add('cart-item');
            
            // Assign custom tints
            let itemColorClass = '';
            if (item.id === 'juego-1') itemColorClass = 'tint-pink';
            else if (item.id === 'juego-2') itemColorClass = 'tint-green';
            else if (item.id === 'juego-3') itemColorClass = 'tint-yellow';
            else if (item.id === 'juego-4') itemColorClass = 'tint-cyan';
            else if (item.id === 'juego-5') itemColorClass = 'tint-purple';
            else if (item.id === 'juego-6') itemColorClass = 'tint-orange';

            // Disable plus button if item reaches total stock limit in cart
            const totalStock = stocks[item.id];
            const isPlusDisabled = item.quantity >= totalStock ? 'disabled' : '';

            itemElement.innerHTML = `
                <div class="cart-item-info ${itemColorClass}">
                    <span class="cart-item-name">${item.name}</span>
                    <span class="cart-item-price">$${(item.price * item.quantity).toFixed(2)} USD</span>
                </div>
                <div class="cart-item-controls">
                    <div class="qty-controls">
                        <button class="btn-qty btn-minus" data-id="${item.id}">-</button>
                        <span class="qty-val">${item.quantity}</span>
                        <button class="btn-qty btn-plus" data-id="${item.id}" ${isPlusDisabled}>+</button>
                    </div>
                    <button class="btn-remove" data-id="${item.id}">Eliminar</button>
                </div>
            `;
            cartItemsContainer.appendChild(itemElement);
        });

        // Event listener mappings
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

        // Compute pricing numbers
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

        // Sync coupon text elements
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

    // Initial Render Call
    renderCart();
});
