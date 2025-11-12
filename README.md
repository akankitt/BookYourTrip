# Monorepo Train Booking System




This is a full-stack train booking application built with the MERN stack (MongoDB, Express, React, Node.js) and designed with a microservice architecture. The system includes features like user authentication, train searching, dynamic pricing, a real-time booking process using message queues, payment integration with Stripe, and an AI agent for conversational queries.




## Key Features




- **Microservice Architecture:** Independent services for Auth, Search, Booking, Payment, etc., for scalability and maintainability.
- **User & Provider Roles:** Separate frontend applications for train ticket buyers (`web-buyer`) and train service providers (`web-provider`).
- **Asynchronous Booking:** Utilizes RabbitMQ to handle booking requests, ensuring seats are reserved atomically without blocking the API.
- **Dynamic Pricing:** A dedicated service to calculate prices based on various factors.
- **Payment Integration:** Secure payment processing using Stripe, including webhooks for payment confirmation.
- **AI Agent:** A conversational interface powered by Google's Gemini for searching and booking trains using natural language.




---




## 🚀 Live Deployment




The application is deployed and accessible at the following URLs:




### Frontend Applications




- **🛒 Web Buyer (Customer Portal):** [https://web-buyer.victoriousstone-300173f5.centralindia.azurecontainerapps.io/](https://web-buyer.victoriousstone-300173f5.centralindia.azurecontainerapps.io/)
  - Customer-facing application for searching and booking train tickets


- **🚂 Web Provider (Provider Portal):** [https://web-provider.victoriousstone-300173f5.centralindia.azurecontainerapps.io/](https://web-provider.victoriousstone-300173f5.centralindia.azurecontainerapps.io/)
  - Provider dashboard for managing trains and schedules




---




## Project Structure




The project is a monorepo containing separate applications and services.




```
.
├── apps/                # Frontend React applications
│   ├── web-buyer/       # The customer-facing application
│   └── web-provider/    # The application for train providers
├── envs/                # Contains .env template files for all services
├── services/            # Backend Node.js microservices
│   ├── agent/
│   ├── api-gateway/
│   ├── auth/
│   ├── booking/
│   ├── notification/
│   ├── payment/
│   ├── pricing/
│   ├── provider/
│   ├── search/
│   └── user/
├── scripts/             # Contains setup and run scripts
│   ├── setup.sh         # (For macOS/Linux)
│   └── setup.bat        # (For Windows)
└── package.json         # Root package.json for running all services
```




---




## Microservice Overview




| Service | Port | Description |
| :--- | :--- | :--- |
| **`api-gateway`** | 5050 | The single entry point for all frontend requests. Routes traffic to the appropriate microservice. |
| **`auth`** | 5001 | Handles user registration, login, logout, and JWT session management. |
| **`search`** | 5005 | Provides the core functionality for searching train schedules based on route, date, and other filters. |
| **`booking` (API)** | 5006 | Handles the initial creation of booking requests and status checks. Communicates with a background worker via a queue. |
| **`booking` (Worker)**| (N/A)| A background process that consumes jobs from a queue to reserve seats and process payment confirmations. |
| **`payment`** | 5007 | Integrates with Stripe to create Payment Intents and listens for webhook events to confirm payments. |
| **`pricing`** | 5010 | Calculates dynamic ticket prices based on demand, time, and other factors. |
| **`agent`** | 5020 | The AI agent service, powered by Gemini. Processes natural language queries to perform actions like search and booking. |
| **`provider`** | 5004 | Manages provider-specific data, such as creating and managing their train routes and schedules. |
| **`user`** | 5008 | Manages user profile data by allowing user to update email, password etc. |


---

## Non-Functional Requirements 
The system is designed to meet several non-functional requirements:

### Load Testing

The repository includes a comprehensive load testing script: `scripts/run_load_test.sh`. This script simulates real-world usage by seeding inventory and running a large number of concurrent booking attempts, allowing you to measure system performance and reliability.

### What Does It Test?

- **Inventory Seeding:** Simulates multiple providers, each creating several trains and schedules.
- **Booking Simulation:** Runs hundreds of booking attempts in parallel, mimicking real user load.
- **Concurrency:** Tests the system's ability to handle multiple simultaneous booking requests and showcases prevention of double-booking and overbooking.
- **Metrics Collected:**
  - **Total Booking Attempts**
  - **Successful Bookings**
  - **Failed Bookings**
  - **Success Rate (%)**
  - **Total Time Elapsed (seconds)**
  - **Bookings Per Second (average throughput)**
  - **Failure Log:** Last 5 failures are shown for debugging.

### Default Test Parameters

The script is pre-configured with the following initial metrics:

- **Providers:** 5
- **Trains per Provider:** 10
- **Schedules per Train:** 10
- **Total Booking Attempts:** 250
- **Concurrent Users:** 10

You can adjust these values by editing the variables at the top of `scripts/run_load_test.sh`.

### How to Run the Load Test

1. **Make the script executable:**

  ```bash
  chmod +x scripts/run_load_test.sh
  ```

2. **Run the script:**

  ```bash
  ./scripts/run_load_test.sh
  ```

3. **View the results:**
  - The script prints a summary report to the terminal after completion.
  - Detailed logs are saved in `scripts/successes.log` and `scripts/failures.log`.

**Note:** Ensure all backend services are running before executing the load test for accurate results.
## LLM Prompts
1) https://gemini.google.com/share/503b6a010998
2) https://www.perplexity.ai/search/from-where-can-i-get-a-use-cas-chjAQ1vORJGpas6SUzmHmQ#2
3) https://www.perplexity.ai/search/give-me-mermaid-js-code-for-a-JO1cBP.9QAyR.DgjRsDYCw#0
4) https://www.perplexity.ai/search/other-non-functional-requireme-zHx.jzdjQC.FKNST_c4phA#0
5) https://www.perplexity.ai/search/i-have-a-train-booking-website-fMnlpx54Stu1MMPnfXUp3g#0
6) https://www.perplexity.ai/search/in-my-train-booking-website-in-JdlpQuj5T6aJJliVCemVww#0
7) https://g.co/gemini/share/f7da0df40a9e
8) https://g.co/gemini/share/ddd72da5411c
9) https://chatgpt.com/share/68efa9d5-032c-8004-b542-cf36b761add0
10) https://g.co/gemini/share/11284bb0e500
11) https://gemini.google.com/share/503b6a010998
12) https://g.co/gemini/share/c05d2fbb30bb




