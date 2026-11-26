
const $ = (selector) => document.querySelector(selector);

const messageInput = $("#messageInput");
const sendBtn = $("#sendBtn");
const chatMessages = $("#chatMessages");
const welcome = $("#welcome");
const composerWrapper = $("#composerWrapper");

let chats = loadChats();
let currentChatId = null;
let isGenerating = false;

const defaultSettings = {
    enter: true,
    red: true,
    save: true
};

let settings = {
    ...defaultSettings,
    ...loadSettings()
};

// STORAGE

function loadChats() {
    try {
        return JSON.parse(localStorage.getItem("hellion_chats")) || [];
    } catch {
        return [];
    }
}

function loadSettings() {
    try {
        return JSON.parse(localStorage.getItem("hellion_settings")) || {};
    } catch {
        return {};
    }
}

function saveChats() {
    if (settings.save) {
        localStorage.setItem("hellion_chats", JSON.stringify(chats));
    }
}

function saveSettings() {
    localStorage.setItem("hellion_settings", JSON.stringify(settings));
}

function generateId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);
}

// CHAT MANAGEMENT

function createChat() {
    const chat = {
        id: generateId(),
        title: "Nuevo chat",
        messages: [],
        createdAt: new Date().toISOString()
    };

    chats.unshift(chat);
    currentChatId = chat.id;

    saveChats();
    renderHistory();
    renderLibrary();
    renderMessages();

    showPage("chatPage");

    return chat;
}

function getCurrentChat() {
    return chats.find(chat => chat.id === currentChatId);
}

function updateChatTitle(chat) {
    const firstMessage = chat.messages.find(
        message => message.role === "user"
    );

    if (firstMessage) {
        chat.title = firstMessage.content
            .replace(/\s+/g, " ")
            .slice(0, 45);
    }
}

function openChat(id) {
    const chat = chats.find(item => item.id === id);

    if (!chat) return;

    currentChatId = id;

    renderMessages();
    renderHistory();
    showPage("chatPage");
}

function deleteChat(id) {
    chats = chats.filter(chat => chat.id !== id);

    if (currentChatId === id) {
        currentChatId = null;
    }

    saveChats();
    renderHistory();
    renderLibrary();

    if (!currentChatId && $("#chatPage").classList.contains("active")) {
        renderMessages();
    }
}

function clearAllChats() {
    if (!confirm("¿Seguro que deseas eliminar todas tus conversaciones?")) {
        return;
    }

    chats = [];
    currentChatId = null;

    localStorage.removeItem("hellion_chats");

    renderHistory();
    renderLibrary();
    renderMessages();

    alert("Historial eliminado correctamente.");
}

// PAGE NAVIGATION

function showPage(pageId) {
    document.querySelectorAll(".page-container").forEach(page => {
        page.classList.toggle("active", page.id === pageId);
    });

    document.querySelectorAll(".nav-item[data-page]").forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.page === pageId
        );
    });

    composerWrapper.style.display =
        pageId === "chatPage" ? "block" : "none";

    $("#sidebar").classList.remove("open");

    if (pageId === "libraryPage") renderLibrary();
    if (pageId === "chatPage") renderMessages();
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// HISTORY

function renderHistory() {
    const container = $("#historyList");
    container.replaceChildren();

    chats.slice(0, 30).forEach(chat => {
        const item = document.createElement("div");

        item.className = "history-chat" +
            (chat.id === currentChatId ? " selected" : "");

        item.textContent = "◈  " + chat.title;
        item.title = chat.title;

        item.addEventListener("click", () => openChat(chat.id));

        container.appendChild(item);
    });
}

// LIBRARY

function renderLibrary(search = "") {
    const container = $("#libraryList");
    container.replaceChildren();

    const filtered = chats.filter(chat =>
        chat.title.toLowerCase().includes(search.toLowerCase())
    );

    if (!filtered.length) {
        const empty = document.createElement("p");
        empty.textContent = search
            ? "No se encontraron conversaciones."
            : "Tu biblioteca está vacía. ¡Empieza una conversación!";
        empty.style.color = "#888";
        empty.style.padding = "20px";
        container.appendChild(empty);
        return;
    }

    filtered.forEach(chat => {
        const entry = document.createElement("div");
        entry.className = "library-entry";

        const info = document.createElement("div");
        info.className = "library-info";

        const title = document.createElement("strong");
        title.textContent = chat.title;

        const date = document.createElement("span");
        date.textContent =
            new Date(chat.createdAt).toLocaleString("es-CO") +
            " · " + chat.messages.length + " mensajes";

        info.append(title, date);

        const actions = document.createElement("div");
        actions.className = "library-actions";

        const openButton = document.createElement("button");
        openButton.textContent = "ABRIR";
        openButton.addEventListener("click", () => openChat(chat.id));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "ELIMINAR";
        deleteButton.className = "delete-chat";

        deleteButton.addEventListener("click", () => {
            if (confirm("¿Eliminar esta conversación?")) {
                deleteChat(chat.id);
            }
        });

        actions.append(openButton, deleteButton);
        entry.append(info, actions);
        container.appendChild(entry);
    });
}

