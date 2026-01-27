# Mariner's Helm

A sophisticated professional portfolio and life management dashboard for Marine Professionals.

## Prerequisites

- **Node.js**: You must have Node.js installed to run this project.
  - Download and install from: [https://nodejs.org/](https://nodejs.org/)
  - Recommended version: v20 or later.

## Setup Instructions

1.  **Install Dependencies**
    Open a terminal in this directory and run:
    ```bash
    npm install
    ```

2.  **Environment Configuration**
    A `.env` file has been created with your Firebase configuration.
    
    > **IMPORTANT**: You need to add your Gemini API Key.
    
    Open `.env` and update the following line:
    ```env
    GEMINI_API_KEY=your_gemini_api_key_here
    ```

3.  **Run the Application**
    Start the local development server:
    ```bash
    npm run dev
    ```
    Typically it will start at `http://localhost:5173` or `http://localhost:3000`.

## Project Structure

- `src/` - Source code
    - `components/` - UI components
    - `contexts/` - React Context providers (Auth, Profile, etc.)
    - `services/` - API services (Firebase, Gemini)
    - `pages/` - (If added in future)
- `public/` - Static assets

## Features

- **Professional Portfolio**: Public view for recruiters.
- **Life Management**: Private dashboard for personal data.
- **Mariner's Theme**: Custom dark mode with nautical accents.
- **AI Integrations**: Market ticker and fun facts using Google Gemini.

## Troubleshooting

- **Firebase Error**: If you see "Could not reach Cloud Firestore backend", ensure you have created a Firestore database in your Firebase console and enabled Authentication.
- **Modules Not Found**: Ensure you ran `npm install` successfully.
