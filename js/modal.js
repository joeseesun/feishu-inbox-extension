// Modal functionality for donation popup
(function() {
    console.log('🎯 Modal script loaded');
    
    function initModal() {
        console.log('🔧 Initializing modal...');
        const donateButton = document.getElementById('donateButton');
        const donateModal = document.getElementById('donateModal');
        const closeModal = document.getElementById('closeModal');
        const qrImage = document.getElementById('donationQrImage');
        const qrFallback = document.getElementById('qrFallback');
        
        console.log('📝 Elements found:', {
            button: !!donateButton,
            modal: !!donateModal, 
            closeBtn: !!closeModal,
            qrImg: !!qrImage,
            fallback: !!qrFallback
        });
        
        // Handle QR image loading error
        if (qrImage && qrFallback) {
            qrImage.addEventListener('error', function() {
                qrImage.style.display = 'none';
                qrFallback.style.display = 'block';
            });
        }
        
        if (donateButton && donateModal && closeModal) {
            let isModalVisible = false;
            
            // Auto-hide after 5 seconds when shown
            function autoHideModal() {
                setTimeout(() => {
                    if (isModalVisible) {
                        donateModal.style.display = 'none';
                        isModalVisible = false;
                    }
                }, 5000);
            }
            
            // Show modal on click and auto-hide
            donateButton.addEventListener('click', function(e) {
                e.preventDefault();
                console.log('🖱️ Donate button clicked');
                isModalVisible = true;
                donateModal.style.display = 'flex';
                console.log('📱 Modal display set to:', donateModal.style.display);
                autoHideModal();
            });
            
            // Show modal on hover with 1 second delay
            let hoverShowTimeout;
            
            donateButton.addEventListener('mouseenter', function(e) {
                hoverShowTimeout = setTimeout(() => {
                    isModalVisible = true;
                    donateModal.style.display = 'flex';
                    console.log('🖱️ Modal shown after hover delay');
                }, 1000); // 1 second delay
            });
            
            // Hide modal when mouse leaves both button and modal
            let hoverTimeout;
            
            donateButton.addEventListener('mouseleave', function(e) {
                // Cancel the show delay if mouse leaves before delay completes
                clearTimeout(hoverShowTimeout);
                
                hoverTimeout = setTimeout(() => {
                    if (!donateModal.matches(':hover')) {
                        donateModal.style.display = 'none';
                        isModalVisible = false;
                    }
                }, 100);
            });
            
            donateModal.addEventListener('mouseenter', function(e) {
                clearTimeout(hoverTimeout);
            });
            
            donateModal.addEventListener('mouseleave', function(e) {
                donateModal.style.display = 'none';
                isModalVisible = false;
            });
            
            // Close button functionality
            closeModal.addEventListener('click', function() {
                donateModal.style.display = 'none';
                isModalVisible = false;
            });
            
            // Click outside to close
            donateModal.addEventListener('click', function(e) {
                if (e.target === donateModal) {
                    donateModal.style.display = 'none';
                    isModalVisible = false;
                }
            });
            
            // ESC key to close
            document.addEventListener('keydown', function(e) {
                if (e.key === 'Escape' && isModalVisible) {
                    donateModal.style.display = 'none';
                    isModalVisible = false;
                }
            });
        }
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initModal);
    } else {
        initModal();
    }
})();