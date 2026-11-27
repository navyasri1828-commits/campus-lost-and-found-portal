
const API_URL = "https://campus-lost-and-found-portal-uvej.onrender.com/api/admin";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

// =====================================
// ADMIN ACCESS PROTECTION
// =====================================

if (!token || !user || user.role !== "admin") {
    alert("Access denied! Admin login required.");
    window.location.href = "login.html";
}


// =====================================
// LOGOUT
// =====================================

document.getElementById("adminLogout").addEventListener("click", event => {
    event.preventDefault();

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.href = "login.html";
});


// =====================================
// LOAD DASHBOARD STATISTICS
// =====================================

async function loadStatistics() {
    try {
        const response = await fetch(`${API_URL}/stats`, {
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        const stats = data.statistics;

        document.getElementById("totalUsers").textContent = stats.totalUsers;
        document.getElementById("totalItems").textContent = stats.totalItems;
        document.getElementById("lostItems").textContent = stats.lostItems;
        document.getElementById("foundItems").textContent = stats.foundItems;
        document.getElementById("totalClaims").textContent = stats.totalClaims;
        document.getElementById("pendingClaims").textContent = stats.pendingClaims;
        document.getElementById("approvedClaims").textContent = stats.approvedClaims;
        document.getElementById("rejectedClaims").textContent = stats.rejectedClaims;

    } catch (error) {
        console.error("Statistics Error:", error);
    }
}


// =====================================
// LOAD ALL REPORTED ITEMS
// =====================================

async function loadAdminItems() {
    const container = document.getElementById("adminItemsContainer");

    try {
        const response = await fetch(`${API_URL}/items`, {
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        container.innerHTML = "";

        if (data.items.length === 0) {
            container.textContent = "No items reported yet.";
            return;
        }

        data.items.forEach(item => {
            const card = document.createElement("div");
            card.className = "item-card";

            const title = document.createElement("h3");
            title.textContent = item.itemName;

            const type = document.createElement("p");
            type.textContent = "Type: " + item.reportType;

            const category = document.createElement("p");
            category.textContent = "Category: " + item.category;

            const location = document.createElement("p");
            location.textContent = "Location: " + item.location;

            const description = document.createElement("p");
            description.textContent = "Description: " + item.description;

            const reporter = document.createElement("p");
            reporter.textContent = "Reported By: " +
                (item.reportedBy ? item.reportedBy.name : "Unknown");

            const status = document.createElement("p");
            status.textContent = "Current Status: " + item.status;

            const statusSelect = document.createElement("select");

            ["Open", "Claimed", "Resolved"].forEach(value => {
                const option = document.createElement("option");
                option.value = value;
                option.textContent = value;

                if (item.status === value) {
                    option.selected = true;
                }

                statusSelect.appendChild(option);
            });

            const updateButton = document.createElement("button");
            updateButton.textContent = "Update Status";

            updateButton.addEventListener("click", () => {
                updateItemStatus(item._id, statusSelect.value);
            });

            card.append(
                title,
                type,
                category,
                location,
                description,
                reporter,
                status,
                statusSelect,
                updateButton
            );

            container.appendChild(card);
        });

    } catch (error) {
        console.error("Admin Items Error:", error);
        container.textContent = "Unable to load reported items.";
    }
}


// =====================================
// UPDATE ITEM STATUS
// =====================================

async function updateItemStatus(itemId, status) {
    try {
        const response = await fetch(`${API_URL}/items/${itemId}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        alert(data.message);

        loadAdminItems();
        loadStatistics();

    } catch (error) {
        console.error("Update Status Error:", error);
        alert("Unable to update item status.");
    }
}


// =====================================
// LOAD ALL CLAIMS
// =====================================

async function loadAdminClaims() {
    const container = document.getElementById("adminClaimsContainer");

    try {
        const response = await fetch(`${API_URL}/claims`, {
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        container.innerHTML = "";

        if (data.claims.length === 0) {
            container.textContent = "No claims submitted yet.";
            return;
        }

        data.claims.forEach(claim => {
            const card = document.createElement("div");
            card.className = "item-card";

            const title = document.createElement("h3");
            title.textContent = claim.item
                ? claim.item.itemName
                : "Item unavailable";

            const student = document.createElement("p");
            student.textContent = "Claimed By: " +
                (claim.claimedBy ? claim.claimedBy.name : "Unknown");

            const message = document.createElement("p");
            message.textContent = "Message: " + claim.message;

            const status = document.createElement("p");
            status.textContent = "Claim Status: " + claim.status;

            card.append(title, student, message, status);

            if (claim.status === "Pending") {
                const approveButton = document.createElement("button");
                approveButton.textContent = "Approve";

                approveButton.addEventListener("click", () => {
                    reviewAdminClaim(claim._id, "Approved");
                });

                const rejectButton = document.createElement("button");
                rejectButton.textContent = "Reject";

                rejectButton.addEventListener("click", () => {
                    reviewAdminClaim(claim._id, "Rejected");
                });

                card.append(approveButton, rejectButton);
            }

            container.appendChild(card);
        });

    } catch (error) {
        console.error("Admin Claims Error:", error);
        container.textContent = "Unable to load claims.";
    }
}


// =====================================
// ADMIN APPROVES OR REJECTS CLAIM
// =====================================

async function reviewAdminClaim(claimId, status) {
    try {
        const response = await fetch(`${API_URL}/claims/${claimId}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        alert(data.message);

        loadAdminClaims();
        loadAdminItems();
        loadStatistics();

    } catch (error) {
        console.error("Admin Claim Error:", error);
        alert("Unable to review claim.");
    }
}


// =====================================
// LOAD ADMIN DASHBOARD
// =====================================

if (token && user && user.role === "admin") {
    loadStatistics();
    loadAdminItems();
    loadAdminClaims();
}
