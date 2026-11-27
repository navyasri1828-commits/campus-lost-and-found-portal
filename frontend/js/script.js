
const API_URL = "https://campus-lost-and-found-portal-uvej.onrender.com/api";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

let conversationByItem = {};
let activeClaimId = null;
let refreshInterval = null;


// ======================================
// 1. COMMON API FUNCTION
// ======================================

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { "Authorization": "Bearer " + token } : {}),
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}


// ======================================
// 2. LOAD APPROVED CONVERSATIONS
// ======================================

async function loadApprovedConversations() {
    conversationByItem = {};

    if (!token || !user) return;

    try {
        const data = await apiRequest(
            `${API_URL}/messages/conversations`
        );

        (data.conversations || []).forEach(conversation => {
            const itemId = conversation.item?._id;

            if (itemId) {
                conversationByItem[itemId] = conversation;
            }
        });

    } catch (error) {
        console.error("Conversation loading error:", error);
    }
}


// ======================================
// 3. HANDLE RESOLUTION ACTION
// ======================================

async function handleResolutionAction(claimId, action) {

    const confirmText = action === "request"
        ? "Are you sure you want to request this item to be marked as resolved?"
        : "Are you sure you want to confirm that this item is resolved?";

    if (!confirm(confirmText)) return;

    try {
        const data = await apiRequest(
            `${API_URL}/claims/${claimId}/resolve`,
            {
                method: "PATCH",
                body: JSON.stringify({ action })
            }
        );

        alert(data.message || "Resolution status updated!");

        await loadItems();

    } catch (error) {
        console.error("Resolution error:", error);
        alert(error.message);
    }
}


// ======================================
// 4. DISPLAY ITEM CARDS
// ======================================

function displayItems(items, container) {
    container.innerHTML = "";

    if (!items || items.length === 0) {
        container.innerHTML = "<p>No items found.</p>";
        return;
    }

    items.forEach(item => {

        const card = document.createElement("div");
        card.className = "item-card";

        const name = document.createElement("h3");
        name.textContent = item.itemName;

        const type = document.createElement("p");
        type.textContent = "Report Type: " + item.reportType;

        const category = document.createElement("p");
        category.textContent = "Category: " + item.category;

        const description = document.createElement("p");
        description.textContent = item.description;

        const location = document.createElement("p");
        location.textContent = "Location: " + item.location;

        const date = document.createElement("p");
        date.textContent = "Date: " +
            new Date(item.date).toLocaleDateString();

        const status = document.createElement("p");
        status.textContent = "Status: " + item.status;

        card.append(
            name,
            type,
            category,
            description,
            location,
            date,
            status
        );

        const currentUserId = user?._id || user?.id;

        const ownerId = item.reportedBy?._id || item.reportedBy;

        const isOwner = currentUserId &&
            ownerId &&
            String(currentUserId) === String(ownerId);

        const conversation = conversationByItem[item._id];


        // ======================================
        // APPROVED CONVERSATION
        // ======================================

        if (conversation && token) {

            // OPEN CONVERSATION BUTTON

            const chatButton = document.createElement("button");
            chatButton.textContent = "Open Conversation";

            chatButton.addEventListener("click", () => {
                openInlineChat(card, conversation);
            });

            card.appendChild(chatButton);


            // ======================================
            // RESOLUTION BUTTON ON ITEM POST
            // ======================================

            const resolveButton = document.createElement("button");
            resolveButton.className = "resolve-button";

            const closeStatus =
                conversation.closeStatus || "NotRequested";

            const requestedBy = conversation.closeRequestedBy;

            const isRequester =
                requestedBy &&
                String(requestedBy) === String(currentUserId);


            // ITEM ALREADY RESOLVED

            if (
                item.status === "Resolved" ||
                closeStatus === "Confirmed"
            ) {
                resolveButton.textContent = "Resolved";
                resolveButton.disabled = true;
                resolveButton.classList.add("resolved");

            }


            // WAITING FOR OTHER PERSON

            else if (closeStatus === "Pending" && isRequester) {

                resolveButton.textContent =
                    "Waiting for Confirmation";

                resolveButton.disabled = true;
                resolveButton.classList.add("waiting");

            }


            // OTHER PERSON MUST CONFIRM

            else if (closeStatus === "Pending" && !isRequester) {

                resolveButton.textContent =
                    "Confirm Resolution";

                resolveButton.classList.add("confirm-resolution");

                resolveButton.addEventListener("click", () => {
                    handleResolutionAction(
                        conversation.claimId,
                        "confirm"
                    );
                });

            }


            // NO RESOLUTION REQUEST YET

            else {

                resolveButton.textContent =
                    "Mark as Resolved";

                resolveButton.addEventListener("click", () => {
                    handleResolutionAction(
                        conversation.claimId,
                        "request"
                    );
                });
            }

            card.appendChild(resolveButton);
        }


        // ======================================
        // NEW REQUEST
        // ======================================

        else if (
            item.status === "Open" &&
            token &&
            !isOwner
        ) {

            const requestButton = document.createElement("button");

            requestButton.textContent =
                item.reportType === "Found"
                    ? "I Lost This Item"
                    : "I Found This Item";

            requestButton.addEventListener("click", () => {
                showItemRequestForm(item._id, item.reportType);
            });

            card.appendChild(requestButton);
        }

        container.appendChild(card);
    });
}