$("#librarySearch").addEventListener("input", event => {
    renderLibrary(event.target.value);
});

// MESSAGES

function renderMessages() {
    chatMessages.replaceChildren();

    const chat = getCurrentChat();

    const hasMessages = chat && chat.messages.length > 0;

    welcome.style.display = hasMessages ? "none" : "block";
    chatMessages.classList.toggle("visible", !!hasMessages);

    if (!hasMessages) return;

    chat.messages.forEach(message => {
        addMessageToScreen(message.role, message.content);
    });

    scrollToBottom();
}

function addMessageToScreen(role, content) {
    const message = document.createElement("div");

    message.className = "message " +
        (role === "user" ? "user" : "assistant");

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "U" : "✠";

    const body = document.createElement("div");
    body.className = "message-body";

    const author = document.createElement("div");
    author.className = "message-author";
    author.textContent = role === "user" ? "YOU" : "HELLION AI";

    const text = document.createElement("div");
    text.textContent = content;

    body.append(author, text);
    message.append(avatar, body);

    chatMessages.appendChild(message);

    return message;
}

function scrollToBottom() {
    window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth"
    });
}

// SEND MESSAGE

async function sendMessage(customMessage = null) {
    if (isGenerating) return;

    const content = (
        customMessage || messageInput.value
    ).trim();

    if (!content) return;

    if (!currentChatId || !getCurrentChat()) {
        createChat();
    }

    const chat = getCurrentChat();

    if (!chat) return;

    messageInput.value = "";
    messageInput.style.height = "auto";

    welcome.style.display = "none";
    chatMessages.classList.add("visible");

    chat.messages.push({
        role: "user",
        content
    });

    updateChatTitle(chat);

    saveChats();
    renderHistory();

    addMessageToScreen("user", content);

    const loading = document.createElement("div");
    loading.className = "typing";
    loading.textContent = "✠ HELLION está pensando...";
    chatMessages.appendChild(loading);

    isGenerating = true;
    sendBtn.disabled = true;

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messages: chat.messages.map(message => ({
                    role: message.role,
                    content: message.content
                }))
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Error de conexión con OpenAI.");
        }

        const answer = data.answer;

        if (!answer) {
            throw new Error("HELLION no recibió una respuesta válida.");
        }

        loading.remove();

        chat.messages.push({
            role: "assistant",
            content: answer
        });

        addMessageToScreen("assistant", answer);

        saveChats();
        renderHistory();

    } catch (error) {
        loading.remove();

        const errorBox = addMessageToScreen(
            "assistant",
            "No pude generar una respuesta.\n\n" +
            error.message +
            "\n\nRevisa tu API Key, el modelo y tus créditos."
        );

        console.error("HELLION ERROR:", error);

    } finally {
        isGenerating = false;
        sendBtn.disabled = false;
        messageInput.focus();
        scrollToBottom();
    }
}

sendBtn.addEventListener("click", () => sendMessage());

messageInput.addEventListener("keydown", event => {
    if (
        event.key === "Enter" &&
        !event.shiftKey &&
        settings.enter
    ) {
        event.preventDefault();
        sendMessage();
    }
});

messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";
    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 150) + "px";
});

// SUGGESTIONS

document.querySelectorAll("[data-prompt]").forEach(button => {
    button.addEventListener("click", () => {
        const prompt = button.dataset.prompt;

        showPage("chatPage");
        sendMessage(prompt);
    });
});

// NEW CHAT BUTTONS

$("#newChatBtn").addEventListener("click", createChat);

$("#libraryNewChat").addEventListener("click", createChat);

// SETTINGS

function applySettings() {
    document.body.classList.toggle("no-red", !settings.red);

    $("#enterSetting").checked = settings.enter;
    $("#redSetting").checked = settings.red;
    $("#saveSetting").checked = settings.save;
}

$("#enterSetting").addEventListener("change", event => {
    settings.enter = event.target.checked;
    saveSettings();
});

$("#redSetting").addEventListener("change", event => {
    settings.red = event.target.checked;
    applySettings();
    saveSettings();
});

$("#saveSetting").addEventListener("change", event => {
    settings.save = event.target.checked;

    if (settings.save) {
        saveChats();
    } else {
        localStorage.removeItem("hellion_chats");
    }

    saveSettings();
});

$("#clearHistory").addEventListener("click", clearAllChats);

// MOBILE MENU

$("#mobileMenu").addEventListener("click", () => {
    $("#sidebar").classList.toggle("open");
});

// INITIALIZATION

applySettings();

renderHistory();
renderLibrary();

if (chats.length > 0) {
    currentChatId = chats[0].id;
}

renderMessages();

showPage("chatPage");

console.log("✠ HELLION AI INITIALIZED");
