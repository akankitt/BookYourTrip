# User Manual

This user manual is written for end users of the Train Booking System. It covers two user roles:

- **Buyer** (customer who searches and books train tickets)
- **Provider** (train operator who creates trains and schedules)

Each role has a separate application with its own dedicated URL. Use the table of contents below to jump to the section you need.

---

## Table of Contents

1. **Buyer**
   - Overview
   - Getting Started
   - Search & Book a Journey
   - AI Agent
   - Payment
   - My Bookings
   - Profile Management
   - Troubleshooting (Buyer)
2. **Provider**
   - Overview
   - Getting Started
   - Dashboard
   - Trains Management
   - Schedules Management
   - Profile Management
   - Troubleshooting (Provider)
3. General Tips
4. Support & Contact

---

## 1. Buyer

### Overview

As a Buyer, you can search for train journeys, view journey details and pricing, reserve seats, complete payments, manage your bookings, and even use an AI agent to help you search and book trains using natural language.

**Access the Buyer Application:** https://web-buyer.victoriousstone-300173f5.centralindia.azurecontainerapps.io/

### Getting Started

1. **Sign Up:**
   - Click **Sign Up** on the homepage.
   - Provide your **Name**, **Email**, and **Password**.
   - Click **Create Account**.
   - No email verification is required—you can log in immediately after signup.

2. **Login:**
   - Click **Login** on the homepage.
   - Enter your **Email** and **Password**.
   - Click **Sign In** to access your account.

### Search & Book a Journey

1. **Search for trains:**
   - From the homepage, enter:
     - **Origin Station** (departure)
     - **Destination Station** (arrival)
     - **Travel Date**
   - Apply optional filters (coach type, minimum seats, departure time range).
   - Click **Search Trains**.

2. **View results:**
   - Browse the list of available trains showing:
     - Train name and number
     - Departure and arrival times
     - Journey duration
     - Available seats per coach type
     - Ticket prices

3. **Select and book:**
   - Click on a train to view detailed itinerary and pricing breakdown.
   - Select **Coach Type** and **Number of Seats**.
   - Review the fare (base price + dynamic surcharges).
   - Click **Book** or **Reserve Seats**.
   - The system will create a booking in **PENDING** status and then move it to **RESERVED** once seats are confirmed.
   - You will receive a **Booking ID**.

### AI Agent

The AI Agent is a conversational assistant powered by Google's Gemini that can help you with:

- **Search trains:** Ask in natural language like "Find trains from Mumbai to Delhi on 20th November"
- **View past bookings:** Ask "Show me my past bookings" or "What's the status of my booking?"
- **Book trains:** The AI can create bookings for you based on your conversation

**Important:** While the AI Agent can create bookings and reserve seats for you, **you must manually complete the payment** in the **My Bookings** section (see Payment section below).

**How to use:**
1. Navigate to the **AI Agent** section from the menu.
2. Type your query in natural language.
3. The agent will respond with search results or booking confirmations.
4. For bookings created by the agent, go to **My Bookings** to complete payment.

### Payment

**⚠️ Important: You have 5 minutes to complete payment after seat reservation. If you don't pay within this time, your reserved seats will be automatically released.**

1. **Complete payment:**
   - Go to **My Bookings** and find your **RESERVED** booking.
   - Click **Pay Now** to initiate payment.
   - Enter your card details in the secure Stripe payment form.
   - Click **Submit Payment**.
   - After successful payment, your booking status will update to **CONFIRMED**.

2. **Payment failures:**
   - If payment is declined or fails, your reserved seats will be released.
   - The booking status will change to **FAILED** or **FAILED_SEAT_RELEASED**.
   - You can create a new booking and try again.

3. **Payment timeout:**
   - If 5 minutes pass without payment, the system will automatically release your seats.
   - You'll need to search and book again.

### My Bookings

The **My Bookings** section shows all your booking history:

**Booking Statuses:**
- **PENDING:** Booking is being processed
- **RESERVED:** Seats are reserved, awaiting payment (5-minute window)
- **CONFIRMED:** Payment completed, booking confirmed
- **CANCELLED:** Booking cancelled by you
- **FAILED:** Payment failed or booking could not be processed
- **REFUNDED:** Cancellation refund processed

**What you can do:**
1. **View all bookings:** See complete history with status filters.
2. **View booking details:** Click on any booking to see:
   - Journey itinerary
   - Seat numbers and coach type
   - Fare breakdown
   - Payment status
3. **Complete pending payments:** Pay for RESERVED bookings.
4. **Cancel bookings:** Cancel CONFIRMED bookings (cancellation penalties may apply based on timing).

### Profile Management

Access your profile from the menu to:

1. **Change Email:**
   - Click **Change Email**.
   - Enter your new email address.
   - Confirm with your current password.
   - Click **Update Email**.

2. **Change Password:**
   - Click **Change Password**.
   - Enter your **Current Password**.
   - Enter your **New Password**.
   - Confirm your **New Password**.
   - Click **Update Password**.

