# React Time Drift Detector

This project is a React application that demonstrates and monitors the drift between `performance.now() + performance.timeOrigin` and `Date.now()`. It creates an entry every time it detects a change in drift, providing real-time insights into timing discrepancies between high-resolution performance timing and the system clock.

## Features

- **Real-time Monitoring**: Continuously monitors the drift between performance time and system time
- **Drift Logging**: Automatically creates entries whenever drift changes beyond a configurable threshold
- **Interactive Dashboard**:
  - Current status display showing both time sources and their drift
  - Configurable check interval (50ms - 1000ms)
  - Adjustable drift threshold (0.1ms - 10ms)
  - Detailed drift history table with timestamps
- **Beautiful UI**: Built with Tailwind CSS for a modern, responsive interface
- **Performance Optimized**: Uses React hooks and memoization for efficient updates

## What is Time Drift?

Time drift occurs when there's a difference between two JavaScript timing APIs:

- **`performance.now() + performance.timeOrigin`**: High-resolution time relative to the page load, converted to Unix timestamp
- **`Date.now()`**: Current Unix timestamp from the system clock

Drift can occur due to:

- System clock adjustments (manual or automatic)
- NTP (Network Time Protocol) synchronization
- Browser-specific timing implementations
- System sleep/wake cycles
- Virtual machine time synchronization

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js (version 14 or higher)
- npm (comes with Node.js)

### Installation

1. Clone the repository:

   ```bash
   git clone <repository-url>
   cd react-time-drift-detector
   ```

2. Install the dependencies:

   ```bash
   npm install
   ```

### Running the Application

To start the development server, run:

```bash
npm run dev
```

This will start the Vite development server, and you can view the application in your browser at `http://localhost:3000` (or the next available port).

### Building for Production

To build the application for production, run:

```bash
npm run build
```

This will create an optimized build of the application in the `dist` directory.

## Usage

Once the application is running, it will automatically start monitoring the time drift. Open the browser console to view the logged drift entries.

## Contributing

Contributions are welcome! Please feel free to submit a pull request or open an issue for any suggestions or improvements.

## License

This project is licensed under the MIT License. See the LICENSE file for more details.
