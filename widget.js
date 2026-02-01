(function () {
    /* =========================
       إعدادات أساسية
    ========================== */
    const scriptTag = document.currentScript;

    const clientId = scriptTag.dataset.clientId;
    const language = scriptTag.dataset.language || "ar";
    const theme = scriptTag.dataset.theme || "light";
    const domain = scriptTag.dataset.domain || "general";

    const WEBHOOK_URL =
        "https://marouass.app.n8n.cloud/webhook/1e73c5cc-f997-4d9d-8e83-9153791c925f/chat";

    if (!clientId) {
        console.error("n8n Chat Widget: client_id is missing");
        return;
    }

    /* =========================
       إنشاء Session ثابت
    ========================== */
    const sessionId = localStorage.getItem("n8n_session_id")
        || crypto.randomUUID();

    localStorage.setItem("n8n_session_id", sessionId);

    /* =========================
       إنشاء واجهة الدردشة
    ========================== */
    const chatContainer = document.createElement("div");
    chatContainer.id = "n8n-chat-widget";
    chatContainer.style.position = "fixed";
    chatContainer.style.bottom = "20px";
    chatContainer.style.right = "20px";
    chatContainer.style.width = "350px";
    chatContainer.style.height = "450px";
    chatContainer.style.backgroundColor = theme === "dark" ? "#1f1f1f" : "#ffffff";
    chatContainer.style.border = "1px solid #ccc";
    chatContainer.style.borderRadius = "12px";
    chatContainer.style.boxShadow = "0 8px 24px rgba(0,0,0,0.2)";
    chatContainer.style.zIndex = "9999";
    chatContainer.style.display = "flex";
    chatContainer.style.flexDirection = "column";
    chatContainer.style.fontFamily = "Arial, sans-serif";

    document.body.appendChild(chatContainer);

    /* =========================
       صندوق الرسائل
    ========================== */
    const messagesContainer = document.createElement("div");
    messagesContainer.style.flex = "1";
    messagesContainer.style.padding = "10px";
    messagesContainer.style.overflowY = "auto";
    chatContainer.appendChild(messagesContainer);

    /* =========================
       صندوق الإدخال
    ========================== */
    const inputContainer = document.createElement("div");
    inputContainer.style.display = "flex";
    inputContainer.style.borderTop = "1px solid #ccc";
    chatContainer.appendChild(inputContainer);

    const inputField = document.createElement("input");
    inputField.type = "text";
    inputField.placeholder =
        language === "ar" ? "اكتب رسالتك..." : "Type your message...";
    inputField.style.flex = "1";
    inputField.style.border = "none";
    inputField.style.padding = "10px";
    inputField.style.outline = "none";

    inputContainer.appendChild(inputField);

    const sendBtn = document.createElement("button");
    sendBtn.innerText = language === "ar" ? "إرسال" : "Send";
    sendBtn.style.border = "none";
    sendBtn.style.padding = "10px 16px";
    sendBtn.style.cursor = "pointer";
    sendBtn.style.background = "#2563eb";
    sendBtn.style.color = "#fff";

    inputContainer.appendChild(sendBtn);

    /* =========================
       عرض الرسائل
    ========================== */
    function addMessage(text, sender) {
        const msg = document.createElement("div");
        msg.style.marginBottom = "8px";
        msg.style.padding = "6px 10px";
        msg.style.borderRadius = "8px";
        msg.style.maxWidth = "80%";

        if (sender === "user") {
            msg.style.marginLeft = "auto";
            msg.style.background = "#2563eb";
            msg.style.color = "#fff";
            msg.style.textAlign = "right";
        } else {
            msg.style.marginRight = "auto";
            msg.style.background = theme === "dark" ? "#333" : "#f1f1f1";
            msg.style.color = theme === "dark" ? "#fff" : "#000";
            msg.style.textAlign = "left";
        }

        msg.innerText = text;
        messagesContainer.appendChild(msg);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    /* =========================
       تخزين محلي
    ========================== */
    const storageKey = `chat_${clientId}`;
    const history = JSON.parse(localStorage.getItem(storageKey)) || [];

    history.forEach(m => addMessage(m.text, m.sender));

    function saveMessage(text, sender) {
        history.push({ text, sender });
        localStorage.setItem(storageKey, JSON.stringify(history));
    }

    /* =========================
       إرسال الرسالة إلى n8n
    ========================== */
    function sendMessage(message) {
        addMessage(message, "user");
        saveMessage(message, "user");

        fetch(WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                action: "sendMessage",
                sessionId: sessionId,
                chatInput: message,
                metadata: {
                    client_id: clientId,
                    language: language,
                    theme: theme,
                    domain: domain
                }
            })
        })
            .then(res => res.json())
            .then(data => {
                const reply =
                    data?.output?.text ||
                    data?.reply ||
                    (language === "ar"
                        ? "تم استلام رسالتك."
                        : "Message received.");

                addMessage(reply, "bot");
                saveMessage(reply, "bot");
            })
            .catch(() => {
                const errMsg =
                    language === "ar"
                        ? "حدث خطأ أثناء الاتصال."
                        : "Connection error.";
                addMessage(errMsg, "bot");
                saveMessage(errMsg, "bot");
            });
    }

    /* =========================
       الأحداث
    ========================== */
    sendBtn.addEventListener("click", () => {
        const text = inputField.value.trim();
        if (!text) return;
        sendMessage(text);
        inputField.value = "";
    });

    inputField.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            sendBtn.click();
        }
    });
})();