### Troubleshooting (Buyer)

**Payment declined:**
- Verify your card details and available funds.
- Try a different payment method.
- Contact your bank if the issue persists.

**Booking stuck in PENDING:**
- Wait 30-60 seconds for the system to process.
- Refresh the page.
- If still stuck after 2 minutes, contact support with your Booking ID.

**Seats released after reservation:**
- You didn't complete payment within the 5-minute window.
- Search and book again, then pay immediately.

**AI Agent not responding:**
- Refresh the page and try again.
- Ensure your query is clear (e.g., "Search trains from Delhi to Mumbai on 25th December").

**Can't find my booking:**
- Check the **My Bookings** section.
- Verify you're logged in with the correct account.
- Use status filters to narrow down results.

---

## 2. Provider

### Overview

As a Provider, you can create and manage trains, create schedules with stops and pricing, view your dashboard with key metrics, and manage your profile.

**Access the Provider Application:** https://web-provider.victoriousstone-300173f5.centralindia.azurecontainerapps.io/

### Getting Started

1. **Sign Up:**
   - Click **Sign Up** on the homepage.
   - Provide your **Name**, **Email**, and **Password**.
   - Click **Create Account**.
   - No email verification is required—you can log in immediately after signup.

2. **Login:**
   - Click **Login** on the homepage.
   - Enter your **Email** and **Password**.
   - Click **Sign In** to access your provider dashboard.

### Dashboard

The **Provider Dashboard** gives you an overview of your operations and provides quick access to train and schedule management:

**Key Metrics Displayed:**
- **Total Trains:** Number of trains you've added to the system
- **Total Active Schedules:** Number of currently active schedules available for booking

**What You Can Do:**
- **View all your trains:** Browse through your complete train inventory
- **Add New Train:** Create a new train directly from the dashboard
- **View train schedules:** See schedules for each train
- **Create schedules:** Add new schedules for your trains
- **Edit trains:** Modify existing train details
- **Delete trains:** Remove trains (this will also delete associated schedules)

**Note:** The dashboard combines both train management and schedule management features in one place. You can perform most operations without navigating to separate pages.

### Trains Management

You can manage trains either from the **Dashboard** page or the dedicated **Trains** page. Both provide the same functionality.

#### Adding a New Train

Click **Add New Train** (available on both Dashboard and Trains page) and fill in the following information:

**1. Basic Information**

- **Train Name*** (Required)
  - Example: "Rajdhani Express", "Shatabdi Express"
  
- **Train Number*** (Required)
  - Must be exactly **5 digits** (e.g., 12345)
  - Must be unique across the system
  
- **Start Station*** (Required)
  - Select the departure/origin station from the dropdown
  
- **End Station*** (Required)
  - Select the destination station from the dropdown

**2. Stops Configuration**

Configure your train's journey with multiple stops:

**Origin Station (First Stop)**
- **Station Code*** (Required) - Select from available stations
- **Arrival Time** - Not required for origin station
- **Departure Time*** (Required) - Format: HH:MM (24-hour)
- **Day Offset** - Days after departure (default: 0)

**Intermediate Stops** (Optional, add as many as needed)
- **Station Code*** (Required) - Select station
- **Arrival Time*** (Required) - Format: HH:MM
- **Departure Time*** (Required) - Format: HH:MM (must be after arrival)
- **Day Offset** - Days after departure

**Destination Station (Last Stop)**
- **Station Code*** (Required) - Select from available stations
- **Arrival Time*** (Required) - Format: HH:MM
- **Departure Time** - Not required for destination
- **Day Offset** - Days after departure

**Important Validation Rules:**
- Origin station: Departure time only (no arrival)
- Destination station: Arrival time only (no departure)
- Intermediate stops: Both arrival and departure times required
- Departure time must be after arrival time for intermediate stops

**3. Coaches Configuration**

Add coach types and seat inventory:

- **Coach ID*** (Required)
  - Unique identifier for the coach (e.g., "S1", "A1", "B2")
  
- **Coach Type*** (Required)
  - Select from Indian Railways coach types:
    - Sleeper (SL)
    - AC 1 Tier (1A)
    - AC 2 Tier (2A)
    - AC 3 Tier (3A)
    - Second Sitting (2S)
    - First Class (FC)
  
- **Total Seats*** (Required)
  - Number of seats available in this coach
  - Example: 72 for Sleeper, 64 for AC 3 Tier

**Adding Multiple Coaches:**
- Click **Add Coach** to add more coach types
- You can add as many coaches as needed for your train
- Each coach type can have different seat capacities

**4. Save Train**
- Review all information
- Click **Create Train** to save
- The train will now appear in your trains list

#### Managing Existing Trains

**View Trains:**
- See all your trains in the **Trains** section
- View train details including stops and coach configuration

**Edit Train:**
- Click on a train to view details
- Click **Edit** to modify train information
- Update basic info, stops, or coach configuration

**Delete Train:**
- Select a train and click **Delete**
- **Warning:** Deleting a train will also delete all associated schedules
- Confirm deletion in the popup

