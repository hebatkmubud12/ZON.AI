document.addEventListener('DOMContentLoaded', () => {
    // Standardize all element selectors
    const sidebar = document.getElementById('sidebar');
    const sidebarDesktopToggle = document.getElementById('sidebarDesktopToggle');
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const newChatBtn = document.getElementById('newChatBtn');
    const chatArea = document.getElementById('chatArea');
    const messagesContainer = document.getElementById('messagesContainer');
    const chatInput = document.getElementById('userInput'); // Maps to HTML ID
    const sendBtn = document.getElementById('sendBtn');
    
    let chats = [];
    try {
        const storedChats = localStorage.getItem('zon_chats');
        chats = storedChats ? JSON.parse(storedChats) : [];
        if (!Array.isArray(chats)) chats = [];
    } catch (e) {
        console.error("Failed to parse chats:", e);
        chats = [];
    }
    
    let currentThreadId = localStorage.getItem('currentThreadId');
    let isPendingChat = true;

    // Desktop Sidebar Toggle
    if (sidebarDesktopToggle && sidebar) {
        sidebarDesktopToggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
            localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
        });

        const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
        if (isCollapsed) sidebar.classList.add('collapsed');
    }

    // Mobile Sidebar Toggle
    if (mobileMenuToggle && sidebar && sidebarOverlay) {
        mobileMenuToggle.addEventListener('click', () => {
            const isActive = sidebar.classList.contains('active');
            if (isActive) {
                sidebar.classList.remove('active');
                sidebarOverlay.classList.remove('active');
                mobileMenuToggle.classList.remove('active');
            } else {
                sidebar.classList.add('active');
                sidebarOverlay.classList.add('active');
                mobileMenuToggle.classList.add('active');
            }
        });
    }

    // Close buttons & triggers
    [sidebarToggle, sidebarOverlay].forEach(trigger => {
        if (trigger) {
            trigger.addEventListener('click', () => {
                sidebar.classList.remove('active');
                sidebarOverlay.classList.remove('active');
                if (mobileMenuToggle) mobileMenuToggle.classList.remove('active');
            });
        }
    });

    // New Chat Button logic
    if (newChatBtn) {
        newChatBtn.addEventListener('click', () => {
            createNewChat();
        });
    }

    function createNewChat() {
        if (messagesContainer) messagesContainer.innerHTML = '';
        const welcome = document.querySelector('.welcome-container');
        if (welcome) welcome.style.display = 'block';
        if (chatInput) {
            chatInput.value = '';
            chatInput.style.height = 'auto';
        }
        isPendingChat = true;
        currentThreadId = `zon-session-${Date.now()}`;
        localStorage.setItem('currentThreadId', currentThreadId);
        
        renderChatList();
        showChatView();
    }

    // Auto-resize textarea
    if (chatInput) {
        chatInput.addEventListener('input', () => {
            chatInput.style.height = 'auto';
            chatInput.style.height = chatInput.scrollHeight + 'px';
        });
    }

    // Send message logic
    function sendMessage() {
        if (!chatInput) return;
        const text = chatInput.value.trim();
        if (text) {
            const isFirstUserMessage = messagesContainer ? messagesContainer.querySelectorAll('.message.user').length === 0 : true;

            addMessage(text, 'user');
            chatInput.value = '';
            chatInput.style.height = 'auto';
            
            // Clear attachments
            attachedFiles = [];
            if (filePreviewArea) filePreviewArea.innerHTML = '';
            
            if (isPendingChat) isPendingChat = false;

            // Show Thinking Indicator
            const loadingMsg = addMessage("Zon AI sedang berpikir...", 'ai loading');
            
            const processTracker = document.getElementById('processTracker');
            const processSteps = document.getElementById('processSteps');
            if (processTracker) processTracker.style.display = 'flex';
            if (processSteps) processSteps.innerHTML = `
                <div class="step-node active" id="step-check"><div class="step-dot"></div>Analisis</div>
                <div class="step-node" id="step-decompose"><div class="step-dot"></div>Decomposition</div>
                <div class="step-node" id="step-agent"><div class="step-dot"></div>Research</div>
                <div class="step-node" id="step-reflect"><div class="step-dot"></div>Reflection</div>
            `;

            const apiUrl = window.location.protocol === 'file:' ? 'http://localhost:5000/api/chat' : '/api/chat';
            fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: text,
                    thread_id: currentThreadId
                })
            })
            .then(async (response) => {
                loadingMsg.remove();
                if (!response.ok) {
                    throw new Error("HTTP error " + response.status);
                }
                if (!response.body) throw new Error("No response body");

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let aiMsg = null;
                let fullContent = "";
                let buffer = "";

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    let boundary = buffer.indexOf('\n');
                    
                    while (boundary !== -1) {
                        const line = buffer.slice(0, boundary);
                        buffer = buffer.slice(boundary + 1);
                        
                        if (line.trim().startsWith('data: ')) {
                            try {
                                const payload = JSON.parse(line.trim().slice(6));
                                const data = payload.response;

                                // Pastikan data selalu berupa string
                                const dataStr = (typeof data === 'string') ? data
                                    : (Array.isArray(data) ? data.map(p => (typeof p === 'string' ? p : (p && p.text ? p.text : ''))).join('') 
                                    : (data ? String(data) : null));

                                if (dataStr && dataStr.startsWith('__STATUS__:')) {
                                    const node = dataStr.split(':')[1];
                                    updateProcessStep(node);
                                } else if (dataStr && dataStr.startsWith('__PLAN__:')) {
                                    const plan = dataStr.slice(8);
                                    addPlanNotice(plan);
                                } else if (dataStr) {
                                    if (!aiMsg) aiMsg = addMessage('', 'ai');
                                    fullContent += dataStr;
                                    aiMsg.querySelector('.message-content').innerText = fullContent;
                                    if (chatArea) chatArea.scrollTo({ top: chatArea.scrollHeight, behavior: 'smooth' });
                                } else if (payload.error) {
                                    if (!aiMsg) aiMsg = addMessage('', 'ai error');
                                    aiMsg.querySelector('.message-content').innerText = String(payload.error);
                                }
                            } catch (e) {
                                console.error("Error parsing SSE data:", e, line);
                            }
                        }
                        boundary = buffer.indexOf('\n');
                    }
                }

                if (processTracker) {
                    setTimeout(() => {
                        processTracker.style.opacity = '0';
                        setTimeout(() => { processTracker.style.display = 'none'; processTracker.style.opacity = '1'; }, 500);
                    }, 2000);
                }

                if (isFirstUserMessage) {
                    saveChat(currentThreadId, text, []);
                }
                
                // Update messages in general for the chat
                updateChatMessages(currentThreadId);
            })
            .catch(err => {
                loadingMsg.remove();
                addMessage("Koneksi terputus. Pastikan backend server sudah dijalankan.", 'ai error');
                console.error(err);
            });
        }
    }

    function addMessage(text, type) {
        if (!messagesContainer) return;
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message');
        if (type) {
            type.split(' ').forEach(cls => messageDiv.classList.add(cls));
        }
        
        const index = messagesContainer.children.length;
        messageDiv.style.animationDelay = `${index * 0.1}s`;

        messageDiv.innerHTML = `
            <div class="message-content">${text}</div>
        `;
        messagesContainer.appendChild(messageDiv);
        
        if (chatArea) {
            chatArea.scrollTo({
                top: chatArea.scrollHeight,
                behavior: 'smooth'
            });
        }

        // Hide welcome card if there are messages
        const welcome = document.querySelector('.welcome-container');
        if (welcome && messagesContainer.children.length > 0) {
            welcome.style.opacity = '0';
            setTimeout(() => {
                welcome.style.display = 'none';
            }, 600);
        }
        return messageDiv;
    }

    function loadChats() {
        if (chats.length > 0) {
            if (!currentThreadId) {
                currentThreadId = chats[0].id;
                localStorage.setItem('currentThreadId', currentThreadId);
            }
            renderChatList();
            const currentChat = chats.find(c => c.id === currentThreadId);
            if (currentChat && currentChat.messages.length > 0) {
                renderMessages(currentChat.messages);
                isPendingChat = false;
            } else {
                createNewChat();
            }
        } else {
            createNewChat();
        }
    }

    function saveChat(id, title, messages) {
        const existingIndex = chats.findIndex(c => c.id === id);
        if (existingIndex >= 0) {
            chats[existingIndex].title = title;
            if (messages.length > 0) chats[existingIndex].messages = messages;
        } else {
            chats.unshift({ id, title, messages });
        }
        localStorage.setItem('zon_chats', JSON.stringify(chats));
        renderChatList();
    }

    function updateChatMessages(id) {
        const chat = chats.find(c => c.id === id);
        if (chat) {
            const currentMessages = [];
            messagesContainer.querySelectorAll('.message').forEach(msgDiv => {
                if (!msgDiv.classList.contains('loading')) {
                    currentMessages.push({
                        text: msgDiv.querySelector('.message-content').innerText,
                        type: Array.from(msgDiv.classList).filter(c => c !== 'message').join(' ')
                    });
                }
            });
            chat.messages = currentMessages;
            localStorage.setItem('zon_chats', JSON.stringify(chats));
        }
    }

    function renderChatList() {
        const activeChatList = document.getElementById('activeChatList');
        if (!activeChatList) return;
        activeChatList.innerHTML = '';

        chats.forEach(chat => {
            const item = document.createElement('li');
            item.className = `chat-item ${chat.id === currentThreadId ? 'active' : ''}`;
            item.innerHTML = `
                <svg class="chat-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
                <span class="chat-text">${chat.title}</span>
                <div class="chat-item-actions">
                    <button class="action-btn edit" title="Edit">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button class="action-btn delete" title="Hapus">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            `;

            item.addEventListener('click', (e) => {
                if (e.target.closest('.action-btn')) return;
                switchChat(chat.id);
            });

            item.querySelector('.delete').addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('Hapus percakapan ini?')) {
                    deleteChat(chat.id);
                }
            });

            item.querySelector('.edit').addEventListener('click', (e) => {
                e.stopPropagation();
                const newTitle = prompt('Masukkan nama baru untuk percakapan:', chat.title);
                if (newTitle && newTitle.trim() !== "") {
                    chat.title = newTitle.trim();
                    localStorage.setItem('zon_chats', JSON.stringify(chats));
                    renderChatList();
                }
            });

            activeChatList.appendChild(item);
        });
    }

    function switchChat(id) {
        currentThreadId = id;
        localStorage.setItem('currentThreadId', id);
        isPendingChat = false;
        
        const chat = chats.find(c => c.id === id);
        if (chat) {
            renderMessages(chat.messages);
        }
        renderChatList();
        showChatView();
    }

    function renderMessages(messages) {
        if (!messagesContainer) return;
        messagesContainer.innerHTML = '';
        if (messages.length === 0) {
            const welcome = document.querySelector('.welcome-container');
            if (welcome) welcome.style.display = 'block';
            return;
        }
        
        const welcome = document.querySelector('.welcome-container');
        if (welcome) welcome.style.display = 'none';

        messages.forEach(msg => {
            addMessage(msg.text, msg.type);
        });
    }

    function deleteChat(id) {
        chats = chats.filter(c => c.id !== id);
        localStorage.setItem('zon_chats', JSON.stringify(chats));
        if (currentThreadId === id) {
            if (chats.length > 0) {
                switchChat(chats[0].id);
            } else {
                createNewChat();
            }
        } else {
            renderChatList();
        }
    }

    // simulateAIResponse removed in favor of real API in sendMessage()

    // User Profile Interaction
    const userProfile = document.getElementById('userProfile');
    if (userProfile) {
        userProfile.addEventListener('click', () => {
            userProfile.classList.toggle('active');
            
            // Optional: Auto-remove after a short animation period if it's just a pulse
            // setTimeout(() => userProfile.classList.remove('active'), 1000);
        });
    }

    sendBtn.addEventListener('click', sendMessage);

    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Element selection for file attachment
    const fileInput = document.getElementById('fileInput');
    const attachBtn = document.getElementById('attachBtn');
    const filePreviewArea = document.getElementById('filePreviewArea');
    let attachedFiles = [];

    if (attachBtn && fileInput) {
        attachBtn.addEventListener('click', () => {
            fileInput.click();
        });

        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            let promptAppend = "";
            files.forEach(file => {
                if (!attachedFiles.some(f => f.name === file.name)) {
                    attachedFiles.push(file);
                    addFileChip(file);
                    promptAppend += ` [File: ${file.name}]`;
                }
            });
            
            if (promptAppend && chatInput) {
                chatInput.value += (chatInput.value.trim() ? " " : "") + promptAppend.trim();
                // Trigger auto-resize
                chatInput.dispatchEvent(new Event('input'));
            }
            
            fileInput.value = '';
        });
    }

    function addFileChip(file) {
        const chip = document.createElement('div');
        chip.className = 'file-chip';
        chip.innerHTML = `
            <span>${file.name}</span>
            <button class="remove-file-btn" title="Hapus">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="12" x2="18" y2="12"></line>
                </svg>
            </button>
        `;

        chip.querySelector('.remove-file-btn').addEventListener('click', () => {
            attachedFiles = attachedFiles.filter(f => f.name !== file.name);
            chip.remove();
        });

        filePreviewArea.appendChild(chip);
    }

    // Zon Logic & Settings View Switching & Nav Active State
    const zonLogicLink = document.getElementById('zonLogicLink');
    const settingsLink = document.getElementById('settingsLink');
    const zonLogicArea = document.getElementById('zonLogicArea');
    const settingsArea = document.getElementById('settingsArea');
    const btnBackSettings = document.getElementById('btnBackSettings');
    const promptColumn = document.querySelector('.prompt-column');
    
    // Helper to un-focus chat items
    function clearActiveChatItems() {
        document.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active'));
    }

    // Helper to un-focus nav items
    function clearActiveNavItems() {
        if(zonLogicLink) zonLogicLink.classList.remove('active-nav');
        if(settingsLink) settingsLink.classList.remove('active-nav');
    }

    function showZonLogic() {
        if (chatArea) chatArea.style.display = 'none';
        if (promptColumn) promptColumn.style.display = 'none';
        if (settingsArea) settingsArea.style.display = 'none';
        if (zonLogicArea) zonLogicArea.style.display = 'flex';
        
        clearActiveChatItems();
        clearActiveNavItems();
        if(zonLogicLink) zonLogicLink.classList.add('active-nav');
    }

    function showSettingsView() {
        if (chatArea) chatArea.style.display = 'none';
        if (promptColumn) promptColumn.style.display = 'none';
        if (zonLogicArea) zonLogicArea.style.display = 'none';
        if (settingsArea) settingsArea.style.display = 'flex';
        
        clearActiveChatItems();
        clearActiveNavItems();
        if(settingsLink) settingsLink.classList.add('active-nav');
    }

    function showChatView() {
        if (chatArea) chatArea.style.display = 'flex';
        if (promptColumn) promptColumn.style.display = 'block'; 
        if (zonLogicArea) zonLogicArea.style.display = 'none';
        if (settingsArea) settingsArea.style.display = 'none';
        clearActiveNavItems(); // When in chat, none of the system nav links should be active
    }

    // Profile Dropdown Logic
    const userProfileBtn = document.getElementById('userProfile');
    const profileDropdown = document.getElementById('profileDropdown');

    if (userProfileBtn && profileDropdown) {
        userProfileBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent document click from immediately closing it
            const isVisible = profileDropdown.style.display === 'block';
            profileDropdown.style.display = isVisible ? 'none' : 'block';
        });

        // Close dropdown when clicking anywhere else
        document.addEventListener('click', (e) => {
            if (!profileDropdown.contains(e.target) && e.target !== userProfileBtn) {
                profileDropdown.style.display = 'none';
            }
        });
    }

    if (zonLogicLink) {
        zonLogicLink.addEventListener('click', (e) => {
            e.preventDefault();
            showZonLogic();
            if (profileDropdown) profileDropdown.style.display = 'none'; // Close dropdown on nav
        });
    }
    
    if (settingsLink) {
        settingsLink.addEventListener('click', (e) => {
            e.preventDefault();
            showSettingsView();
            if (profileDropdown) profileDropdown.style.display = 'none'; // Close dropdown on nav
        });
    }

    // Direct Settings link from profile dropdown
    const menuSettings = document.getElementById('menuSettings');
    if (menuSettings) {
        menuSettings.addEventListener('click', (e) => {
            e.preventDefault();
            showSettingsView();
            if (profileDropdown) profileDropdown.style.display = 'none';
        });
    }

    if (btnBackSettings) {
        btnBackSettings.addEventListener('click', (e) => {
            e.preventDefault();
            showChatView();
        });
    }

    // Hook into new chat button to show chat view
    if (newChatBtn) {
        newChatBtn.addEventListener('click', () => {
            showChatView();
        });
    }

    // Make sure clicking a chat item switches back to chat view
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.attributeName === 'class') {
                const target = mutation.target;
                if (target.classList.contains('chat-item') && target.classList.contains('active')) {
                    showChatView();
                }
            }
        });
    });

    const activeChatList = document.getElementById('activeChatList');
    if(activeChatList) {
        observer.observe(activeChatList, { attributes: true, subtree: true, attributeFilter: ['class'] });
    }

    // Initialize Profile from SessionStorage
    function initializeProfile() {
        const userEmail = sessionStorage.getItem('zon_user');
        
        // Clean up old localStorage if exists
        if (localStorage.getItem('zon_user')) {
            localStorage.removeItem('zon_user');
        }

        const dropdownName = document.getElementById('dropdownName');
        const dropdownEmail = document.getElementById('dropdownEmail');
        const userProfileBtn = document.getElementById('userProfile');
        const dropdownTier = document.getElementById('dropdownTier');
        const tierText = document.getElementById('tierText');
        const settingsShopName = document.getElementById('settingsShopName');
        const settingsEmail = document.getElementById('settingsEmail');

        if (userEmail) {
            // Logged In State
            const name = userEmail.split('@')[0];
            const shopName = name.charAt(0).toUpperCase() + name.slice(1);
            const initials = name.substring(0, 2).toUpperCase();

            if (dropdownName) dropdownName.innerText = shopName;
            if (dropdownEmail) dropdownEmail.innerText = userEmail;
            if (userProfileBtn) {
                userProfileBtn.innerText = initials;
                userProfileBtn.title = userEmail;
                userProfileBtn.classList.add('premium-tier'); // Assume premium for login for now
            }
            if (tierText) tierText.innerText = 'Premium';
            if (dropdownTier) dropdownTier.style.display = 'flex';
            
            // Update Settings
            if (settingsShopName) settingsShopName.innerText = shopName;
            if (settingsEmail) settingsEmail.innerText = userEmail;
        } else {
            // Guest State
            if (dropdownName) dropdownName.innerText = 'Tamu';
            if (dropdownEmail) dropdownEmail.innerText = 'Belum masuk';
            if (userProfileBtn) {
                userProfileBtn.innerText = 'T';
                userProfileBtn.title = 'Tamu (Guest)';
                userProfileBtn.classList.remove('premium-tier');
            }
            if (tierText) tierText.innerText = 'Gratis';
            
            // Update Settings
            if (settingsShopName) settingsShopName.innerText = 'OnMenu Tamu';
            if (settingsEmail) settingsEmail.innerText = 'Belum masuk';
        }
    }

    // Logout Helper
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            sessionStorage.removeItem('zon_user');
            // Redirect happens naturally via href="login.html"
        });
    }

    // Helper to update process steps UI
    function updateProcessStep(nodeName) {
        const steps = ['check', 'decompose', 'agent', 'reflect'];
        const currentIndex = steps.indexOf(nodeName);
        if (currentIndex === -1) return;

        steps.forEach((step, idx) => {
            const el = document.getElementById(`step-${step}`);
            if (!el) return;
            if (idx < currentIndex) {
                el.classList.remove('active');
                el.classList.add('completed');
            } else if (idx === currentIndex) {
                el.classList.add('active');
                el.classList.remove('completed');
            } else {
                el.classList.remove('active', 'completed');
            }
        });
    }

    function addPlanNotice(planText) {
        if (!messagesContainer) return;
        const notice = document.createElement('div');
        notice.className = 'plan-notice';
        notice.innerHTML = `<strong>Strategic Plan:</strong> ${planText}`;
        messagesContainer.appendChild(notice);
        
        if (chatArea) {
            chatArea.scrollTo({
                top: chatArea.scrollHeight,
                behavior: 'smooth'
            });
        }
    }

    // Initialize UI at the very end to prevent crashes from blocking interaction
    try {
        loadChats();
        initializeProfile();
    } catch (e) {
        console.error("Critical error in loadChats:", e);
        createNewChat();
    }

});
