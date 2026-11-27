
const API_URL = "https://campus-lost-and-found-portal-uvej.onrender.com/api";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

// PROTECT DASHBOARD

if (!token || !user) {
    window.location.href = "login.html";
}


// WELCOME MESSAGE

if (token && user) {
    document.getElementById("welcomeMessage").textContent =
        "Welcome, " + user.name + "!";
}


// LOGOUT

document.getElementById("logoutBtn").addEventListener("click", function(event) {
    event.preventDefault();

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.href = "login.html";
});


// COMMON FUNCTION TO DISPLAY MESSAGES

function createParagraph(text) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
}


// LOAD MY REPORTS

async function loadMyReports() {
    const container = document.getElementById("myReportsContainer");

    try {
        const response = await fetch(`${API_URL}/items/my`, {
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
            container.appendChild(
                createParagraph("You haven't reported any items yet.")
            );
            return;
        }

        data.items.forEach(item => {
            const card = document.createElement("div");
            card.className = "item-card";

            const title = document.createElement("h3");
            title.textContent = item.itemName;

            const type = createParagraph("Type: " + item.reportType);
            const category = createParagraph("Category: " + item.category);
            const description = createParagraph("Description: " + item.description);
            const location = createParagraph("Location: " + item.location);
            const date = createParagraph(
                "Date: " + new Date(item.date).toLocaleDateString()
            );
            const status = createParagraph("Status: " + item.status);

            card.append(
                title,
                type,
                category,
                description,
                location,
                date,
                status
            );

            container.appendChild(card);
        });

    } catch (error) {
        console.error("My Reports Error:", error);
        container.textContent = "Unable to load your reports.";
    }
}


// LOAD MY SUBMITTED CLAIMS

async function loadMyClaims() {
    const container = document.getElementById("myClaimsContainer");

    try {
        const response = await fetch(`${API_URL}/claims/my`, {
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
            container.appendChild(
                createParagraph("You haven't submitted any claims yet.")
            );
            return;
        }

        data.claims.forEach(claim => {
            const card = document.createElement("div");
            card.className = "item-card";

            const title = document.createElement("h3");
            title.textContent = claim.item
                ? claim.item.itemName
                : "Item unavailable";

            const message = createParagraph("Your Message: " + claim.message);
            const status = createParagraph("Claim Status: " + claim.status);

            card.append(title, message, status);
            container.appendChild(card);
        });

    } catch (error) {
        console.error("My Claims Error:", error);
        container.textContent = "Unable to load your claims.";
    }
}


// LOAD CLAIMS RECEIVED ON MY ITEMS

async function loadReceivedClaims() {
    const container = document.getElementById("receivedClaimsContainer");

    try {
        const response = await fetch(`${API_URL}/claims/received`, {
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
            container.appendChild(
                createParagraph("No claims have been received yet.")
            );
            return;
        }

        data.claims.forEach(claim => {
            const card = document.createElement("div");
            card.className = "item-card";

            const title = document.createElement("h3");
            title.textContent = claim.item
                ? claim.item.itemName
                : "Item unavailable";

            const student = createParagraph(
                "Claimed By: " +
                (claim.claimedBy ? claim.claimedBy.name : "Unknown")
            );

            const message = createParagraph("Message: " + claim.message);
            const status = createParagraph("Status: " + claim.status);

            card.append(title, student, message, status);

            if (claim.status === "Pending") {
                const approveButton = document.createElement("button");
                approveButton.textContent = "Approve Claim";

                approveButton.addEventListener("click", () => {
                    reviewClaim(claim._id, "Approved");
                });

                const rejectButton = document.createElement("button");
                rejectButton.textContent = "Reject Claim";

                rejectButton.addEventListener("click", () => {
                    reviewClaim(claim._id, "Rejected");
                });

                card.append(approveButton, rejectButton);
            }

            container.appendChild(card);
        });

    } catch (error) {
        console.error("Received Claims Error:", error);
        container.textContent = "Unable to load received claims.";
    }
}


// APPROVE OR REJECT CLAIM

async function reviewClaim(claimId, status) {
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
            alert(data.message || "Unable to update claim.");
            return;
        }

        alert(data.message);

        loadReceivedClaims();
        loadMyReports();

    } catch (error) {
        console.error("Review Claim Error:", error);
        alert("Unable to connect to the server.");
    }
}


// LOAD ALL DASHBOARD DATA

if (token && user) {
    loadMyReports();
    loadMyClaims();
    loadReceivedClaims();
}