### Schedules Management

The **Schedules** section allows you to create and manage train schedules.

#### Creating a Schedule

1. **Select a Train:**
   - Navigate to **Schedules** section
   - Click **Create New Schedule**
   - Select the train for which you want to create a schedule

2. **Set Schedule Details:**
   
   **Start Date*** (Required)
   - Select the date when this schedule begins
   - Format: DD/MM/YYYY
   - This is when the train will run with these timings
   
   **Ticket Pricing*** (Required)
   - Set the base cost of tickets for each coach type
   - Different coach types can have different base prices
   - Example:
     - Sleeper: ₹500
     - AC 3 Tier: ₹1200
     - AC 2 Tier: ₹1800
   
   **Note:** The system applies **dynamic pricing** on top of your base price. Final prices shown to buyers will include surcharges based on:
   - Demand (seat occupancy)
   - Booking urgency (how close to departure date)
   - Day of the week
   - Other factors

3. **Review and Create:**
   - Verify all stop timings from the train configuration
   - Verify seat inventory from coach configuration
   - Click **Create Schedule**
   - The schedule will become active and searchable by buyers

#### Managing Schedules

**View Schedules:**
- See all your active schedules
- Filter by train, date, or status
- View booking statistics per schedule

**Edit Schedule:**
- Click on a schedule to view details
- Modify ticket pricing if needed
- Update schedule dates (for future schedules)

**Cancel Schedule:**
- Select a schedule and click **Cancel**
- This will prevent new bookings
- Existing confirmed bookings will remain valid
- Buyers with pending bookings may be notified

### Profile Management

Access your profile from the menu to update your account information:

1. **Change Email:**
   - Click **Change Email**
   - Enter your new email address
   - Confirm with your current password
   - Click **Update Email**

2. **Change Password:**
   - Click **Change Password**
   - Enter your **Current Password**
   - Enter your **New Password**
   - Confirm your **New Password**
   - Click **Update Password**

### Troubleshooting (Provider)

**Train number conflict:**
- Train numbers must be exactly 5 digits and unique across the system.
- Choose a different number if you get a conflict error.

**Invalid station codes:**
- Ensure you're selecting stations from the dropdown list.
- Stations must exist in the system database.

**Stop timing validation errors:**
- Origin station: Only departure time required
- Destination station: Only arrival time required
- Intermediate stops: Both times required, departure must be after arrival
- Check day offsets for overnight journeys

**Seats not showing in search results:**
- Verify coach configuration includes seat counts
- Ensure schedule is created and active
- Check that the start date is correct

**Cannot create schedule:**
- Ensure the train exists and is saved
- Verify all required fields (start date, pricing) are filled
- Check that pricing is set for all coach types in the train

**Schedules not visible to buyers:**
- Confirm the schedule start date is today or in the future
- Verify the train has valid stops and coach configuration
- Ensure the schedule wasn't cancelled

---

## 3. General Tips

**For All Users:**
- Keep your account password secure and log out from shared devices.
- Use a modern browser (Chrome, Firefox, Safari, Edge) for best results.
- Network latency may cause slight delays—refresh the page if needed.
- Bookmark the appropriate application URL for quick access:
  - Buyers: https://web-buyer.victoriousstone-300173f5.centralindia.azurecontainerapps.io/
  - Providers: https://web-provider.victoriousstone-300173f5.centralindia.azurecontainerapps.io/

**For Buyers:**
- **Pay within 5 minutes** of reserving seats to avoid losing your booking.
- Use the AI Agent for quick searches and bookings, but remember to complete payment manually.
- Check **My Bookings** regularly to track payment deadlines for reserved bookings.
- Save your Booking IDs for future reference and support requests.

**For Providers:**
- Train numbers must be exactly **5 digits** and unique.
- Set competitive base prices—the system automatically applies dynamic pricing.
- Create schedules in advance to give buyers time to book.
- Regularly check your dashboard for booking activity and revenue metrics.

**Payment Security:**
- The system uses **Stripe** for secure payment processing.
- Never share your full card details over email or unsecure channels.
- Only enter payment information on the official payment page.



---

## Quick Reference

### Buyer Application
**URL:** https://web-buyer.victoriousstone-300173f5.centralindia.azurecontainerapps.io/

**Key Features:**
- 🔍 Search & Book Trains
- 🤖 AI Agent (natural language booking)
- 💳 Secure Payment (5-minute window)
- 📋 My Bookings (history & management)
- 👤 Profile Management

### Provider Application
**URL:** https://web-provider.victoriousstone-300173f5.centralindia.azurecontainerapps.io/

**Key Features:**
- 📊 Dashboard (metrics & overview)
- 🚂 Trains Management (add, edit, delete)
- 📅 Schedules Management (create, pricing)
- 👤 Profile Management

---

**Thank you for using the Train Booking System!** We hope this manual helps you navigate the application effectively. For the latest updates and feature announcements, check the project repository.