// ======================================
// 5. LOAD ITEMS
// ======================================

async function loadItems() {

    const itemContainer = document.getElementById("itemContainer");

    if (!itemContainer) return;

    const keyword =
        document.getElementById("searchInput")?.value.trim() || "";

    const category =
        document.getElementById("categoryFilter")?.value || "";

    const location =
        document.getElementById("locationFilter")?.value.trim() || "";

    const reportType =
        document.getElementById("typeFilter")?.value || "";

    const params = new URLSearchParams();

    if (keyword) params.append("keyword", keyword);
    if (category) params.append("category", category);
    if (location) params.append("location", location);
    if (reportType) params.append("reportType", reportType);

    itemContainer.textContent = "Loading items...";

    try {

        await loadApprovedConversations();

        const response = await fetch(
            `${API_URL}/items?${params.toString()}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load items.");
        }

        displayItems(data.items, itemContainer);

    } catch (error) {

        console.error("Load items error:", error);

        itemContainer.textContent =
            "Unable to load items. Please try again.";
    }
}


// ======================================
// 6. SUBMIT LOST / FOUND REQUEST
// ======================================

async function showItemRequestForm(itemId, reportType) {

    if (!token || !user) {
        alert("Please login first.");
        window.location.href = "login.html";
        return;
    }

    const promptMessage = reportType === "Found"
        ? "Describe the item you lost. Mention details that can help identify it."
        : "Describe where and how you found this item.";

    const message = prompt(promptMessage);

    if (!message || !message.trim()) return;

    try {

        const data = await apiRequest(
            `${API_URL}/claims/${itemId}`,
            {
                method: "POST",
                body: JSON.stringify({
                    message: message.trim()
                })
            }
        );

        alert(data.message || "Your request has been submitted!");

        await loadItems();

    } catch (error) {
        alert(error.message);
    }
}


// ======================================
// 7. OPEN CHAT INSIDE ITEM CARD
// ======================================

async function openInlineChat(card, conversation) {

    const claimId = conversation.claimId;

    if (!claimId) {
        alert("Conversation ID is missing.");
        return;
    }

    // Close previously opened chat

    if (activeClaimId && activeClaimId !== claimId) {
        clearInterval(refreshInterval);
        refreshInterval = null;
    }

    // Toggle current chat

    const existingPanel = card.querySelector(".inline-chat");

    if (existingPanel) {

        existingPanel.remove();

        if (activeClaimId === claimId) {
            activeClaimId = null;
            clearInterval(refreshInterval);
            refreshInterval = null;
        }

        return;
    }

    activeClaimId = claimId;

    const panel = document.createElement("div");
    panel.className = "inline-chat";

    const heading = document.createElement("h4");

    heading.textContent =
        "Conversation with " +
        (conversation.otherPerson?.name || "Student");

    const messageArea = document.createElement("div");
    messageArea.className = "inline-message-area";
    messageArea.innerHTML = "<p>Loading messages...</p>";

    const form = document.createElement("form");
    form.className = "inline-message-form";

    const input = document.createElement("textarea");
    input.placeholder = "Type your message...";
    input.required = true;
    input.rows = 2;

    const sendButton = document.createElement("button");
    sendButton.type = "submit";
    sendButton.textContent = "Send";

    form.append(input, sendButton);

    panel.append(heading, messageArea, form);

    // Chat stays separate from resolution button

    card.appendChild(panel);


    // ======================================
    // LOAD CHAT MESSAGES
    // ======================================

    async function loadChatMessages() {

        if (activeClaimId !== claimId) return;

        try {

            const data = await apiRequest(
                `${API_URL}/messages/${claimId}`
            );

            messageArea.innerHTML = "";

            if (!data.messages || data.messages.length === 0) {

                messageArea.innerHTML =
                    "<p>No messages yet. Say hello!</p>";

                return;
            }

            data.messages.forEach(message => {

                const senderId =
                    message.sender?._id || message.sender;

                const currentUserId = user?._id || user?.id;

                const isSent =
                    String(senderId) === String(currentUserId);

                const messageDiv = document.createElement("div");

                messageDiv.className =
                    "inline-message " +
                    (isSent ? "sent" : "received");

                const text = document.createElement("p");
                text.textContent = message.text;

                const time = document.createElement("small");

                time.textContent = message.createdAt
                    ? new Date(message.createdAt).toLocaleString()
                    : "";

                messageDiv.append(text, time);

                messageArea.appendChild(messageDiv);
            });

            messageArea.scrollTop = messageArea.scrollHeight;

        } catch (error) {

            messageArea.textContent =
                "Unable to load messages: " + error.message;
        }
    }


    // ======================================
    // SEND MESSAGE
    // ======================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const text = input.value.trim();

        if (!text) return;

        sendButton.disabled = true;

        try {

            await apiRequest(
                `${API_URL}/messages/${claimId}`,
                {
                    method: "POST",
                    body: JSON.stringify({ text })
                }
            );

            input.value = "";

            await loadChatMessages();

        } catch (error) {

            alert(error.message);

        } finally {

            sendButton.disabled = false;
        }
    });


    await loadChatMessages();

    clearInterval(refreshInterval);

    refreshInterval = setInterval(() => {

        if (activeClaimId === claimId) {
            loadChatMessages();
        }

    }, 5000);
}


// ======================================
// 8. REPORT LOST / FOUND ITEM
// ======================================

const reportForm = document.getElementById("reportForm");

if (reportForm) {

    reportForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const formMessage =
            document.getElementById("formMessage");

        if (!token || !user) {

            alert("Please login before reporting an item.");

            window.location.href = "login.html";

            return;
        }

        const itemName =
            document.getElementById("itemName").value.trim();

        const reportType =
            document.getElementById("reportType").value;

        const category =
            document.getElementById("category").value;

        const description =
            document.getElementById("description").value.trim();

        const location =
            document.getElementById("location").value.trim();

        const date =
            document.getElementById("itemDate").value;

        if (
            !itemName ||
            !reportType ||
            !category ||
            !description ||
            !location ||
            !date
        ) {

            formMessage.textContent =
                "Please fill in all required fields.";

            return;
        }

        try {

            const data = await apiRequest(
                `${API_URL}/items`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        itemName,
                        reportType,
                        category,
                        description,
                        location,
                        date
                    })
                }
            );

            formMessage.textContent =
                data.message || "Report submitted successfully.";

            alert("Item reported successfully!");

            reportForm.reset();

            document.getElementById("formTitle").textContent =
                "Report an Item";

            document.getElementById("reportSection").style.display =
                "none";

            await loadItems();

        } catch (error) {

            console.error("Report error:", error);

            formMessage.textContent = error.message;
        }
    });
}


// ======================================
// 9. SEARCH AND FILTERS
// ======================================

document.getElementById("searchButton")
    ?.addEventListener("click", loadItems);

document.getElementById("searchInput")
    ?.addEventListener("keypress", event => {

        if (event.key === "Enter") loadItems();

    });

document.getElementById("filterButton")
    ?.addEventListener("click", loadItems);

document.getElementById("clearFiltersButton")
    ?.addEventListener("click", () => {

        document.getElementById("searchInput").value = "";

        document.getElementById("categoryFilter").value = "";

        document.getElementById("locationFilter").value = "";

        document.getElementById("typeFilter").value = "";

        loadItems();
    });


// ======================================
// 10. PROFILE MENU
// ======================================

document.addEventListener("DOMContentLoaded", function() {

    const userData = sessionStorage.getItem("user");

    const loginLink = document.getElementById("loginLink");

    const registerLink = document.getElementById("registerLink");

    const profileMenu = document.getElementById("profileMenu");

    const profileButton = document.getElementById("profileButton");

    const profileDropdown = document.getElementById("profileDropdown");

    const profileName = document.getElementById("profileName");

    const profileEmail = document.getElementById("profileEmail");

    const logoutButton = document.getElementById("logoutButton");


    if (token && userData && profileMenu) {

        try {

            const storedUser = JSON.parse(userData);

            if (loginLink) loginLink.style.display = "none";

            if (registerLink) registerLink.style.display = "none";

            profileMenu.style.display = "block";

            profileName.textContent =
                storedUser.name || "My Profile";

            profileEmail.textContent =
                storedUser.email || "";

        } catch (error) {

            console.error("Unable to read user details:", error);
        }
    }


    if (profileButton && profileDropdown) {

        profileButton.addEventListener("click", function() {

            profileDropdown.classList.toggle("show");

        });

        document.addEventListener("click", function(event) {

            if (
                profileMenu &&
                !profileMenu.contains(event.target)
            ) {

                profileDropdown.classList.remove("show");
            }
        });
    }


    if (logoutButton) {

        logoutButton.addEventListener("click", function() {

            sessionStorage.removeItem("token");

            sessionStorage.removeItem("user");

            window.location.href = "index.html";

        });
    }
});


// ======================================
// 11. LOAD HOMEPAGE
// ======================================

document.addEventListener("DOMContentLoaded", loadItems);
