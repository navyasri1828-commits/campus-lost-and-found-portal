// LOGIN FUNCTIONALITY

const loginForm = document.getElementById("loginForm");

const loginMessage = document.getElementById("loginMessage");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();

        const password = document.getElementById("loginPassword").value;

        loginMessage.textContent = "Logging in...";

        try {

            const response = await fetch(
                "https://campus-lost-and-found-portal-uvej.onrender.com/api"/auth/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {

                loginMessage.textContent = data.message || "Login failed.";

                loginMessage.style.color = "red";

                return;
            }

            // Save login token
            localStorage.setItem("token", data.token);

            // Save user information
            localStorage.setItem("user", JSON.stringify(data.user));

            loginMessage.textContent = "Login successful!";

            loginMessage.style.color = "green";

            // Redirect to home page
            setTimeout(function () {
                window.location.href = "index.html";
            }, 1000);

        } catch (error) {

            console.error("Login error:", error);

            loginMessage.textContent =
                "Unable to connect to server. Please try again.";

            loginMessage.style.color = "red";

        }

    });

}