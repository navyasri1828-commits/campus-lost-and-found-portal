# 🎓 Campus Lost and Found Portal

A web-based platform designed to help students report, search, and recover lost belongings within a university campus.

The Campus Lost and Found Portal provides a centralized place where students can report lost or found items, submit claims, communicate with other users, and track the recovery process.

## ✨ Features

- **User Authentication:** Register and log in securely.
- **Report Lost Items:** Submit details of items that have been lost.
- **Report Found Items:** Post details of items found on campus.
- **Browse Items:** View available lost and found reports.
- **Search and Filter:** Find items using relevant details and categories.
- **Claim Management:** Submit claims and manage claim approvals.
- **Real-time-style Messaging:** Communicate through the chat interface associated with item claims.
- **Resolution Management:** Request and confirm item resolution.
- **Admin Dashboard:** Access administrative features.

## 🛠️ Technologies Used

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB
- Mongoose

**Tools**
- Visual Studio Code
- MongoDB Atlas
- Postman
- Git and GitHub

## 📁 Project Structure

```text
campus-lost-and-found-portal/
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   └── dashboard.html
│
├── postman/
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/navyasri1828-commits/campus-lost-and-found-portal.git
```

### 2. Navigate to the backend folder

```bash
cd campus-lost-and-found-portal/backend
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` folder.

Add your MongoDB connection string:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

Use your own MongoDB Atlas connection string. Add any other environment variables required by the backend authentication code.

**Important:** Never upload your actual `.env` file or expose database credentials.

### 5. Start the backend server

```bash
node server.js
```

The backend runs at:

```text
http://localhost:5000
```

### 6. Run the frontend

Open the `frontend` folder in Visual Studio Code and launch `index.html` using the Live Server extension.

## 📸 Screenshots

Screenshots of the application will be added here.

## 📸 Screenshots

### Homepage
![Homepage](screenshots/homepage.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Lost and Found Items
![Items](screenshots/items.png)

### Claims
![Claims](screenshots/claims.png)

### Chat
![Chat](screenshots/chat.png)

## 🎯 Project Objective

The main objective of this project is to simplify the process of reporting and recovering lost belongings within a university campus by providing a centralized, user-friendly platform.

## 👩‍💻 Developer

**Navya Sri**

GitHub: [@navyasri1828-commits](https://github.com/navyasri1828-commits)

---

⭐ If you find this project useful, consider giving the repository a star!