## Getting Started




Follow these instructions to get the entire application running locally from scratch.




### Prerequisites




- [Node.js](https://nodejs.org/) (v18.x or later recommended)
- [Stripe CLI](https://stripe.com/docs/stripe-cli) for testing payment webhooks.




### 1. Clone the Repository




```bash
git clone https://github.com/CS455-Software-Engineering/cs455-project-group-1.git
cd cs455-project-group-1
```




### 2. First-Time Installation




Run the setup script to install `npm` dependencies in all applications and services. This script navigates into each folder and runs `npm install`.




**On macOS / Linux:**
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```




**On Windows:**
```cmd
scripts\setup.bat
```




### 3. Running the Application




To run all frontend and backend services concurrently, we use a tool called `concurrently`. The root `package.json` is configured to handle this.




1.  Open a terminal in the project root.
2.  Run the main development script:
    ```bash
    npm run dev
    ```
3.  This will start all services and apps in one terminal, with colored prefixes for each process's log output.




### 4. Setting Up the Payment Webhook




For payments to be confirmed, Stripe's servers need to communicate with your local `payment` service.








#### 1\. Install the Stripe CLI
The Stripe CLI allows your local application to receive webhook events from Stripe.


**macOS / Linux (via Homebrew):**


```bash
brew install stripe/stripe-cli/stripe
```


**Windows (via Scoop)**


If you have Scoop installed:


```bash
scoop install stripe
```


If you don't have Scoop installed, install it first:


```powershell
Set-ExecutionPolicy RemoteSigned -scope CurrentUser
irm get.scoop.sh | iex
```
Then run:


```bash
scoop install stripe
```


**Alternative (Manual Download for all platforms)**


If the installer fails, download and install manually:


1. Go to the official download page:
https://github.com/stripe/stripe-cli/releases


2. Download the latest version for your OS (Windows .zip, macOS/Linux .tar.gz).


3. Extract it to a folder (e.g., C:\Program Files\Stripe or /usr/local/bin).


4. Add that folder to your PATH environment variable.


5. Verify the installation:


```bash
stripe version
```


#### 2\. Login to your Stripe Account


After installation, connect the CLI to your Stripe account:




```bash
stripe login
```




#### 3\. Get Your Stripe API Keys




1.  Log in to your [Stripe Dashboard](https://dashboard.stripe.com/).
2.  Navigate to **Developers** \> **API keys**.
3.  You will find your **Publishable key** (`pk_test_...`) and **Secret key** (`sk_test_...`).




#### 4\. Configure Environment Variables




Add your API keys to the appropriate environment (`.env`) files.




  * **Backend (`/envs/payment.env`):**
    Copy your **Secret Key** here. This key should never be exposed on the client side.




    ```env
    STRIPE_SECRET_KEY=sk_test_...
    ```




  * **Frontend (`/apps/web-buyer/.env`):**
    Copy your **Publishable Key** here. This key is safe to use in your frontend code.




    ```env
    VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
    ```




#### 5\. Set Up the Local Webhook




To receive events from Stripe (like payment confirmation) on your local machine, you need to forward them using the Stripe CLI.




1.  Make sure your main application is running.




2.  Open a **new, separate terminal**.




3.  Run the `listen` command, pointing it to your application's webhook endpoint. (Replace the port `5007` if yours is different).




    ```bash
    stripe listen --forward-to http://localhost:5007/stripe-webhook
    ```




4.  The CLI will output a **webhook signing secret** (`whsec_...`). Copy it.




5.  Paste this secret into your **backend's** `/envs/payment.env` file:




    ```env
    STRIPE_WEBHOOK_SECRET=whsec_...
    ```




6.  **Important:** Restart your backend server for the new environment variable to be loaded. Keep the `stripe listen` terminal running in the background.




You are now fully set up!
- The buyer frontend is at `http://localhost:3000`.
- The provider frontend is at `http://localhost:5173`.
- The API Gateway is at `http://localhost:5050`.




---




## API Endpoints




This section details all the available API endpoints, grouped by microservice. All routes are prefixed by the service name, for example, `/api/auth/login`.




### Agent Service (`/api/agent`)




-   **`POST /chat`**
    -   **Description:** Handles all conversational queries with the AI agent. The agent can perform actions like searching for trains or getting booking information based on natural language input.
    -   **Request Body:** `{ "query": "your natural language query" }`




### Auth Service (`/api/auth`)




-   **`POST /signup`**
    -   **Description:** Registers a new user (either a buyer or a provider).
    -   **Request Body:** `{ "name": "...", "email": "...", "password": "...", "role": "buyer" | "provider" }`
-   **`POST /login`**
    -   **Description:** Authenticates a user and returns an access token and a refresh token.
    -   **Request Body:** `{ "email": "...", "password": "..." }`
-   **`POST /refresh`**
    -   **Description:** Issues a new access token using a valid refresh token.
-   **`POST /logout`**
    -   **Description:** Clears the refresh token, effectively logging the user out.
-   **`GET /me`**
    -   **Description:** Retrieves the profile of the currently authenticated user.




### Booking Service (`/api/booking`)




-   **`POST /`**
    -   **Description:** Creates a new booking request. This initiates an asynchronous process to reserve the seats.
    -   **Request Body:** `{ "journeyId": "...", "seatCount": "..." }`
-   **`GET /:bookingId/status`**
    -   **Description:** Retrieves the current status of a specific booking (e.g., `pending`, `confirmed`, `failed`).
-   **`POST /:bookingId/initiate-payment`**
    -   **Description:** Creates a Stripe Payment Intent for the specified booking, allowing the user to proceed with payment.
-   **`GET /user-bookings`**
    -   **Description:** Retrieves a list of all bookings made by the currently authenticated user.
-   **`POST /:bookingId/cancel`**
    -   **Description:** Cancels a booking.




### Provider Service (`/api/provider`)




#### Train Management (`/api/provider/trains`)




-   **`POST /trains`**
    -   **Description:** Creates a new train for the provider.
    -   **Request Body:** `{ "name": "...", "type": "...", "totalSeats": "..." }`
-   **`GET /trains`**
    -   **Description:** Retrieves all trains belonging to the authenticated provider.
-   **`GET /trains/:id`**
    -   **Description:** Retrieves a specific train by its ID.
-   **`PUT /trains/:id`**
    -   **Description:** Updates the details of a specific train.
-   **`DELETE /trains/:id`**
    -   **Description:** Deletes a specific train.




#### Schedule Management (`/api/provider/schedules`)




-   **`POST /`**
    -   **Description:** Creates a new schedule for one of the provider's trains.
-   **`GET /`**
    -   **Description:** Retrieves all schedules created by the authenticated provider.
-   **`GET /train/:trainId`**
    -   **Description:** Retrieves all schedules associated with a specific train ID.
-   **`PUT /:scheduleId`**
    -   **Description:** Updates a specific schedule.
-   **`DELETE /:scheduleId`**
    -   **Description:** Deletes a specific schedule.




### Search Service (`/api/search`)




-   **`GET /`**
    -   **Description:** Searches for available train journeys based on query parameters.
    -   **Query Params:** `from`, `to`, `date`
-   **`POST /price`**
    -   **Description:** Calculates and returns the real-time dynamic price for a selected journey, considering factors like demand and time.
    -   **Request Body:** `{ "journeyId": "..." }`




### User Service (`/api/user`)




-   **`GET /profile`**
    -   **Description:** Retrieves the profile information of the authenticated user.
-   **`PUT /profile`**
    -   **Description:** Updates the user's profile information (e.g., name).
-   **`PUT /profile/change-email`**
    -   **Description:** Updates the user's email address.
-   **`PUT /profile/change-password`**
    -   **Description:** Allows the user to change their password.





